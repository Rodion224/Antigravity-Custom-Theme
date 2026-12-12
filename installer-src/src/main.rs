// Antigravity Custom Theme Single-File Installer
// Copyright (C) 2026 Rodion224
// SPDX-License-Identifier: GPL-3.0-or-later

use serde_json::{json, Value};
use std::collections::HashMap;
use std::env;
use std::fs;
use std::io::{self, Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

const HOOK_START: &str = "/* AG_CUSTOM_THEME_HOOK_START */";
const HOOK_END: &str = "/* AG_CUSTOM_THEME_HOOK_END */";
const UTILS_ANCHOR: &str = "hubContents.on('did-finish-load', handleDidFinishLoad);";

const CUSTOM_THEME_JS: &str = include_str!("../../shared/custom_theme.js");
const EXPORT_CHATS_PY: &str = include_str!("../../shared/export_chats.py");
const PATCH_ANTIGRAVITY_PY: &str = include_str!("../../antigravity-electron/patch_antigravity.py");
const APPLY_PATCH_CMD: &str = include_str!("../../antigravity-electron/apply_patch.cmd");
const UTILS_HOOK: &str = include_str!(concat!(env!("OUT_DIR"), "/utils_hook.js"));
const PRELOAD_HOOK: &str = include_str!(concat!(env!("OUT_DIR"), "/preload_hook.js"));

const ADDON_JSON: &str = include_str!("../../antigravity-rust/custom-theme/addon.json");
const MOUNT_JS: &str = include_str!("../../antigravity-rust/custom-theme/mount.js");
const PRELOAD_JS: &str = include_str!("../../antigravity-rust/custom-theme/preload.js");
const THEME_SIDECAR_EXE: &[u8] = include_bytes!(concat!(env!("OUT_DIR"), "/theme-sidecar.exe"));

// Minimal zero-dependency FIPS 180-4 SHA-256 for ASAR block integrity.
mod sha256 {
    const K: [u32; 64] = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ];

    pub fn digest_hex(data: &[u8]) -> String {
        let mut h: [u32; 8] = [
            0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
            0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
        ];

        let bit_len = (data.len() as u64).wrapping_mul(8);
        let mut padded = Vec::with_capacity(data.len() + 72);
        padded.extend_from_slice(data);
        padded.push(0x80);
        while (padded.len() % 64) != 56 {
            padded.push(0);
        }
        padded.extend_from_slice(&bit_len.to_be_bytes());

        for chunk in padded.chunks_exact(64) {
            let mut w = [0u32; 64];
            for i in 0..16 {
                w[i] = u32::from_be_bytes([chunk[i * 4], chunk[i * 4 + 1], chunk[i * 4 + 2], chunk[i * 4 + 3]]);
            }
            for i in 16..64 {
                let s0 = w[i - 15].rotate_right(7) ^ w[i - 15].rotate_right(18) ^ (w[i - 15] >> 3);
                let s1 = w[i - 2].rotate_right(17) ^ w[i - 2].rotate_right(19) ^ (w[i - 2] >> 10);
                w[i] = w[i - 16].wrapping_add(s0).wrapping_add(w[i - 7]).wrapping_add(s1);
            }

            let [mut a, mut b, mut c, mut d, mut e, mut f, mut g, mut hh] = h;
            for i in 0..64 {
                let s1 = e.rotate_right(6) ^ e.rotate_right(11) ^ e.rotate_right(25);
                let ch = (e & f) ^ ((!e) & g);
                let temp1 = hh.wrapping_add(s1).wrapping_add(ch).wrapping_add(K[i]).wrapping_add(w[i]);
                let s0 = a.rotate_right(2) ^ a.rotate_right(13) ^ a.rotate_right(22);
                let maj = (a & b) ^ (a & c) ^ (b & c);
                let temp2 = s0.wrapping_add(maj);

                hh = g;
                g = f;
                f = e;
                e = d.wrapping_add(temp1);
                d = c;
                c = b;
                b = a;
                a = temp1.wrapping_add(temp2);
            }

            h[0] = h[0].wrapping_add(a);
            h[1] = h[1].wrapping_add(b);
            h[2] = h[2].wrapping_add(c);
            h[3] = h[3].wrapping_add(d);
            h[4] = h[4].wrapping_add(e);
            h[5] = h[5].wrapping_add(f);
            h[6] = h[6].wrapping_add(g);
            h[7] = h[7].wrapping_add(hh);
        }

        let mut hex = String::with_capacity(64);
        for word in h {
            use std::fmt::Write;
            let _ = write!(&mut hex, "{:08x}", word);
        }
        hex
    }
}

fn read_le_u32(slice: &[u8]) -> u32 {
    u32::from_le_bytes([slice[0], slice[1], slice[2], slice[3]])
}

fn read_asar(path: &Path) -> Result<(Value, Vec<u8>), String> {
    let mut file = fs::File::open(path).map_err(|e| format!("Failed to open {}: {e}", path.display()))?;
    let mut hdr = [0u8; 16];
    file.read_exact(&mut hdr).map_err(|e| format!("Invalid ASAR header: {e}"))?;
    let hdr_size = read_le_u32(&hdr[4..8]) as usize;
    let json_len = read_le_u32(&hdr[12..16]) as usize;

    let mut json_bytes = vec![0u8; json_len];
    file.read_exact(&mut json_bytes).map_err(|e| format!("Failed to read ASAR metadata: {e}"))?;
    let meta: Value = serde_json::from_slice(&json_bytes).map_err(|e| format!("Invalid ASAR JSON: {e}"))?;

    let mut all = Vec::new();
    let mut f2 = fs::File::open(path).map_err(|e| format!("Failed to re-open {}: {e}", path.display()))?;
    f2.read_to_end(&mut all).map_err(|e| format!("Failed to read ASAR payload: {e}"))?;
    let base_offset = 8 + hdr_size;
    if base_offset > all.len() {
        return Err("Corrupted ASAR header size".to_string());
    }
    Ok((meta, all[base_offset..].to_vec()))
}

fn compute_integrity(data: &[u8], block_size: usize) -> Value {
    let bs = if block_size == 0 { 4 * 1024 * 1024 } else { block_size };
    let full_hash = sha256::digest_hex(data);
    let mut blocks = Vec::new();
    if data.is_empty() {
        blocks.push(Value::String(sha256::digest_hex(&[])));
    } else {
        for ch in data.chunks(bs) {
            blocks.push(Value::String(sha256::digest_hex(ch)));
        }
    }
    json!({
        "algorithm": "SHA256",
        "hash": full_hash,
        "blockSize": bs,
        "blocks": blocks,
    })
}

fn rebuild_asar_node(
    node: &mut Value,
    prefix: &str,
    payload: &[u8],
    replacements: &HashMap<String, Vec<u8>>,
    chunks: &mut Vec<Vec<u8>>,
    cursor: &mut usize,
) -> Result<(), String> {
    let Some(obj) = node.as_object_mut() else {
        return Ok(());
    };
    if let Some(files_val) = obj.get_mut("files") {
        if let Some(files_map) = files_val.as_object_mut() {
            for (name, child) in files_map.iter_mut() {
                let rel = if prefix.is_empty() {
                    name.clone()
                } else {
                    format!("{prefix}/{name}")
                };
                rebuild_asar_node(child, &rel, payload, replacements, chunks, cursor)?;
            }
        }
        return Ok(());
    }

    let is_unpacked = obj.get("unpacked").and_then(|v| v.as_bool()).unwrap_or(false);
    if is_unpacked || !obj.contains_key("offset") {
        return Ok(());
    }

    let data: Vec<u8> = if let Some(rep) = replacements.get(prefix) {
        let len = rep.len();
        obj.insert("size".to_string(), json!(len));
        if let Some(integ) = obj.get("integrity").and_then(|v| v.as_object()) {
            let bs = integ.get("blockSize").and_then(|v| v.as_u64()).unwrap_or(4 * 1024 * 1024) as usize;
            obj.insert("integrity".to_string(), compute_integrity(rep, bs));
        }
        rep.clone()
    } else {
        let old_off_str = obj.get("offset").and_then(|v| v.as_str()).ok_or("Missing offset string")?;
        let old_off: usize = old_off_str.parse().map_err(|_| "Bad offset")?;
        let old_sz = obj.get("size").and_then(|v| v.as_u64()).ok_or("Missing size")? as usize;
        if old_off + old_sz > payload.len() {
            return Err(format!("Out of bounds ASAR slice for {prefix}"));
        }
        payload[old_off..old_off + old_sz].to_vec()
    };

    obj.insert("offset".to_string(), Value::String(cursor.to_string()));
    *cursor += data.len();
    chunks.push(data);
    Ok(())
}

fn write_asar(target: &Path, meta: &mut Value, payload: &[u8], replacements: &HashMap<String, Vec<u8>>) -> Result<(), String> {
    let mut chunks = Vec::new();
    let mut cursor = 0usize;
    rebuild_asar_node(meta, "", payload, replacements, &mut chunks, &mut cursor)?;

    let json_bytes = serde_json::to_vec(meta).map_err(|e| format!("Serialize ASAR meta failed: {e}"))?;
    let json_len = json_bytes.len();
    let pad_len = (4 - (json_len % 4)) % 4;
    let inner_size = 4 + json_len + pad_len;
    let header_size = 4 + inner_size;

    let tmp_path = target.with_extension("asar.tmp");
    {
        let mut f = fs::File::create(&tmp_path).map_err(|e| format!("Create temp ASAR failed: {e}"))?;
        f.write_all(&4u32.to_le_bytes()).map_err(|e| e.to_string())?;
        f.write_all(&(header_size as u32).to_le_bytes()).map_err(|e| e.to_string())?;
        f.write_all(&(inner_size as u32).to_le_bytes()).map_err(|e| e.to_string())?;
        f.write_all(&(json_len as u32).to_le_bytes()).map_err(|e| e.to_string())?;
        f.write_all(&json_bytes).map_err(|e| e.to_string())?;
        if pad_len > 0 {
            f.write_all(&vec![0u8; pad_len]).map_err(|e| e.to_string())?;
        }
        for ch in &chunks {
            f.write_all(ch).map_err(|e| e.to_string())?;
        }
        f.flush().map_err(|e| e.to_string())?;
    }

    fs::rename(&tmp_path, target).map_err(|e| {
        let _ = fs::remove_file(&tmp_path);
        format!("Failed to replace {} (is Antigravity.exe still running?): {e}", target.display())
    })
}

fn get_asar_text(meta: &Value, payload: &[u8], rel: &str) -> Result<String, String> {
    let mut cur = meta;
    for part in rel.split('/') {
        cur = cur
            .get("files")
            .and_then(|f| f.get(part))
            .ok_or_else(|| format!("File not found in ASAR: {rel}"))?;
    }
    let off: usize = cur
        .get("offset")
        .and_then(|v| v.as_str())
        .and_then(|s| s.parse().ok())
        .ok_or_else(|| format!("Invalid offset in ASAR: {rel}"))?;
    let sz = cur
        .get("size")
        .and_then(|v| v.as_u64())
        .ok_or_else(|| format!("Invalid size in ASAR: {rel}"))? as usize;
    String::from_utf8(payload[off..off + sz].to_vec()).map_err(|e| format!("UTF-8 decode error for {rel}: {e}"))
}

fn strip_existing_hook(src: &str) -> String {
    let mut out = src.to_string();
    while let Some(s) = out.find(HOOK_START) {
        if let Some(rel_e) = out[s..].find(HOOK_END) {
            let e = s + rel_e + HOOK_END.len();
            out.replace_range(s..e, "");
        } else {
            break;
        }
    }
    out
}

fn user_home() -> PathBuf {
    env::var_os("USERPROFILE")
        .or_else(|| env::var_os("HOME"))
        .map(PathBuf::from)
        .expect("Cannot determine USERPROFILE/HOME")
}

fn theme_dir() -> PathBuf {
    user_home().join(".gemini").join("config").join("theme")
}

fn rust_addon_dir() -> PathBuf {
    user_home()
        .join(".gemini")
        .join("antigravity")
        .join("rust-addons")
        .join("custom-theme")
}

fn find_electron_asar(explicit: Option<&Path>) -> Option<PathBuf> {
    if let Some(p) = explicit {
        return p.is_file().then(|| p.to_path_buf());
    }
    let mut candidates = Vec::new();
    if let Some(la) = env::var_os("LOCALAPPDATA") {
        let la_p = PathBuf::from(la);
        candidates.push(la_p.join("Programs").join("Antigravity").join("resources").join("app.asar"));
        candidates.push(la_p.join("Antigravity").join("resources").join("app.asar"));
    }
    if let Some(pf) = env::var_os("PROGRAMFILES") {
        candidates.push(PathBuf::from(pf).join("Antigravity").join("resources").join("app.asar"));
    }
    candidates.into_iter().find(|p| p.is_file())
}

fn detect_rust_client_installed() -> bool {
    let ag_dir = user_home().join(".gemini").join("antigravity");
    if ag_dir.join("rust-addons").is_dir() {
        return true;
    }
    if let Some(la) = env::var_os("LOCALAPPDATA") {
        let p = PathBuf::from(la).join("Programs").join("AntigravityRust").join("antigravity-rust.exe");
        if p.is_file() {
            return true;
        }
    }
    false
}

fn is_process_running(image_name: &str) -> bool {
    let filter = format!("IMAGENAME eq {image_name}");
    let Ok(out) = Command::new("tasklist")
        .args(["/FI", &filter, "/NH"])
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .output()
    else {
        return false;
    };
    let text = String::from_utf8_lossy(&out.stdout).to_ascii_lowercase();
    text.contains(&image_name.to_ascii_lowercase())
}

fn kill_process(image_name: &str) {
    let _ = Command::new("taskkill")
        .args(["/IM", image_name, "/F"])
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .status();
}

fn prompt_line(msg: &str) -> String {
    print!("{msg}");
    let _ = io::stdout().flush();
    let mut buf = String::new();
    let _ = io::stdin().read_line(&mut buf);
    buf.trim().to_string()
}

fn write_shared_files() -> Result<(), String> {
    let td = theme_dir();
    fs::create_dir_all(&td).map_err(|e| format!("mkdir {}: {e}", td.display()))?;
    fs::write(td.join("custom_theme.js"), CUSTOM_THEME_JS.as_bytes()).map_err(|e| e.to_string())?;
    fs::write(td.join("export_chats.py"), EXPORT_CHATS_PY.as_bytes()).map_err(|e| e.to_string())?;
    fs::write(td.join("patch_antigravity.py"), PATCH_ANTIGRAVITY_PY.as_bytes()).map_err(|e| e.to_string())?;
    fs::write(td.join("apply_patch.cmd"), APPLY_PATCH_CMD.as_bytes()).map_err(|e| e.to_string())?;
    println!("[OK] Shared theme files updated / Obshchie fayly obnovleny: {}", td.display());
    Ok(())
}

fn install_electron(asar_path: &Path, auto_yes: bool) -> Result<(), String> {
    if is_process_running("Antigravity.exe") {
        if auto_yes {
            println!("[INFO] Closing Antigravity.exe...");
            kill_process("Antigravity.exe");
            std::thread::sleep(std::time::Duration::from_millis(800));
        } else {
            let ans = prompt_line(
                "[!] Antigravity.exe is running. Close it automatically before patching app.asar? [Y/n]: ",
            );
            if ans.is_empty() || ans.eq_ignore_ascii_case("y") || ans.eq_ignore_ascii_case("yes") {
                kill_process("Antigravity.exe");
                std::thread::sleep(std::time::Duration::from_millis(800));
            } else {
                return Err("Antigravity.exe must be closed before patching app.asar".to_string());
            }
        }
    }

    let backup_path = asar_path.with_file_name("app.asar.backup");
    if !backup_path.is_file() {
        fs::copy(asar_path, &backup_path)
            .map_err(|e| format!("Failed to create backup {}: {e}", backup_path.display()))?;
        println!("[OK] Created backup: {}", backup_path.display());
    } else {
        println!("[INFO] Backup exists: {}", backup_path.display());
    }

    let (mut meta, payload) = read_asar(asar_path)?;
    let utils_src = strip_existing_hook(&get_asar_text(&meta, &payload, "dist/utils.js")?);
    if !utils_src.contains(UTILS_ANCHOR) {
        return Err(format!("Anchor not found in dist/utils.js: {UTILS_ANCHOR}"));
    }
    let utils_patched = utils_src.replacen(UTILS_ANCHOR, &format!("{UTILS_ANCHOR}\n        {UTILS_HOOK}"), 1);

    let preload_src = strip_existing_hook(&get_asar_text(&meta, &payload, "dist/preload.js")?);
    let preload_patched = format!("{}\n{}\n", preload_src.trim_end(), PRELOAD_HOOK);

    let mut replacements = HashMap::new();
    replacements.insert("dist/utils.js".to_string(), utils_patched.into_bytes());
    replacements.insert("dist/preload.js".to_string(), preload_patched.into_bytes());

    write_asar(asar_path, &mut meta, &payload, &replacements)?;
    println!("[OK] Official Antigravity (Electron) patched: {}", asar_path.display());
    Ok(())
}

fn restore_electron(asar_path: &Path, auto_yes: bool) -> Result<(), String> {
    if is_process_running("Antigravity.exe") {
        if auto_yes {
            kill_process("Antigravity.exe");
            std::thread::sleep(std::time::Duration::from_millis(800));
        } else {
            let ans = prompt_line("[!] Antigravity.exe is running. Close it to restore app.asar? [Y/n]: ");
            if ans.is_empty() || ans.eq_ignore_ascii_case("y") {
                kill_process("Antigravity.exe");
                std::thread::sleep(std::time::Duration::from_millis(800));
            } else {
                return Err("Antigravity.exe must be closed to restore app.asar".to_string());
            }
        }
    }
    let backup = asar_path.with_file_name("app.asar.backup");
    if !backup.is_file() {
        return Err(format!("Backup not found: {}", backup.display()));
    }
    fs::copy(&backup, asar_path).map_err(|e| format!("Restore failed: {e}"))?;
    println!("[OK] Restored {} from {}", asar_path.display(), backup.display());
    Ok(())
}

fn install_rust_addon(auto_yes: bool) -> Result<(), String> {
    let dir = rust_addon_dir();
    fs::create_dir_all(&dir).map_err(|e| format!("mkdir {}: {e}", dir.display()))?;

    if is_process_running("theme-sidecar.exe") {
        println!("[INFO] Stopping theme-sidecar.exe before updating files...");
        kill_process("theme-sidecar.exe");
        std::thread::sleep(std::time::Duration::from_millis(400));
    }
    let rust_was_running = is_process_running("antigravity-rust.exe");
    if rust_was_running && !auto_yes {
        println!("[INFO] Note: antigravity-rust is currently running; a full Tray -> Exit restart will be needed.");
    }

    fs::write(dir.join("addon.json"), ADDON_JSON.as_bytes()).map_err(|e| e.to_string())?;
    fs::write(dir.join("mount.js"), MOUNT_JS.as_bytes()).map_err(|e| e.to_string())?;
    fs::write(dir.join("preload.js"), PRELOAD_JS.as_bytes()).map_err(|e| e.to_string())?;
    fs::write(dir.join("custom_theme.js"), CUSTOM_THEME_JS.as_bytes()).map_err(|e| e.to_string())?;
    fs::write(dir.join("export_chats.py"), EXPORT_CHATS_PY.as_bytes()).map_err(|e| e.to_string())?;

    let sidecar_dst = dir.join("theme-sidecar.exe");
    if let Err(e) = fs::write(&sidecar_dst, THEME_SIDECAR_EXE) {
        if is_process_running("antigravity-rust.exe") {
            kill_process("theme-sidecar.exe");
            std::thread::sleep(std::time::Duration::from_millis(500));
            fs::write(&sidecar_dst, THEME_SIDECAR_EXE)
                .map_err(|e2| format!("Failed writing {}: {e2} (close antigravity-rust from tray and retry)", sidecar_dst.display()))?;
        } else {
            return Err(format!("Failed writing {}: {e}", sidecar_dst.display()));
        }
    }

    println!(
        "[OK] Cheburektt/antigravity-rust addon installed: {}\n     Client repo: https://github.com/Cheburektt/antigravity-rust",
        dir.display()
    );
    Ok(())
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum Action {
    AutoPrompt,
    Both,
    ElectronOnly,
    RustOnly,
    RestoreElectron,
}

fn main() {
    let mut action = Action::AutoPrompt;
    let mut auto_yes = false;
    let mut explicit_asar: Option<PathBuf> = None;

    let mut args = env::args().skip(1);
    while let Some(arg) = args.next() {
        match arg.as_str() {
            "--all" | "--both" => action = Action::Both,
            "--electron" => action = Action::ElectronOnly,
            "--rust" => action = Action::RustOnly,
            "--restore" => action = Action::RestoreElectron,
            "--yes" | "-y" => auto_yes = true,
            "--asar" => {
                if let Some(p) = args.next() {
                    explicit_asar = Some(PathBuf::from(p));
                }
            }
            "--help" | "-h" => {
                println!("Antigravity Custom Theme Installer v2.0.1");
                println!("Original Author: Rodion224 | License: GNU GPL v3.0");
                println!("Supports: Official Antigravity (Electron) & Cheburektt/antigravity-rust (https://github.com/Cheburektt/antigravity-rust)");
                println!("Flags: --all | --electron | --rust | --restore | --yes | --asar <path>");
                return;
            }
            _ => {}
        }
    }

    let found_asar = find_electron_asar(explicit_asar.as_deref());
    let found_rust = detect_rust_client_installed();

    println!("==================================================================");
    println!("  Antigravity Custom Theme & Chat Exporter Installer (v2.0.1)");
    println!("  Original Author: Rodion224 | License: GNU GPL v3.0");
    println!("  Official Antigravity (Electron) + Cheburektt/antigravity-rust");
    println!("  Rust client: https://github.com/Cheburektt/antigravity-rust");
    println!("==================================================================");
    println!(
        "Detected / Obnaruzheno:\n  - Official Antigravity (Electron): {}\n  - Cheburektt/antigravity-rust:     {}\n",
        found_asar.as_ref().map(|p| p.display().to_string()).unwrap_or_else(|| "not found / ne nayden".to_string()),
        if found_rust { "detected / nayden" } else { "ready to install (~/.gemini/antigravity/rust-addons)" }
    );

    if action == Action::AutoPrompt {
        println!("Choose action / Vyberite deystvie:");
        println!("  [1] Install / Update BOTH (Electron + Cheburektt/antigravity-rust)  [default]");
        println!("  [2] Official Antigravity (Electron) only / Tolko Electron");
        println!("  [3] Cheburektt/antigravity-rust only / Tolko Rust");
        println!("  [4] Restore Official Antigravity backup / Otkat Electron");
        println!("  [0] Exit / Vyhod");
        let choice = prompt_line("\nEnter choice [1]: ");
        action = match choice.as_str() {
            "" | "1" => Action::Both,
            "2" => Action::ElectronOnly,
            "3" => Action::RustOnly,
            "4" => Action::RestoreElectron,
            _ => return,
        };
    }

    let mut had_err = false;
    match action {
        Action::RestoreElectron => {
            if let Some(asar) = found_asar {
                if let Err(e) = restore_electron(&asar, auto_yes) {
                    eprintln!("[ERROR] {e}");
                    had_err = true;
                }
            } else {
                eprintln!("[ERROR] Official Antigravity app.asar not found.");
                had_err = true;
            }
        }
        Action::ElectronOnly => {
            if let Err(e) = write_shared_files() {
                eprintln!("[ERROR] {e}");
                had_err = true;
            }
            if let Some(asar) = found_asar {
                if let Err(e) = install_electron(&asar, auto_yes) {
                    eprintln!("[ERROR] {e}");
                    had_err = true;
                }
            } else {
                eprintln!("[ERROR] Official Antigravity app.asar not found.");
                had_err = true;
            }
        }
        Action::RustOnly => {
            if let Err(e) = write_shared_files() {
                eprintln!("[ERROR] {e}");
                had_err = true;
            }
            if let Err(e) = install_rust_addon(auto_yes) {
                eprintln!("[ERROR] {e}");
                had_err = true;
            }
        }
        Action::Both | Action::AutoPrompt => {
            if let Err(e) = write_shared_files() {
                eprintln!("[ERROR] {e}");
                had_err = true;
            }
            if let Some(asar) = &found_asar {
                if let Err(e) = install_electron(asar, auto_yes) {
                    eprintln!("[ERROR] Electron patch error: {e}");
                    had_err = true;
                }
            } else {
                println!("[SKIP] Official Antigravity app.asar not found, skipping Electron patch.");
            }
            if let Err(e) = install_rust_addon(auto_yes) {
                eprintln!("[ERROR] Rust addon error: {e}");
                had_err = true;
            }
        }
    }

    println!();
    if had_err {
        println!("[DONE WITH ERRORS] Check messages above.");
    } else {
        println!("[SUCCESS] Everything is installed / Vsyo uspeshno ustanovleno!");
        if matches!(action, Action::Both | Action::RustOnly) {
            println!("          Restart Cheburektt/antigravity-rust completely (Tray icon -> Exit) to reload the addon.");
        }
    }

    if !auto_yes {
        let _ = prompt_line("\nPress Enter to exit / Nazhmite Enter dlya vyhoda...");
    }
    if had_err {
        std::process::exit(1);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_sha256_known_vector() {
        assert_eq!(
            sha256::digest_hex(b"abc"),
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        );
        assert_eq!(
            sha256::digest_hex(b""),
            "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
        );
    }

    #[test]
    fn test_hook_extraction_nonempty() {
        assert!(UTILS_HOOK.contains("AG_CUSTOM_THEME_HOOK_START"));
        assert!(UTILS_HOOK.contains("ag-theme:start-export-job"));
        assert!(PRELOAD_HOOK.contains("__AG_THEME_STORE__"));
        assert!(PRELOAD_HOOK.contains("startExport"));
    }

    #[test]
    fn test_asar_roundtrip_integrity() {
        let f1 = b"console.log('a');\n";
        let f2 = b"const x = 123;";
        let mut meta = json!({
            "files": {
                "dist": {
                    "files": {
                        "utils.js": {
                            "size": f1.len(),
                            "offset": "0",
                            "integrity": compute_integrity(f1, 4 * 1024 * 1024)
                        },
                        "preload.js": {
                            "size": f2.len(),
                            "offset": f1.len().to_string(),
                            "integrity": compute_integrity(f2, 4 * 1024 * 1024)
                        }
                    }
                }
            }
        });
        let mut payload = Vec::new();
        payload.extend_from_slice(f1);
        payload.extend_from_slice(f2);

        let tmp = env::temp_dir().join("ag_installer_test.asar");
        let mut rep = HashMap::new();
        rep.insert("dist/utils.js".to_string(), b"console.log('patched');".to_vec());
        write_asar(&tmp, &mut meta, &payload, &rep).expect("write_asar");

        let (m2, p2) = read_asar(&tmp).expect("read_asar");
        assert_eq!(get_asar_text(&m2, &p2, "dist/utils.js").unwrap(), "console.log('patched');");
        assert_eq!(get_asar_text(&m2, &p2, "dist/preload.js").unwrap(), "const x = 123;");
        let _ = fs::remove_file(&tmp);
    }
}
