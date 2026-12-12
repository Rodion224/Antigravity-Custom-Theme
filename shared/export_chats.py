#!/usr/bin/env python3
"""
Antigravity Bulk Chat & Project Exporter (Claude-style ZIP: JSON + Markdown + Artifacts).
Copyright (C) 2026 Rodion224
SPDX-License-Identifier: GPL-3.0-or-later
Reads local Antigravity storage (~/.gemini/antigravity) and queries live LanguageServer RPCs
for decoded steps (thinking, diffs, tool calls, command logs), falling back to SQLite FTS / transcript logs.
"""

import datetime
import glob
import json
import os
import re
import sqlite3
import ssl
import sys
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path


def slugify(text: str, max_len: int = 48, fallback: str = "untitled") -> str:
    s = (text or "").strip()
    s = re.sub(r'[<>:"/\\|?*\x00-\x1f]+', "_", s)
    s = re.sub(r"\s+", "_", s).strip("._ ")
    if not s:
        s = fallback
    return s[:max_len].rstrip("._ ") or fallback


def parse_pbtxt_annotation(path: Path) -> dict:
    out = {}
    try:
        raw = path.read_text(encoding="utf-8", errors="replace")
    except Exception:
        return out
    m_title = re.search(r'title\s*:\s*"((?:\\.|[^"\\])*)"', raw)
    if m_title:
        try:
            out["title"] = json.loads(f'"{m_title.group(1)}"')
        except Exception:
            out["title"] = m_title.group(1)
    m_sec = re.search(r"last_user_view_time\s*:\s*\{\s*seconds\s*:\s*(\d+)", raw)
    if m_sec:
        try:
            sec = int(m_sec.group(1))
            out["last_user_view_time"] = datetime.datetime.fromtimestamp(
                sec, tz=datetime.timezone.utc
            ).isoformat()
        except Exception:
            pass
    return out


def discover_live_language_servers(ag_dir: Path) -> list:
    daemon_dir = ag_dir / "daemon"
    if not daemon_dir.is_dir():
        return []
    files = sorted(
        daemon_dir.glob("hub_*.json"),
        key=lambda p: p.stat().st_mtime,
        reverse=True,
    )
    servers = []
    for f in files:
        try:
            info = json.loads(f.read_text(encoding="utf-8"))
            if isinstance(info, dict) and info.get("csrfToken") and (
                info.get("httpsPort") or info.get("httpPort")
            ):
                servers.append(info)
        except Exception:
            continue
    return servers


def ls_rpc(server: dict, method: str, payload: dict, timeout: float = 12.0):
    csrf = server.get("csrfToken", "")
    urls = []
    if server.get("httpsPort"):
        urls.append(f"https://127.0.0.1:{server['httpsPort']}/exa.language_server_pb.LanguageServerService/{method}")
    if server.get("httpPort"):
        urls.append(f"http://127.0.0.1:{server['httpPort']}/exa.language_server_pb.LanguageServerService/{method}")
    ctx = ssl._create_unverified_context()
    body = json.dumps(payload).encode("utf-8")
    for url in urls:
        req = urllib.request.Request(
            url,
            data=body,
            headers={
                "Content-Type": "application/json",
                "x-codeium-csrf-token": csrf,
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, context=ctx if url.startswith("https://") else None, timeout=timeout) as resp:
                if resp.status == 200:
                    return json.loads(resp.read().decode("utf-8"))
        except Exception:
            continue
    return None


def find_working_ls(ag_dir: Path):
    for srv in discover_live_language_servers(ag_dir)[:8]:
        res = ls_rpc(srv, "GetAllCascadeTrajectories", {}, timeout=2.5)
        if isinstance(res, dict):
            return srv, res.get("trajectorySummaries", {})
    return None, {}


def collect_summaries(ag_dir: Path, ls_summaries: dict) -> dict:
    convs = {}

    sum_db = ag_dir / "conversation_summaries.db"
    if sum_db.is_file():
        try:
            con = sqlite3.connect(f"file:{sum_db}?mode=ro", uri=True)
            cur = con.cursor()
            rows = cur.execute(
                """
                SELECT conversation_id, title, preview, step_count, last_modified_time,
                       workspace_uris, status, source, project_id, agent_name,
                       parent_conversation_id, nesting_depth, last_user_input_time
                FROM conversation_summaries
                """
            ).fetchall()
            for r in rows:
                cid = r[0]
                if not cid:
                    continue
                wuris = []
                if r[5]:
                    try:
                        parsed = json.loads(r[5])
                        if isinstance(parsed, list):
                            wuris = parsed
                    except Exception:
                        wuris = [r[5]]
                convs[cid] = {
                    "id": cid,
                    "title": r[1] or "",
                    "preview": r[2] or "",
                    "stepCount": int(r[3] or 0),
                    "lastModifiedTime": r[4] or "",
                    "workspaceUris": wuris,
                    "status": r[6] or "",
                    "source": r[7] or "",
                    "projectId": r[8] or "outside-of-project",
                    "agentName": r[9] or "",
                    "parentConversationId": r[10] or "",
                    "nestingDepth": int(r[11] or 0),
                    "lastUserInputTime": r[12] or "",
                }
            con.close()
        except Exception:
            pass

    # Merge live LS summaries
    for cid, ls_item in (ls_summaries or {}).items():
        if not isinstance(ls_item, dict):
            continue
        entry = convs.setdefault(
            cid,
            {
                "id": cid,
                "title": "",
                "preview": "",
                "stepCount": 0,
                "lastModifiedTime": "",
                "workspaceUris": [],
                "status": "",
                "source": "",
                "projectId": "outside-of-project",
                "agentName": "",
                "parentConversationId": "",
                "nestingDepth": 0,
                "lastUserInputTime": "",
            },
        )
        if not entry["title"] and ls_item.get("summary"):
            entry["title"] = ls_item["summary"]
        if ls_item.get("stepCount"):
            entry["stepCount"] = max(entry["stepCount"], int(ls_item["stepCount"]))
        if ls_item.get("lastModifiedTime"):
            entry["lastModifiedTime"] = ls_item["lastModifiedTime"]
        if ls_item.get("createdTime"):
            entry["createdTime"] = ls_item["createdTime"]
        if ls_item.get("status"):
            entry["status"] = ls_item["status"]

    # Merge annotations/*.pbtxt
    ann_dir = ag_dir / "annotations"
    if ann_dir.is_dir():
        for p in ann_dir.glob("*.pbtxt"):
            cid = p.stem
            ann = parse_pbtxt_annotation(p)
            if cid in convs:
                if not convs[cid].get("title") and ann.get("title"):
                    convs[cid]["title"] = ann["title"]
                if ann.get("last_user_view_time"):
                    convs[cid]["lastUserViewTime"] = ann["last_user_view_time"]

    # Discover any orphan .db files in conversations/ or dirs in brain/
    conv_dir = ag_dir / "conversations"
    if conv_dir.is_dir():
        for p in conv_dir.glob("*.db"):
            cid = p.stem
            convs.setdefault(
                cid,
                {
                    "id": cid,
                    "title": "",
                    "preview": "",
                    "stepCount": 0,
                    "lastModifiedTime": datetime.datetime.fromtimestamp(
                        p.stat().st_mtime, tz=datetime.timezone.utc
                    ).isoformat(),
                    "workspaceUris": [],
                    "status": "",
                    "source": "orphan_db",
                    "projectId": "outside-of-project",
                    "agentName": "",
                    "parentConversationId": "",
                    "nestingDepth": 0,
                    "lastUserInputTime": "",
                },
            )

    brain_dir = ag_dir / "brain"
    if brain_dir.is_dir():
        for p in brain_dir.iterdir():
            if p.is_dir() and re.match(r"^[0-9a-fA-F-]{16,}$", p.name):
                convs.setdefault(
                    p.name,
                    {
                        "id": p.name,
                        "title": "",
                        "preview": "",
                        "stepCount": 0,
                        "lastModifiedTime": datetime.datetime.fromtimestamp(
                            p.stat().st_mtime, tz=datetime.timezone.utc
                        ).isoformat(),
                        "workspaceUris": [],
                        "status": "",
                        "source": "orphan_brain",
                        "projectId": "outside-of-project",
                        "agentName": "",
                        "parentConversationId": "",
                        "nestingDepth": 0,
                        "lastUserInputTime": "",
                    },
                )

    return convs


def fetch_steps_via_ls(ls_server: dict, cid: str, hint_count: int = 0) -> tuple:
    if not ls_server:
        return None, []
    traj = ls_rpc(ls_server, "GetCascadeTrajectory", {"cascadeId": cid}, timeout=8.0)
    total = 0
    if isinstance(traj, dict):
        total = int(traj.get("numTotalSteps") or 0)
    if total <= 0:
        total = max(hint_count, 50)

    steps = []
    chunk = 200
    idx = 0
    while idx < total + chunk:
        res = ls_rpc(
            ls_server,
            "GetCascadeTrajectorySteps",
            {"cascadeId": cid, "startIndex": idx, "endIndex": idx + chunk},
            timeout=15.0,
        )
        if not isinstance(res, dict):
            break
        batch = res.get("steps") or []
        if not batch:
            break
        steps.extend(batch)
        if len(batch) < chunk:
            break
        idx += len(batch)
    return traj, steps


def fetch_fts_fallback(ag_dir: Path, cid: str) -> list:
    sum_db = ag_dir / "conversation_summaries.db"
    if not sum_db.is_file():
        return []
    out = []
    try:
        con = sqlite3.connect(f"file:{sum_db}?mode=ro", uri=True)
        cur = con.cursor()
        rows = cur.execute(
            """
            SELECT chunk_index, chunk_first_step, chunk_last_step, title, user_body, agent_body
            FROM conversations_fts
            WHERE conversation_id = ?
            ORDER BY CAST(chunk_index AS INTEGER) ASC
            """,
            (cid,),
        ).fetchall()
        for r in rows:
            out.append(
                {
                    "chunkIndex": r[0],
                    "firstStep": r[1],
                    "lastStep": r[2],
                    "title": r[3] or "",
                    "userBody": r[4] or "",
                    "agentBody": r[5] or "",
                }
            )
        con.close()
    except Exception:
        pass
    return out


def fetch_transcript_fallback(ag_dir: Path, cid: str) -> list:
    out = []
    for rel in [".system_generated/logs/transcript_full.jsonl", ".system_generated/logs/transcript.jsonl"]:
        p = ag_dir / "brain" / cid / rel
        if p.is_file():
            try:
                for line in p.read_text(encoding="utf-8", errors="replace").splitlines():
                    line = line.strip()
                    if not line:
                        continue
                    try:
                        out.append(json.loads(line))
                    except Exception:
                        pass
                if out:
                    return out
            except Exception:
                pass
    return out


def format_unified_diff(code_action: dict) -> str:
    spec = code_action.get("actionSpec") or {}
    res = code_action.get("actionResult") or {}
    edit = res.get("edit") or {}
    lines = (((edit.get("diff") or {}).get("unifiedDiff") or {}).get("lines")) or []
    if lines:
        rendered = []
        for ln in lines:
            txt = ln.get("text", "")
            lt = ln.get("type", "")
            if lt == "UNIFIED_DIFF_LINE_TYPE_INSERT":
                rendered.append(f"+{txt}")
            elif lt == "UNIFIED_DIFF_LINE_TYPE_DELETE":
                rendered.append(f"-{txt}")
            else:
                rendered.append(f" {txt}")
        return "\n".join(rendered)
    if "createFile" in spec:
        cf = spec["createFile"]
        return f"+[Created file: {(cf.get('path') or {}).get('absoluteUri', '')}]"
    return ""


def get_code_action_target(code_action: dict) -> str:
    spec = code_action.get("actionSpec") or {}
    for key in ("createFile", "editFile", "replaceFileContent", "multiReplaceFileContent", "writeToFile"):
        if key in spec and isinstance(spec[key], dict):
            p = spec[key].get("path") or spec[key].get("targetFile")
            if isinstance(p, dict):
                return p.get("absoluteUri") or p.get("path") or ""
            if isinstance(p, str):
                return p
    return ""


def normalize_step(step: dict, idx: int, include_thinking_logs: bool = True) -> dict:
    st = step.get("type", "")
    meta = step.get("metadata") or {}
    item = {
        "index": idx,
        "type": st,
        "status": step.get("status", ""),
        "createdAt": meta.get("createdAt", ""),
        "completedAt": meta.get("completedAt", ""),
        "source": meta.get("source", ""),
    }

    if meta.get("modelUsage"):
        item["modelUsage"] = meta["modelUsage"]

    if st == "CORTEX_STEP_TYPE_USER_INPUT":
        ui = step.get("userInput") or {}
        text = ui.get("userResponse") or ""
        if not text and isinstance(ui.get("items"), list):
            text = "\n".join(x.get("text", "") for x in ui["items"] if isinstance(x, dict) and x.get("text"))
        item["role"] = "user"
        item["text"] = text
        item["items"] = ui.get("items") or []
    elif st == "CORTEX_STEP_TYPE_PLANNER_RESPONSE":
        pr = step.get("plannerResponse") or {}
        item["role"] = "assistant"
        item["text"] = pr.get("modifiedResponse") or pr.get("response") or ""
        if include_thinking_logs:
            item["thinking"] = pr.get("thinking") or ""
            item["thinkingDuration"] = pr.get("thinkingDuration") or ""
        if pr.get("toolCalls"):
            item["toolCalls"] = [
                {
                    "id": tc.get("id", ""),
                    "name": tc.get("name", ""),
                    "argumentsJson": tc.get("argumentsJson", ""),
                }
                for tc in pr["toolCalls"]
                if isinstance(tc, dict)
            ]
        item["stopReason"] = pr.get("stopReason", "")
    elif st == "CORTEX_STEP_TYPE_CODE_ACTION":
        ca = step.get("codeAction") or {}
        item["role"] = "tool"
        item["toolName"] = ((meta.get("toolCall") or {}).get("name")) or "code_action"
        item["targetPath"] = get_code_action_target(ca)
        item["isArtifactFile"] = bool(ca.get("isArtifactFile"))
        item["diffStats"] = ca.get("diffStats") or {}
        item["diff"] = format_unified_diff(ca)
    elif st == "CORTEX_STEP_TYPE_RUN_COMMAND":
        rc = step.get("runCommand") or {}
        item["role"] = "tool"
        item["toolName"] = "run_command"
        item["commandLine"] = rc.get("commandLine") or rc.get("proposedCommandLine") or ""
        item["shellName"] = rc.get("shellName") or ""
        item["exitCode"] = rc.get("exitCode")
        if include_thinking_logs:
            comb = rc.get("combinedOutput") or {}
            item["output"] = comb.get("full") or comb.get("stdout") or ""
    elif st == "CORTEX_STEP_TYPE_VIEW_FILE":
        vf = step.get("viewFile") or {}
        item["role"] = "tool"
        item["toolName"] = "view_file"
        item["targetPath"] = ((vf.get("absolutePathUri") or "") if isinstance(vf, dict) else "")
    elif st == "CORTEX_STEP_TYPE_SEARCH_WEB":
        item["role"] = "tool"
        item["toolName"] = "search_web"
        item["searchWeb"] = step.get("searchWeb") or {}
    elif st == "CORTEX_STEP_TYPE_SYSTEM_MESSAGE":
        item["role"] = "system"
        item["systemMessage"] = step.get("systemMessage") or {}
    elif st == "CORTEX_STEP_TYPE_CHECKPOINT":
        item["role"] = "system"
        item["checkpoint"] = step.get("checkpoint") or {}
    else:
        item["role"] = "tool"
        if meta.get("toolCall"):
            item["toolCall"] = meta["toolCall"]

    return item


def render_markdown(conv_meta: dict, norm_steps: list, fts_chunks: list, transcript_rows: list, artifact_files: list, include_thinking_logs: bool) -> str:
    lines = []
    title = conv_meta.get("title") or f"Conversation {conv_meta['id'][:8]}"
    lines.append(f"# {title}\n")
    lines.append(f"- **Conversation ID**: `{conv_meta['id']}`")
    lines.append(f"- **Project**: `{conv_meta.get('projectName') or conv_meta.get('projectId') or 'outside-of-project'}`")
    if conv_meta.get("workspaceUris"):
        lines.append(f"- **Workspaces**: {', '.join(f'`{u}`' for u in conv_meta['workspaceUris'])}")
    if conv_meta.get("createdTime"):
        lines.append(f"- **Created**: {conv_meta['createdTime']}")
    if conv_meta.get("lastModifiedTime"):
        lines.append(f"- **Last Modified**: {conv_meta['lastModifiedTime']}")
    lines.append(f"- **Steps**: {conv_meta.get('stepCount', len(norm_steps))}")
    if conv_meta.get("status"):
        lines.append(f"- **Status**: `{conv_meta['status']}`")
    lines.append("")

    if artifact_files:
        lines.append("## Artifacts\n")
        for af in artifact_files:
            lines.append(f"- `{af}`")
        lines.append("")

    lines.append("---\n")

    if norm_steps:
        for s in norm_steps:
            st = s.get("type", "")
            ts = f" *({s['createdAt']})*" if s.get("createdAt") else ""
            if st == "CORTEX_STEP_TYPE_USER_INPUT":
                lines.append(f"## User{ts}\n")
                lines.append(s.get("text", "").strip() or "_[empty input]_")
                lines.append("")
            elif st == "CORTEX_STEP_TYPE_PLANNER_RESPONSE":
                has_body = bool((s.get("text") or "").strip())
                has_think = include_thinking_logs and bool((s.get("thinking") or "").strip())
                has_tools = bool(s.get("toolCalls"))
                if not (has_body or has_think or has_tools):
                    continue
                if has_body:
                    lines.append(f"## Assistant{ts}\n")
                if has_think:
                    dur = f" ({s['thinkingDuration']})" if s.get("thinkingDuration") else ""
                    lines.append(f"<details><summary>Thinking{dur}</summary>\n")
                    lines.append(s["thinking"].strip())
                    lines.append("\n</details>\n")
                if has_tools:
                    for tc in s["toolCalls"]:
                        tname = tc.get("name", "tool")
                        lines.append(f"> **Tool Call**: `{tname}`")
                        if include_thinking_logs and tc.get("argumentsJson"):
                            args_preview = tc["argumentsJson"]
                            if len(args_preview) > 2500:
                                args_preview = args_preview[:2500] + "\n... [truncated]"
                            lines.append(f"\n```json\n{args_preview}\n```")
                    lines.append("")
                if has_body:
                    lines.append(s["text"].strip())
                    lines.append("")
            elif st == "CORTEX_STEP_TYPE_CODE_ACTION":
                tp = s.get("targetPath") or s.get("toolName") or "file"
                lines.append(f"### Code Edit: `{tp}`{ts}\n")
                if s.get("diff"):
                    lines.append(f"```diff\n{s['diff']}\n```\n")
            elif st == "CORTEX_STEP_TYPE_RUN_COMMAND":
                cmd = s.get("commandLine") or ""
                ec = s.get("exitCode")
                lines.append(f"### Command{ts} (exit: `{ec}`)\n")
                if cmd:
                    lines.append(f"```{s.get('shellName') or 'sh'}\n{cmd}\n```\n")
                if include_thinking_logs and s.get("output"):
                    lines.append("<details><summary>Command Output</summary>\n")
                    lines.append(f"```\n{s['output'].strip()}\n```")
                    lines.append("\n</details>\n")
    elif transcript_rows:
        lines.append("_Exported from local transcript log fallback (LanguageServer steps unavailable)._\n")
        for row in transcript_rows:
            src = row.get("source", "")
            tp = row.get("type", "")
            content = (row.get("content") or "").strip()
            thinking = (row.get("thinking") or "").strip() if include_thinking_logs else ""
            if src == "USER_EXPLICIT" and content:
                lines.append(f"## User\n\n{content}\n")
            elif src == "MODEL":
                if thinking:
                    lines.append(f"<details><summary>Thinking</summary>\n\n{thinking}\n\n</details>\n")
                if content:
                    lines.append(f"## Assistant\n\n{content}\n")
    elif fts_chunks:
        lines.append("_Exported from FTS search index fallback (full `.db` steps not present on disk)._\n")
        for ch in fts_chunks:
            if ch.get("userBody"):
                lines.append(f"## User (chunk {ch['chunkIndex']})\n\n{ch['userBody'].strip()}\n")
            if ch.get("agentBody"):
                lines.append(f"## Assistant (chunk {ch['chunkIndex']})\n\n{ch['agentBody'].strip()}\n")
    else:
        if conv_meta.get("preview"):
            lines.append(f"## Preview\n\n{conv_meta['preview']}\n")
        else:
            lines.append("_No message body stored locally for this entry._\n")

    return "\n".join(lines).rstrip() + "\n"


def resolve_project_name(pid: str, workspace_uris: list) -> str:
    if workspace_uris:
        u = str(workspace_uris[0])
        parsed = urllib.parse.unquote(u).rstrip("/\\")
        base = os.path.basename(parsed)
        if base:
            return base
    if pid and pid != "outside-of-project":
        return pid
    return "outside-of-project"


def run_export(output_zip: str, include_thinking_logs: bool = True, include_artifacts: bool = True, progress_cb=None) -> dict:
    ag_dir = Path.home() / ".gemini" / "antigravity"
    out_path = Path(output_zip)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = out_path.with_suffix(out_path.suffix + ".tmp")

    ls_server, ls_summaries = find_working_ls(ag_dir)
    convs_map = collect_summaries(ag_dir, ls_summaries)
    conv_list = sorted(
        convs_map.values(),
        key=lambda c: c.get("lastModifiedTime") or c.get("lastUserInputTime") or "",
        reverse=True,
    )

    total = len(conv_list)
    projects_map = {}
    index_entries = []
    stats = {
        "conversationsTotal": total,
        "conversationsWithFullSteps": 0,
        "conversationsWithFallback": 0,
        "totalSteps": 0,
        "totalArtifacts": 0,
        "errors": [],
    }

    with zipfile.ZipFile(tmp_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=1) as zf:
        for i, cm in enumerate(conv_list, start=1):
            cid = cm["id"]
            proj_id = cm.get("projectId") or "outside-of-project"
            proj_name = resolve_project_name(proj_id, cm.get("workspaceUris") or [])
            cm["projectName"] = proj_name

            if progress_cb:
                progress_cb(i, total, cm.get("title") or cid[:8])

            proj_rec = projects_map.setdefault(
                proj_id,
                {
                    "projectId": proj_id,
                    "name": proj_name,
                    "workspaceUris": cm.get("workspaceUris") or [],
                    "conversationIds": [],
                },
            )
            proj_rec["conversationIds"].append(cid)

            traj_meta = None
            raw_steps = []
            try:
                traj_meta, raw_steps = fetch_steps_via_ls(ls_server, cid, cm.get("stepCount", 0))
            except Exception as exc:
                stats["errors"].append(f"{cid}: LS fetch error: {exc}")

            fts_chunks = []
            transcript_rows = []
            if raw_steps:
                stats["conversationsWithFullSteps"] += 1
            else:
                transcript_rows = fetch_transcript_fallback(ag_dir, cid)
                fts_chunks = fetch_fts_fallback(ag_dir, cid)
                if transcript_rows or fts_chunks:
                    stats["conversationsWithFallback"] += 1

            norm_steps = [normalize_step(s, idx, include_thinking_logs) for idx, s in enumerate(raw_steps)]
            stats["totalSteps"] += len(norm_steps)

            date_prefix = "unknown-date"
            raw_dt = cm.get("lastModifiedTime") or cm.get("createdTime") or ""
            m_dt = re.match(r"^(\d{4}-\d{2}-\d{2})", raw_dt)
            if m_dt:
                date_prefix = m_dt.group(1)

            proj_slug = slugify(proj_name, 36, "project")
            title_slug = slugify(cm.get("title") or cm.get("preview") or cid[:8], 44, cid[:8])
            folder = f"conversations/{proj_slug}/{date_prefix}_{title_slug}_{cid[:8]}"

            artifact_rels = []
            brain_path = ag_dir / "brain" / cid
            if include_artifacts and brain_path.is_dir():
                for root, _, files in os.walk(brain_path):
                    for fn in files:
                        fp = Path(root) / fn
                        rel = fp.relative_to(brain_path).as_posix()
                        arc_name = f"{folder}/artifacts/{rel}"
                        try:
                            zf.write(fp, arc_name)
                            artifact_rels.append(rel)
                            stats["totalArtifacts"] += 1
                        except Exception as exc:
                            stats["errors"].append(f"{cid} artifact {rel}: {exc}")

            conv_doc = {
                "metadata": cm,
                "trajectorySummary": (ls_summaries or {}).get(cid),
                "normalizedSteps": norm_steps,
                "transcriptFallback": transcript_rows if not norm_steps else [],
                "ftsFallback": fts_chunks if not norm_steps else [],
                "artifacts": artifact_rels,
            }
            zf.writestr(
                f"{folder}/conversation.json",
                json.dumps(conv_doc, ensure_ascii=False, indent=2),
            )
            zf.writestr(
                f"{folder}/conversation.md",
                render_markdown(cm, norm_steps, fts_chunks, transcript_rows, artifact_rels, include_thinking_logs),
            )
            if raw_steps or traj_meta:
                zf.writestr(
                    f"{folder}/steps_raw.json",
                    json.dumps({"trajectory": traj_meta, "steps": raw_steps}, ensure_ascii=False),
                )

            index_entries.append(
                {
                    **cm,
                    "archivePath": folder,
                    "exportedSteps": len(norm_steps),
                    "exportedArtifacts": len(artifact_rels),
                    "hasRawSteps": bool(raw_steps),
                }
            )

        projects_list = list(projects_map.values())
        zf.writestr("projects.json", json.dumps(projects_list, ensure_ascii=False, indent=2))
        zf.writestr("conversations.json", json.dumps(index_entries, ensure_ascii=False, indent=2))

        manifest = {
            "exportedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "sourceDir": str(ag_dir),
            "languageServer": {
                "connected": bool(ls_server),
                "version": (ls_server or {}).get("lsVersion", ""),
            },
            "options": {
                "includeThinkingAndLogs": include_thinking_logs,
                "includeArtifacts": include_artifacts,
            },
            "projectsCount": len(projects_list),
            "stats": stats,
        }
        zf.writestr("manifest.json", json.dumps(manifest, ensure_ascii=False, indent=2))

    if out_path.exists():
        out_path.unlink()
    tmp_path.replace(out_path)

    return {
        "ok": True,
        "outputPath": str(out_path),
        "sizeBytes": out_path.stat().st_size,
        "projectsCount": len(projects_map),
        "stats": stats,
    }


def main():
    if len(sys.argv) < 2:
        print(json.dumps({"ok": False, "error": "Missing output ZIP path"}))
        sys.exit(2)

    output_zip = sys.argv[1]
    include_thinking_logs = True
    include_artifacts = True
    for arg in sys.argv[2:]:
        if arg == "--no-thinking-logs":
            include_thinking_logs = False
        elif arg == "--no-artifacts":
            include_artifacts = False

    def emit_progress(cur, tot, title):
        print(json.dumps({"type": "progress", "current": cur, "total": tot, "title": title}, ensure_ascii=False), flush=True)

    try:
        res = run_export(output_zip, include_thinking_logs, include_artifacts, progress_cb=emit_progress)
        print(json.dumps({"type": "done", **res}, ensure_ascii=False), flush=True)
    except Exception as exc:
        print(json.dumps({"type": "error", "ok": False, "error": str(exc)}, ensure_ascii=False), flush=True)
        sys.exit(1)


if __name__ == "__main__":
    main()
