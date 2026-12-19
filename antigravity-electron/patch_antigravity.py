#!/usr/bin/env python3
"""
Antigravity Dual-Hook app.asar Patcher
Copyright (C) 2026 Rodion224
SPDX-License-Identifier: GPL-3.0-or-later
- Creates app.asar.backup before first patch
- Patches dist/preload.js (Preload hook) and dist/utils.js (Main-process CSP + loader hook)
- Loads external ~/.gemini/config/theme/custom_theme.js from disk on every Reload Window
- Safe to re-run after Antigravity updates; supports --restore
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import struct
import sys
from pathlib import Path

HOOK_START = "/* AG_CUSTOM_THEME_HOOK_START */"
HOOK_END = "/* AG_CUSTOM_THEME_HOOK_END */"

DEFAULT_ASAR_CANDIDATES = [
    Path(os.environ.get("LOCALAPPDATA", "")) / "Programs" / "Antigravity" / "resources" / "app.asar",
    Path(os.environ.get("LOCALAPPDATA", "")) / "Antigravity" / "resources" / "app.asar",
    Path(os.environ.get("PROGRAMFILES", "")) / "Antigravity" / "resources" / "app.asar",
]

UTILS_ANCHOR = "hubContents.on('did-finish-load', handleDidFinishLoad);"

UTILS_HOOK = r"""__HOOK_START__
        (() => {
            try {
                const __agFs = require('fs');
                const __agPath = require('path');
                const __agOs = require('os');
                const __agCp = require('child_process');
                const __agElectron = require('electron');
                const __agThemeDir = __agPath.join(__agOs.homedir(), '.gemini', 'config', 'theme');
                const __agThemePath = __agPath.join(__agThemeDir, 'custom_theme.js');
                const __agNamesPath = __agPath.join(__agThemeDir, 'model_names.json');
                const __agI18nPath = __agPath.join(__agThemeDir, 'auto_i18n_cache.json');
                const __agExportScript = __agPath.join(__agThemeDir, 'export_chats.py');
                const __agReadJson = (p) => {
                    try {
                        if (__agFs.existsSync(p)) {
                            const parsed = JSON.parse(__agFs.readFileSync(p, 'utf-8') || '{}');
                            if (parsed && typeof parsed === 'object') return parsed;
                        }
                    } catch {}
                    return {};
                };
                const __agWriteJson = (p, data) => {
                    try {
                        if (!__agFs.existsSync(__agThemeDir)) {
                            __agFs.mkdirSync(__agThemeDir, { recursive: true });
                        }
                        const tmp = p + '.tmp.' + process.pid;
                        __agFs.writeFileSync(tmp, JSON.stringify(data || {}, null, 2), 'utf-8');
                        __agFs.renameSync(tmp, p);
                        return true;
                    } catch {
                        return false;
                    }
                };
                const __agPad2 = (n) => String(n).padStart(2, '0');
                const __agDefaultZipName = () => {
                    const d = new Date();
                    return `antigravity-export-${d.getFullYear()}-${__agPad2(d.getMonth() + 1)}-${__agPad2(d.getDate())}_${__agPad2(d.getHours())}-${__agPad2(d.getMinutes())}.zip`;
                };
                if (!global.__agExportJobs) {
                    global.__agExportJobs = new Map();
                    global.__agExportSeq = 0;
                }
                if (__agElectron && __agElectron.ipcMain && !global.__agThemeIpcRegistered) {
                    global.__agThemeIpcRegistered = true;
                    __agElectron.ipcMain.handle('ag-theme:load-model-names', () => __agReadJson(__agNamesPath));
                    __agElectron.ipcMain.handle('ag-theme:save-model-names', (_ev, data) => __agWriteJson(__agNamesPath, data));
                    __agElectron.ipcMain.handle('ag-theme:load-i18n-cache', () => __agReadJson(__agI18nPath));
                    __agElectron.ipcMain.handle('ag-theme:save-i18n-cache', (_ev, data) => __agWriteJson(__agI18nPath, data));
                    __agElectron.ipcMain.handle('ag-theme:reveal-file', (_ev, arg) => {
                        try {
                            const raw = typeof arg === 'string' ? arg : (arg && typeof arg.path === 'string' ? arg.path : '');
                            const target = raw.trim();
                            if (!target || !__agElectron.shell) return false;
                            if (__agFs.existsSync(target)) {
                                __agElectron.shell.showItemInFolder(target);
                                return true;
                            }
                            const dir = __agPath.dirname(target);
                            if (__agFs.existsSync(dir)) {
                                void __agElectron.shell.openPath(dir);
                                return true;
                            }
                        } catch {}
                        return false;
                    });
                    __agElectron.ipcMain.handle('ag-theme:export-job-status', (_ev, arg) => {
                        const jobId = typeof arg === 'string' ? arg : (arg && typeof arg.jobId === 'string' ? arg.jobId : '');
                        const j = jobId && global.__agExportJobs ? global.__agExportJobs.get(jobId) : null;
                        return j || { state: 'error', error: 'Unknown export job' };
                    });
                    __agElectron.ipcMain.handle('ag-theme:start-export-job', (ev, opts) => {
                        const jobs = global.__agExportJobs;
                        if (jobs.size >= 20) {
                            const firstKey = jobs.keys().next().value;
                            if (firstKey) jobs.delete(firstKey);
                        }
                        const jobId = `exp_${Date.now()}_${++global.__agExportSeq}`;
                        const job = {
                            state: 'picking',
                            current: 0,
                            total: 0,
                            currentTitle: '',
                            outputPath: '',
                            sizeBytes: 0,
                            projectsCount: 0,
                            conversationsTotal: 0,
                            conversationsWithFullSteps: 0,
                            totalSteps: 0,
                            totalArtifacts: 0,
                            error: '',
                        };
                        jobs.set(jobId, job);

                        const cfg = opts && typeof opts === 'object' ? opts : {};
                        const includeThinking = cfg.includeThinkingLogs !== false;
                        const includeArtifacts = cfg.includeArtifacts !== false;

                        void (async () => {
                            try {
                                const dlDir = __agPath.join(__agOs.homedir(), 'Downloads');
                                const baseDir = __agFs.existsSync(dlDir) ? dlDir : __agOs.homedir();
                                const defPath = __agPath.join(baseDir, __agDefaultZipName());
                                const ownerWin = (__agElectron.BrowserWindow && __agElectron.BrowserWindow.fromWebContents && __agElectron.BrowserWindow.fromWebContents(ev.sender))
                                    || (__agElectron.BrowserWindow && __agElectron.BrowserWindow.getFocusedWindow && __agElectron.BrowserWindow.getFocusedWindow())
                                    || (win && !win.isDestroyed?.() ? win : undefined);
                                const dlgOpts = {
                                    title: 'Export Antigravity Chats & Projects',
                                    defaultPath: defPath,
                                    filters: [
                                        { name: 'ZIP Archive', extensions: ['zip'] },
                                        { name: 'All Files', extensions: ['*'] },
                                    ],
                                };
                                const dlgRes = ownerWin
                                    ? await __agElectron.dialog.showSaveDialog(ownerWin, dlgOpts)
                                    : await __agElectron.dialog.showSaveDialog(dlgOpts);
                                if (!dlgRes || dlgRes.canceled || !dlgRes.filePath) {
                                    job.state = 'cancelled';
                                    return;
                                }
                                const outPath = dlgRes.filePath;
                                job.state = 'exporting';
                                job.outputPath = outPath;
                                if (!__agFs.existsSync(__agExportScript)) {
                                    job.state = 'error';
                                    job.error = 'Missing exporter script: ' + __agExportScript;
                                    return;
                                }
                                const scriptArgs = [__agExportScript, outPath];
                                if (!includeThinking) scriptArgs.push('--no-thinking-logs');
                                if (!includeArtifacts) scriptArgs.push('--no-artifacts');

                                const bins = process.platform === 'win32'
                                    ? [['python', scriptArgs], ['python3', scriptArgs], ['py', ['-3', ...scriptArgs]]]
                                    : [['python3', scriptArgs], ['python', scriptArgs]];
                                let idx = 0;
                                const tryNext = () => {
                                    if (idx >= bins.length) {
                                        job.state = 'error';
                                        job.error = 'Python 3 not found in PATH';
                                        return;
                                    }
                                    const [bin, bArgs] = bins[idx++];
                                    let child;
                                    try {
                                        child = __agCp.spawn(bin, bArgs, {
                                            env: Object.assign({}, process.env, { PYTHONUTF8: '1' }),
                                            windowsHide: true,
                                            stdio: ['ignore', 'pipe', 'pipe'],
                                        });
                                    } catch {
                                        tryNext();
                                        return;
                                    }
                                    let started = false;
                                    let sawDone = false;
                                    let stdoutBuf = '';
                                    let stderrTxt = '';
                                    child.on('spawn', () => { started = true; });
                                    child.on('error', (err) => {
                                        if (!started && err && err.code === 'ENOENT') {
                                            tryNext();
                                        } else if (!sawDone) {
                                            sawDone = true;
                                            job.state = 'error';
                                            job.error = String(err && err.message ? err.message : err);
                                        }
                                    });
                                    if (child.stdout) {
                                        child.stdout.setEncoding('utf-8');
                                        child.stdout.on('data', (chunk) => {
                                            stdoutBuf += chunk;
                                            let nl;
                                            while ((nl = stdoutBuf.indexOf('\n')) !== -1) {
                                                const line = stdoutBuf.slice(0, nl).trim();
                                                stdoutBuf = stdoutBuf.slice(nl + 1);
                                                if (!line) continue;
                                                try {
                                                    const v = JSON.parse(line);
                                                    if (v.type === 'progress') {
                                                        job.current = Number(v.current || 0);
                                                        job.total = Number(v.total || 0);
                                                        job.currentTitle = String(v.title || '');
                                                    } else if (v.type === 'done') {
                                                        sawDone = true;
                                                        const st = v.stats || {};
                                                        job.state = 'done';
                                                        job.sizeBytes = Number(v.sizeBytes || 0);
                                                        job.projectsCount = Number(v.projectsCount || 0);
                                                        job.conversationsTotal = Number(st.conversationsTotal || 0);
                                                        job.conversationsWithFullSteps = Number(st.conversationsWithFullSteps || 0);
                                                        job.totalSteps = Number(st.totalSteps || 0);
                                                        job.totalArtifacts = Number(st.totalArtifacts || 0);
                                                    } else if (v.type === 'error') {
                                                        sawDone = true;
                                                        job.state = 'error';
                                                        job.error = String(v.error || 'Export failed');
                                                    }
                                                } catch {}
                                            }
                                        });
                                    }
                                    if (child.stderr) {
                                        child.stderr.setEncoding('utf-8');
                                        child.stderr.on('data', (chunk) => {
                                            if (stderrTxt.length < 4000) stderrTxt += chunk;
                                        });
                                    }
                                    child.on('close', (code) => {
                                        if (!started && code === null) return;
                                        if (!sawDone) {
                                            job.state = 'error';
                                            job.error = stderrTxt.trim() || `Exporter exited with code ${code}`;
                                        }
                                    });
                                };
                                tryNext();
                            } catch (err) {
                                job.state = 'error';
                                job.error = String(err && err.message ? err.message : err);
                            }
                        })();
                        return { jobId };
                    });
                    __agElectron.ipcMain.handle('ag-theme:get-account-stats', () => new Promise((resolve) => {
                        try {
                            if (!__agFs.existsSync(__agExportScript)) {
                                resolve({ ok: false, error: 'Missing exporter script: ' + __agExportScript });
                                return;
                            }
                            const scriptArgs = [__agExportScript, '--stats-json'];
                            const bins = process.platform === 'win32'
                                ? [['python', scriptArgs], ['python3', scriptArgs], ['py', ['-3', ...scriptArgs]]]
                                : [['python3', scriptArgs], ['python', scriptArgs]];
                            let idx = 0;
                            const tryNext = () => {
                                if (idx >= bins.length) {
                                    resolve({ ok: false, error: 'Python 3 not found in PATH' });
                                    return;
                                }
                                const [bin, bArgs] = bins[idx++];
                                let child;
                                try {
                                    child = __agCp.spawn(bin, bArgs, {
                                        env: Object.assign({}, process.env, { PYTHONUTF8: '1' }),
                                        windowsHide: true,
                                        stdio: ['ignore', 'pipe', 'pipe'],
                                    });
                                } catch {
                                    tryNext();
                                    return;
                                }
                                let out = '';
                                let err = '';
                                let done = false;
                                child.stdout.on('data', (c) => { out += c.toString('utf-8'); });
                                child.stderr.on('data', (c) => { err += c.toString('utf-8'); });
                                child.on('error', () => {
                                    if (!done && !out) tryNext();
                                });
                                child.on('close', (code) => {
                                    if (done) return;
                                    done = true;
                                    try {
                                        const parsed = JSON.parse((out || '').trim());
                                        resolve(parsed);
                                    } catch {
                                        resolve({ ok: false, error: (err || out || ('Exit code ' + code)).trim() });
                                    }
                                });
                            };
                            tryNext();
                        } catch (err) {
                            resolve({ ok: false, error: String(err && err.message ? err.message : err) });
                        }
                    }));
                }
                const __agSes = hubContents.session;
                if (__agSes && !__agSes.__agCspHooked) {
                    __agSes.__agCspHooked = true;
                    __agSes.webRequest.onHeadersReceived((details, callback) => {
                        const headers = Object.assign({}, details.responseHeaders || {});
                        for (const k of Object.keys(headers)) {
                            if (k.toLowerCase() === 'content-security-policy' || k.toLowerCase() === 'content-security-policy-report-only') {
                                delete headers[k];
                            }
                        }
                        callback({ responseHeaders: headers });
                    });
                }
                const __agInjectTheme = () => {
                    if (win.isDestroyed?.() || hubContents.isDestroyed?.()) return;
                    try {
                        if (__agFs.existsSync(__agThemePath)) {
                            const initJson = JSON.stringify(__agReadJson(__agNamesPath));
                            const i18nJson = JSON.stringify(__agReadJson(__agI18nPath));
                            const code = `window.__AG_INITIAL_MODEL_NAMES__ = ${initJson};\nwindow.__AG_INITIAL_I18N_CACHE__ = ${i18nJson};\n` + __agFs.readFileSync(__agThemePath, 'utf-8');
                            void hubContents.executeJavaScript(code, true).catch(() => undefined);
                        }
                    } catch {}
                };
                hubContents.on('did-finish-load', __agInjectTheme);
            } catch {}
        })();
        __HOOK_END__""".replace("__HOOK_START__", HOOK_START).replace("__HOOK_END__", HOOK_END)

PRELOAD_HOOK = r"""
__HOOK_START__
(() => {
    try {
        const __agElectron = require('electron');
        if (__agElectron && __agElectron.contextBridge && __agElectron.ipcRenderer) {
            const makeCoalescedSaver = (channel) => {
                let inFlight = false;
                let queued = null;
                let hasQueued = false;
                const flush = async () => {
                    if (inFlight) return;
                    inFlight = true;
                    try {
                        while (hasQueued) {
                            const nextPayload = queued;
                            queued = null;
                            hasQueued = false;
                            try {
                                await __agElectron.ipcRenderer.invoke(channel, nextPayload);
                            } catch {}
                        }
                    } finally {
                        inFlight = false;
                    }
                };
                return (data) => {
                    queued = data || {};
                    hasQueued = true;
                    return flush();
                };
            };
            const saveModelNames = makeCoalescedSaver('ag-theme:save-model-names');
            const saveI18nCache = makeCoalescedSaver('ag-theme:save-i18n-cache');
            __agElectron.contextBridge.exposeInMainWorld('__AG_THEME_STORE__', {
                load: () => __agElectron.ipcRenderer.invoke('ag-theme:load-model-names'),
                save: (data) => saveModelNames(data),
                loadI18nCache: () => __agElectron.ipcRenderer.invoke('ag-theme:load-i18n-cache'),
                saveI18nCache: (data) => saveI18nCache(data),
                startExport: (opts) => __agElectron.ipcRenderer.invoke('ag-theme:start-export-job', opts || {}),
                getExportStatus: (jobId) => __agElectron.ipcRenderer.invoke('ag-theme:export-job-status', { jobId }),
                revealFile: (filePath) => __agElectron.ipcRenderer.invoke('ag-theme:reveal-file', { path: filePath }),
                getAccountStats: () => __agElectron.ipcRenderer.invoke('ag-theme:get-account-stats'),
            });
        }
    } catch {}
    try {
        if (window !== window.top) return;
        const __agFs = require('fs');
        const __agPath = require('path');
        const __agOs = require('os');
        const __agThemeDir = __agPath.join(__agOs.homedir(), '.gemini', 'config', 'theme');
        const __agThemePath = __agPath.join(__agThemeDir, 'custom_theme.js');
        const __agNamesPath = __agPath.join(__agThemeDir, 'model_names.json');
        const __agI18nPath = __agPath.join(__agThemeDir, 'auto_i18n_cache.json');
        let __agInitObj = {};
        let __agInitJson = '{}';
        let __agI18nJson = '{}';
        try {
            if (__agFs.existsSync(__agNamesPath)) {
                const parsed = JSON.parse(__agFs.readFileSync(__agNamesPath, 'utf-8') || '{}');
                if (parsed && typeof parsed === 'object') {
                    __agInitObj = parsed;
                    __agInitJson = JSON.stringify(parsed);
                }
            }
        } catch {}
        try {
            if (__agFs.existsSync(__agI18nPath)) {
                const parsedI18n = JSON.parse(__agFs.readFileSync(__agI18nPath, 'utf-8') || '{}');
                if (parsedI18n && typeof parsedI18n === 'object') {
                    __agI18nJson = JSON.stringify(parsedI18n);
                }
            }
        } catch {}
        const __agInitLang = (__agInitObj && __agInitObj.__language__) || 'en';
        if (__agInitLang && __agInitLang !== 'en') {
            try {
                const __agAttachCloak = () => {
                    const rootEl = document.documentElement;
                    if (!rootEl || document.getElementById('ag-pre-cloak')) return Boolean(rootEl);
                    const st = document.createElement('style');
                    st.id = 'ag-pre-cloak';
                    st.textContent = 'body{opacity:0!important}';
                    rootEl.appendChild(st);
                    setTimeout(() => { try { document.getElementById('ag-pre-cloak')?.remove(); } catch {} }, 180);
                    return true;
                };
                if (!__agAttachCloak()) {
                    const __agCloakObs = new MutationObserver(() => {
                        if (__agAttachCloak()) __agCloakObs.disconnect();
                    });
                    __agCloakObs.observe(document, { childList: true });
                }
            } catch {}
        }
        const __agBoot = () => {
            try {
                if (window.__AG_CUSTOM_THEME_LOADED__) {
                    document.getElementById('ag-pre-cloak')?.remove();
                    return;
                }
                if (!__agFs.existsSync(__agThemePath)) {
                    document.getElementById('ag-pre-cloak')?.remove();
                    return;
                }
                const s = document.createElement('script');
                s.id = 'ag-custom-theme-preload-script';
                s.textContent = `window.__AG_INITIAL_MODEL_NAMES__ = ${__agInitJson};\nwindow.__AG_INITIAL_I18N_CACHE__ = ${__agI18nJson};\n` + __agFs.readFileSync(__agThemePath, 'utf-8');
                (document.head || document.documentElement).appendChild(s);
            } catch {
                try { document.getElementById('ag-pre-cloak')?.remove(); } catch {}
            }
        };
        if (document.readyState === 'loading') {
            window.addEventListener('DOMContentLoaded', __agBoot, { once: true });
        } else {
            __agBoot();
        }
    } catch {}
})();
__HOOK_END__
""".replace("__HOOK_START__", HOOK_START).replace("__HOOK_END__", HOOK_END)


def find_asar(explicit: str | None) -> Path:
    if explicit:
        p = Path(explicit)
        if not p.is_file():
            raise FileNotFoundError(f"app.asar not found: {p}")
        return p
    for cand in DEFAULT_ASAR_CANDIDATES:
        if cand.is_file():
            return cand
    raise FileNotFoundError("Could not locate Antigravity resources/app.asar automatically. Pass --asar <path>.")


def strip_existing_hook(text: str) -> str:
    pattern = re.compile(re.escape(HOOK_START) + r".*?" + re.escape(HOOK_END), re.DOTALL)
    return pattern.sub("", text)


def compute_integrity(data: bytes, block_size: int = 4 * 1024 * 1024) -> dict:
    full_hash = hashlib.sha256(data).hexdigest()
    blocks = []
    if len(data) == 0:
        blocks.append(hashlib.sha256(b"").hexdigest())
    else:
        for i in range(0, len(data), block_size):
            blocks.append(hashlib.sha256(data[i : i + block_size]).hexdigest())
    return {
        "algorithm": "SHA256",
        "hash": full_hash,
        "blockSize": block_size,
        "blocks": blocks,
    }


def read_asar(asar_path: Path):
    with open(asar_path, "rb") as f:
        hdr = f.read(16)
        _, hdr_size, _, json_len = struct.unpack("<IIII", hdr)
        meta = json.loads(f.read(json_len).decode("utf-8"))
        base_offset = 8 + hdr_size
        f.seek(base_offset)
        payload = f.read()
    return meta, payload


def collect_files(node: dict, prefix: str = ""):
    out = []
    for name, entry in node.get("files", {}).items():
        path = f"{prefix}/{name}" if prefix else name
        if "files" in entry:
            out.extend(collect_files(entry, path))
        else:
            out.append((path, entry))
    return out


def write_asar(target_path: Path, meta: dict, payload: bytes, replacements: dict[str, bytes]):
    # Rebuild payload cleanly in deterministic order, updating offsets, sizes, and integrity
    entries = collect_files(meta)
    chunks = []
    cursor = 0

    for rel_path, entry in entries:
        if entry.get("unpacked") or "offset" not in entry:
            continue
        if rel_path in replacements:
            data = replacements[rel_path]
            entry["size"] = len(data)
            if "integrity" in entry:
                bs = entry["integrity"].get("blockSize", 4 * 1024 * 1024)
                entry["integrity"] = compute_integrity(data, bs)
        else:
            old_off = int(entry["offset"])
            old_sz = int(entry["size"])
            data = payload[old_off : old_off + old_sz]
        entry["offset"] = str(cursor)
        chunks.append(data)
        cursor += len(data)

    json_bytes = json.dumps(meta, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    json_len = len(json_bytes)
    pad_len = (4 - (json_len % 4)) % 4
    inner_size = 4 + json_len + pad_len
    header_size = 4 + inner_size

    header = struct.pack("<IIII", 4, header_size, inner_size, json_len) + json_bytes + (b"\x00" * pad_len)

    tmp_path = target_path.with_suffix(".asar.tmp")
    with open(tmp_path, "wb") as f:
        f.write(header)
        for ch in chunks:
            f.write(ch)
    try:
        os.replace(tmp_path, target_path)
    except Exception:
        if tmp_path.exists():
            try:
                tmp_path.unlink()
            except Exception:
                pass
        raise


def patch_asar(asar_path: Path):
    backup_path = asar_path.with_name("app.asar.backup")
    if not backup_path.exists():
        shutil.copy2(asar_path, backup_path)
        print(f"[OK] Backup created: {backup_path}")
    else:
        print(f"[INFO] Backup already exists: {backup_path}")

    meta, payload = read_asar(asar_path)

    def get_text(rel_path: str) -> str:
        node = meta
        for part in rel_path.split("/"):
            node = node["files"][part]
        off = int(node["offset"])
        sz = int(node["size"])
        return payload[off : off + sz].decode("utf-8")

    # 1. Patch dist/utils.js (Main-process hook)
    utils_src = strip_existing_hook(get_text("dist/utils.js"))
    if UTILS_ANCHOR not in utils_src:
        raise RuntimeError(f"Anchor not found in dist/utils.js: {UTILS_ANCHOR}")
    utils_patched = utils_src.replace(UTILS_ANCHOR, UTILS_ANCHOR + "\n        " + UTILS_HOOK, 1)

    # 2. Patch dist/preload.js (Preload hook)
    preload_src = strip_existing_hook(get_text("dist/preload.js"))
    preload_patched = preload_src.rstrip() + "\n" + PRELOAD_HOOK

    replacements = {
        "dist/utils.js": utils_patched.encode("utf-8"),
        "dist/preload.js": preload_patched.encode("utf-8"),
    }

    write_asar(asar_path, meta, payload, replacements)
    print(f"[OK] Patched app.asar successfully: {asar_path}")
    print("[INFO] Hooks installed: dist/utils.js (Main-process CSP + loader) & dist/preload.js (Preload fallback)")


def restore_asar(asar_path: Path):
    backup_path = asar_path.with_name("app.asar.backup")
    if not backup_path.is_file():
        raise FileNotFoundError(f"Backup not found: {backup_path}")
    shutil.copy2(backup_path, asar_path)
    print(f"[OK] Restored {asar_path} from {backup_path}")


def main():
    parser = argparse.ArgumentParser(description="Antigravity Dual-Hook app.asar Patcher")
    parser.add_argument("--asar", help="Path to Antigravity resources/app.asar")
    parser.add_argument("--restore", action="store_true", help="Restore app.asar from app.asar.backup")
    args = parser.parse_args()

    asar_path = find_asar(args.asar)
    if args.restore:
        restore_asar(asar_path)
    else:
        patch_asar(asar_path)


if __name__ == "__main__":
    try:
        main()
    except PermissionError as exc:
        print(f"[ERROR] PermissionError (Antigravity may be holding a lock on app.asar): {exc}", file=sys.stderr)
        sys.exit(2)
    except Exception as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        sys.exit(1)
