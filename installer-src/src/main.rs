// Antigravity Custom Theme Single-File Installer (GUI + CLI + Auto-Updater)
// Copyright (C) 2026 Rodion224
// SPDX-License-Identifier: GPL-3.0-or-later

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod gui;

use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::HashMap;
use std::env;
use std::fs;
use std::io::{self, Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

const HOOK_START: &str = "/* AG_CUSTOM_THEME_HOOK_START */";
const HOOK_END: &str = "/* AG_CUSTOM_THEME_HOOK_END */";
const UTILS_ANCHOR: &str = "hubContents.on('did-finish-load', handleDidFinishLoad);";
const GITHUB_RELEASES_API: &str =
    "https://api.github.com/repos/Rodion224/Antigravity-Custom-Theme/releases/latest";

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

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct ElectronStatus {
    pub asar_path: String,
    pub exists: bool,
    pub patched: bool,
    pub installed_version: String,
    pub has_backup: bool,
    pub running: bool,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct RustStatus {
    pub addons_root: String,
    pub exe_path: String,
    pub client_found: bool,
    pub installed: bool,
    pub installed_version: String,
    pub running: bool,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct GuiState {
    pub version: String,
    pub lang: String,
    pub dark: bool,
    pub first_boot: bool,
    pub shared_dir: String,
    pub electron: ElectronStatus,
    pub rust: RustStatus,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct UpdateInfo {
    pub checked: bool,
    pub has_update: bool,
    pub current_version: String,
    pub latest_version: String,
    pub release_url: String,
    pub download_url: String,
    pub notes: String,
    pub error: String,
}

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

pub fn parse_semver(raw: &str) -> Option<(u64, u64, u64)> {
    let cleaned = raw.trim().trim_start_matches(['v', 'V']);
    let core = cleaned.split(['-', '+']).next().unwrap_or("");
    let mut parts = core.split('.');
    let maj = parts.next()?.parse::<u64>().ok()?;
    let min = parts.next().unwrap_or("0").parse::<u64>().ok()?;
    let pat = parts.next().unwrap_or("0").parse::<u64>().ok()?;
    Some((maj, min, pat))
}

pub fn is_newer_version(latest: &str, current: &str) -> bool {
    match (parse_semver(latest), parse_semver(current)) {
        (Some(l), Some(c)) => l > c,
        _ => false,
    }
}

fn hidden_cmd(prog: &str) -> Command {
    let mut cmd = Command::new(prog);
    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);
    cmd
}

pub fn check_github_update() -> UpdateInfo {
    let current = env!("CARGO_PKG_VERSION").to_string();
    let mut out = UpdateInfo {
        checked: true,
        has_update: false,
        current_version: current.clone(),
        latest_version: String::new(),
        release_url: "https://github.com/Rodion224/Antigravity-Custom-Theme/releases".to_string(),
        download_url: String::new(),
        notes: String::new(),
        error: String::new(),
    };

    let res = hidden_cmd("curl.exe")
        .args([
            "-fsSL",
            "--ssl-no-revoke",
            "--connect-timeout",
            "3",
            "--max-time",
            "6",
            "-H",
            "Accept: application/vnd.github+json",
            "-H",
            "User-Agent: AntigravityCustomThemeInstaller",
            GITHUB_RELEASES_API,
        ])
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .output();

    let output = match res {
        Ok(o) => o,
        Err(e) => {
            out.error = format!("curl failed: {e}");
            return out;
        }
    };

    if !output.status.success() {
        let err = String::from_utf8_lossy(&output.stderr).trim().to_string();
        out.error = if err.is_empty() {
            format!("HTTP check failed (code {:?})", output.status.code())
        } else {
            err
        };
        return out;
    }

    let Ok(val) = serde_json::from_slice::<Value>(&output.stdout) else {
        out.error = "Invalid JSON from GitHub Releases".to_string();
        return out;
    };

    let tag = val.get("tag_name").and_then(|v| v.as_str()).unwrap_or("").trim();
    let latest_clean = tag.trim_start_matches(['v', 'V']).to_string();
    out.latest_version = latest_clean.clone();
    if let Some(u) = val.get("html_url").and_then(|v| v.as_str()) {
        out.release_url = u.to_string();
    }
    if let Some(body) = val.get("body").and_then(|v| v.as_str()) {
        out.notes = body.chars().take(600).collect();
    }
    if let Some(assets) = val.get("assets").and_then(|v| v.as_array()) {
        for asset in assets {
            let name = asset.get("name").and_then(|v| v.as_str()).unwrap_or("");
            if name.to_ascii_lowercase().ends_with(".exe") {
                if let Some(dl) = asset.get("browser_download_url").and_then(|v| v.as_str()) {
                    out.download_url = dl.to_string();
                    break;
                }
            }
        }
    }

    out.has_update = !latest_clean.is_empty() && is_newer_version(&latest_clean, &current);
    out
}

pub fn download_and_self_update(download_url: &str, log: &mut dyn FnMut(&str, &str)) -> Result<(), String> {
    if download_url.is_empty() {
        return Err("Missing installer download URL in release".to_string());
    }
    let current_exe = env::current_exe().map_err(|e| format!("Cannot resolve current exe: {e}"))?;
    let tmp_exe = env::temp_dir().join("AntigravityCustomThemeInstaller_update.exe");
    let _ = fs::remove_file(&tmp_exe);

    log("info", "[INFO] Downloading latest installer from GitHub Releases...");
    let curl_res = hidden_cmd("curl.exe")
        .args([
            "-fsSL",
            "--ssl-no-revoke",
            "--connect-timeout",
            "15",
            "--max-time",
            "120",
            "--retry",
            "2",
            "-A",
            "AntigravityCustomThemeInstaller",
            "-o",
        ])
        .arg(&tmp_exe)
        .arg(download_url)
        .stdout(Stdio::null())
        .stderr(Stdio::piped())
        .output();

    let mut curl_ok = false;
    let mut curl_err = String::new();
    match curl_res {
        Ok(o) if o.status.success() && tmp_exe.is_file() => {
            curl_ok = true;
        }
        Ok(o) => {
            let err = String::from_utf8_lossy(&o.stderr).trim().to_string();
            curl_err = if err.is_empty() {
                format!("curl exit code {:?}", o.status.code())
            } else {
                err
            };
        }
        Err(e) => {
            curl_err = format!("curl error: {e}");
        }
    }

    if !curl_ok {
        log("warn", "[INFO] curl failed, retrying via PowerShell...");
        let _ = fs::remove_file(&tmp_exe);
        let ps_res = hidden_cmd("powershell.exe")
            .args([
                "-NoProfile",
                "-NonInteractive",
                "-Command",
                "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -UseBasicParsing -Uri $env:AG_UPD_URL -OutFile $env:AG_UPD_OUT",
            ])
            .env("AG_UPD_URL", download_url)
            .env("AG_UPD_OUT", &tmp_exe)
            .stdout(Stdio::null())
            .stderr(Stdio::piped())
            .output();
        match ps_res {
            Ok(o) if o.status.success() && tmp_exe.is_file() => {}
            Ok(o) => {
                let ps_err = String::from_utf8_lossy(&o.stderr).trim().to_string();
                return Err(format!(
                    "Failed to download update binary ({curl_err}{})",
                    if ps_err.is_empty() { String::new() } else { format!("; ps: {ps_err}") }
                ));
            }
            Err(e) => {
                return Err(format!("Failed to download update binary ({curl_err}; ps: {e})"));
            }
        }
    }

    let meta = fs::metadata(&tmp_exe).map_err(|e| format!("Stat error: {e}"))?;
    if meta.len() < 400_000 {
        let _ = fs::remove_file(&tmp_exe);
        return Err("Downloaded file is too small / invalid".to_string());
    }
    let mut head = [0u8; 2];
    if let Ok(mut f) = fs::File::open(&tmp_exe) {
        let _ = f.read_exact(&mut head);
    }
    if &head != b"MZ" {
        let _ = fs::remove_file(&tmp_exe);
        return Err("Downloaded file is not a valid Windows executable".to_string());
    }

    log("ok", "[OK] Update verified. Applying & restarting...");
    let script_path = env::temp_dir().join("ag_theme_self_update.cmd");
    let bat = format!(
        "@echo off\r\nset /a tries=0\r\n:waitloop\r\ntimeout /t 1 /nobreak >nul\r\nset /a tries+=1\r\nmove /Y \"{}\" \"{}\" >nul 2>&1\r\nif errorlevel 1 (\r\n  if %tries% LSS 12 goto waitloop\r\n  start \"\" \"{}\"\r\n  del \"%~f0\"\r\n  exit /b 1\r\n)\r\nstart \"\" \"{}\"\r\ndel \"%~f0\"\r\n",
        tmp_exe.display(),
        current_exe.display(),
        tmp_exe.display(),
        current_exe.display()
    );
    fs::write(&script_path, bat.as_bytes()).map_err(|e| format!("Write updater script: {e}"))?;

    hidden_cmd("cmd.exe")
        .args(["/C"])
        .arg(&script_path)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|e| format!("Launch updater failed: {e}"))?;

    Ok(())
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

fn write_asar(
    target: &Path,
    meta: &mut Value,
    payload: &[u8],
    replacements: &HashMap<String, Vec<u8>>,
) -> Result<(), String> {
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

pub fn user_home() -> PathBuf {
    env::var_os("USERPROFILE")
        .or_else(|| env::var_os("HOME"))
        .map(PathBuf::from)
        .expect("Cannot determine USERPROFILE/HOME")
}

pub fn theme_dir() -> PathBuf {
    user_home().join(".gemini").join("config").join("theme")
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct InstallerPrefs {
    pub dark: bool,
    pub lang: Option<String>,
}

impl Default for InstallerPrefs {
    fn default() -> Self {
        Self {
            dark: true,
            lang: None,
        }
    }
}

pub fn installer_prefs_path() -> PathBuf {
    user_home()
        .join(".gemini")
        .join("config")
        .join("installer_settings.json")
}

pub fn load_installer_prefs() -> InstallerPrefs {
    let path = installer_prefs_path();
    let Ok(raw) = fs::read_to_string(path) else {
        return InstallerPrefs::default();
    };
    serde_json::from_str::<InstallerPrefs>(&raw).unwrap_or_default()
}

pub fn save_installer_prefs(prefs: &InstallerPrefs) {
    let path = installer_prefs_path();
    if let Some(parent) = path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    if let Ok(json_str) = serde_json::to_string_pretty(prefs) {
        let _ = fs::write(path, json_str);
    }
}

pub fn default_rust_addons_root() -> PathBuf {
    user_home().join(".gemini").join("antigravity").join("rust-addons")
}

pub fn resolve_rust_addons_root(raw: &str) -> PathBuf {
    let p = PathBuf::from(raw.trim());
    if p.file_name().and_then(|n| n.to_str()).map(|s| s.eq_ignore_ascii_case("custom-theme")).unwrap_or(false) {
        if let Some(parent) = p.parent() {
            return parent.to_path_buf();
        }
    }
    p
}

pub fn resolve_electron_asar_input(raw: &str) -> Option<PathBuf> {
    let t = raw.trim().trim_matches('"');
    if t.is_empty() {
        return None;
    }
    let p = PathBuf::from(t);
    if p.is_file() {
        let name_low = p.file_name().and_then(|n| n.to_str()).unwrap_or("").to_ascii_lowercase();
        if name_low == "app.asar" {
            return Some(p);
        }
        if name_low.ends_with(".exe") {
            if let Some(dir) = p.parent() {
                let res_asar = dir.join("resources").join("app.asar");
                if res_asar.is_file() {
                    return Some(res_asar);
                }
                let direct_asar = dir.join("app.asar");
                if direct_asar.is_file() {
                    return Some(direct_asar);
                }
            }
        }
    } else if p.is_dir() {
        let res_asar = p.join("resources").join("app.asar");
        if res_asar.is_file() {
            return Some(res_asar);
        }
        let direct_asar = p.join("app.asar");
        if direct_asar.is_file() {
            return Some(direct_asar);
        }
    }
    None
}

pub fn find_electron_asar(explicit: Option<&Path>) -> Option<PathBuf> {
    if let Some(p) = explicit {
        return resolve_electron_asar_input(&p.to_string_lossy()).or_else(|| p.is_file().then(|| p.to_path_buf()));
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

pub fn detect_rust_exe(custom: Option<&Path>) -> Option<PathBuf> {
    if let Some(p) = custom {
        if p.is_file() {
            return Some(p.to_path_buf());
        }
    }
    let mut cands = Vec::new();
    if let Some(la) = env::var_os("LOCALAPPDATA") {
        let la_p = PathBuf::from(la);
        cands.push(la_p.join("Programs").join("AntigravityRust").join("antigravity-rust.exe"));
        cands.push(la_p.join("AntigravityRust").join("antigravity-rust.exe"));
    }
    if let Some(pf) = env::var_os("PROGRAMFILES") {
        cands.push(PathBuf::from(pf).join("AntigravityRust").join("antigravity-rust.exe"));
    }
    cands.into_iter().find(|p| p.is_file())
}

#[cfg(windows)]
fn query_process_image_path(pid: u32) -> Option<String> {
    use windows_sys::Win32::Foundation::CloseHandle;
    use windows_sys::Win32::System::Threading::{
        OpenProcess, QueryFullProcessImageNameW, PROCESS_QUERY_LIMITED_INFORMATION,
    };
    unsafe {
        let h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
        if h.is_null() {
            return None;
        }
        let mut buf = [0u16; 1024];
        let mut len: u32 = buf.len() as u32;
        let ok = QueryFullProcessImageNameW(h, 0, buf.as_mut_ptr(), &mut len);
        CloseHandle(h);
        if ok != 0 && len > 0 {
            Some(String::from_utf16_lossy(&buf[..len as usize]))
        } else {
            None
        }
    }
}

#[cfg(windows)]
fn find_verified_pids(image_name: &str, required_path_substr: Option<&str>) -> Vec<u32> {
    use windows_sys::Win32::Foundation::{CloseHandle, INVALID_HANDLE_VALUE};
    use windows_sys::Win32::System::Diagnostics::ToolHelp::{
        CreateToolhelp32Snapshot, Process32FirstW, Process32NextW, PROCESSENTRY32W,
        TH32CS_SNAPPROCESS,
    };
    let target_low = image_name.to_ascii_lowercase();
    let req_low = required_path_substr.map(|s| s.to_ascii_lowercase());
    let self_pid = std::process::id();
    let mut pids = Vec::new();
    unsafe {
        let snap = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
        if snap == INVALID_HANDLE_VALUE || snap.is_null() {
            return pids;
        }
        let mut entry: PROCESSENTRY32W = std::mem::zeroed();
        entry.dwSize = std::mem::size_of::<PROCESSENTRY32W>() as u32;
        if Process32FirstW(snap, &mut entry) != 0 {
            loop {
                let nul_pos = entry
                    .szExeFile
                    .iter()
                    .position(|&c| c == 0)
                    .unwrap_or(entry.szExeFile.len());
                let exe = String::from_utf16_lossy(&entry.szExeFile[..nul_pos]).to_ascii_lowercase();
                if exe == target_low && entry.th32ProcessID != self_pid {
                    let full_low = query_process_image_path(entry.th32ProcessID)
                        .map(|p| p.to_ascii_lowercase())
                        .unwrap_or_default();
                    // Hard guard: never touch Discord or unrelated apps even if something spoofs a name
                    if !full_low.contains("discord") {
                        let path_ok = match &req_low {
                            Some(req) => full_low.is_empty() || full_low.contains(req),
                            None => true,
                        };
                        if path_ok {
                            pids.push(entry.th32ProcessID);
                        }
                    }
                }
                if Process32NextW(snap, &mut entry) == 0 {
                    break;
                }
            }
        }
        CloseHandle(snap);
    }
    pids
}

#[cfg(not(windows))]
fn find_verified_pids(_image_name: &str, _required_path_substr: Option<&str>) -> Vec<u32> {
    Vec::new()
}

fn is_process_running(image_name: &str) -> bool {
    let req = if image_name.eq_ignore_ascii_case("Antigravity.exe") {
        Some("antigravity")
    } else if image_name.eq_ignore_ascii_case("antigravity-rust.exe") {
        Some("antigravity")
    } else if image_name.eq_ignore_ascii_case("theme-sidecar.exe") {
        Some("custom-theme")
    } else {
        None
    };
    !find_verified_pids(image_name, req).is_empty()
}

#[cfg(windows)]
fn kill_process(image_name: &str) {
    use windows_sys::Win32::Foundation::CloseHandle;
    use windows_sys::Win32::System::Threading::{OpenProcess, TerminateProcess, PROCESS_TERMINATE};
    let req = if image_name.eq_ignore_ascii_case("Antigravity.exe") {
        Some("antigravity")
    } else if image_name.eq_ignore_ascii_case("antigravity-rust.exe") {
        Some("antigravity")
    } else if image_name.eq_ignore_ascii_case("theme-sidecar.exe") {
        Some("custom-theme")
    } else {
        None
    };
    let pids = find_verified_pids(image_name, req);
    for pid in pids {
        unsafe {
            let h = OpenProcess(PROCESS_TERMINATE, 0, pid);
            if !h.is_null() {
                let _ = TerminateProcess(h, 0);
                CloseHandle(h);
            }
        }
    }
}

#[cfg(not(windows))]
fn kill_process(_image_name: &str) {}

pub fn inspect_electron_status(asar_opt: Option<&Path>) -> ElectronStatus {
    let asar_path = asar_opt.map(|p| p.to_path_buf());
    let exists = asar_path.as_ref().map(|p| p.is_file()).unwrap_or(false);
    let has_backup = asar_path
        .as_ref()
        .map(|p| p.with_file_name("app.asar.backup").is_file())
        .unwrap_or(false);
    let mut patched = false;
    let mut installed_version = String::new();
    if exists {
        if let Some(ref p) = asar_path {
            if let Ok((meta, payload)) = read_asar(p) {
                let u_txt = get_asar_text(&meta, &payload, "dist/utils.js").ok();
                let u_has = u_txt.as_ref().map(|s| s.contains(HOOK_START)).unwrap_or(false);
                if let Some(ref txt) = u_txt {
                    if let Some(idx) = txt.find("AG_THEME_VER:") {
                        let rest = &txt[idx + "AG_THEME_VER:".len()..];
                        let ver: String = rest.chars().take_while(|c| c.is_ascii_alphanumeric() || *c == '.' || *c == '-').collect();
                        if !ver.is_empty() {
                            installed_version = ver;
                        }
                    }
                }
                let p_has = get_asar_text(&meta, &payload, "dist/preload.js")
                    .map(|s| s.contains(HOOK_START))
                    .unwrap_or(false);
                patched = u_has || p_has;
            }
        }
    }
    ElectronStatus {
        asar_path: asar_path.map(|p| p.display().to_string()).unwrap_or_default(),
        exists,
        patched,
        installed_version,
        has_backup,
        running: is_process_running("Antigravity.exe"),
    }
}

pub fn inspect_rust_status(addons_root: &Path, custom_exe: Option<&Path>) -> RustStatus {
    let addon_dir = addons_root.join("custom-theme");
    let manifest_p = addon_dir.join("addon.json");
    let script_p = addon_dir.join("custom_theme.js");
    let installed = manifest_p.is_file() && script_p.is_file();
    let mut installed_version = String::new();
    if installed {
        if let Ok(txt) = fs::read_to_string(&manifest_p) {
            if let Ok(val) = serde_json::from_str::<Value>(&txt) {
                installed_version = val.get("version").and_then(|v| v.as_str()).unwrap_or("").to_string();
            }
        }
    }
    let exe_opt = detect_rust_exe(custom_exe);
    let client_found = exe_opt.is_some() || addons_root.is_dir();
    RustStatus {
        addons_root: addons_root.display().to_string(),
        exe_path: exe_opt.map(|p| p.display().to_string()).unwrap_or_default(),
        client_found,
        installed,
        installed_version,
        running: is_process_running("antigravity-rust.exe") || is_process_running("theme-sidecar.exe"),
    }
}

pub fn build_gui_state(
    asar_opt: Option<&Path>,
    addons_root: &Path,
    rust_exe: Option<&Path>,
    lang: &str,
    first_boot: bool,
) -> GuiState {
    GuiState {
        version: env!("CARGO_PKG_VERSION").to_string(),
        lang: lang.to_string(),
        dark: load_installer_prefs().dark,
        first_boot,
        shared_dir: theme_dir().display().to_string(),
        electron: inspect_electron_status(asar_opt),
        rust: inspect_rust_status(addons_root, rust_exe),
    }
}

fn prompt_line(msg: &str) -> String {
    print!("{msg}");
    let _ = io::stdout().flush();
    let mut buf = String::new();
    let _ = io::stdin().read_line(&mut buf);
    buf.trim().to_string()
}

pub fn write_shared_files_with_log(log: &mut dyn FnMut(&str, &str)) -> Result<(), String> {
    let td = theme_dir();
    fs::create_dir_all(&td).map_err(|e| format!("mkdir {}: {e}", td.display()))?;
    fs::write(td.join("custom_theme.js"), CUSTOM_THEME_JS.as_bytes()).map_err(|e| e.to_string())?;
    fs::write(td.join("export_chats.py"), EXPORT_CHATS_PY.as_bytes()).map_err(|e| e.to_string())?;
    fs::write(td.join("patch_antigravity.py"), PATCH_ANTIGRAVITY_PY.as_bytes()).map_err(|e| e.to_string())?;
    fs::write(td.join("apply_patch.cmd"), APPLY_PATCH_CMD.as_bytes()).map_err(|e| e.to_string())?;
    log("ok", &format!("[OK] Shared theme files updated: {}", td.display()));
    Ok(())
}

pub fn install_electron_with_log(
    asar_path: &Path,
    close_running: bool,
    log: &mut dyn FnMut(&str, &str),
) -> Result<(), String> {
    if is_process_running("Antigravity.exe") {
        if close_running {
            log("info", "[INFO] Closing Antigravity.exe...");
            kill_process("Antigravity.exe");
            std::thread::sleep(std::time::Duration::from_millis(800));
        } else {
            return Err("Antigravity.exe must be closed before patching app.asar".to_string());
        }
    }

    let backup_path = asar_path.with_file_name("app.asar.backup");
    if !backup_path.is_file() {
        fs::copy(asar_path, &backup_path)
            .map_err(|e| format!("Failed to create backup {}: {e}", backup_path.display()))?;
        log("ok", &format!("[OK] Created backup: {}", backup_path.display()));
    } else {
        log("info", &format!("[INFO] Backup exists: {}", backup_path.display()));
    }

    let (mut meta, payload) = read_asar(asar_path)?;
    let utils_src = strip_existing_hook(&get_asar_text(&meta, &payload, "dist/utils.js")?);
    if !utils_src.contains(UTILS_ANCHOR) {
        return Err(format!("Anchor not found in dist/utils.js: {UTILS_ANCHOR}"));
    }
    let stamped_utils_hook = UTILS_HOOK.replacen(
        HOOK_START,
        &format!("{HOOK_START}\n        /* AG_THEME_VER:{} */", env!("CARGO_PKG_VERSION")),
        1,
    );
    let utils_patched = utils_src.replacen(UTILS_ANCHOR, &format!("{UTILS_ANCHOR}\n        {stamped_utils_hook}"), 1);

    let preload_src = strip_existing_hook(&get_asar_text(&meta, &payload, "dist/preload.js")?);
    let preload_patched = format!("{}\n{}\n", preload_src.trim_end(), PRELOAD_HOOK);

    let mut replacements = HashMap::new();
    replacements.insert("dist/utils.js".to_string(), utils_patched.into_bytes());
    replacements.insert("dist/preload.js".to_string(), preload_patched.into_bytes());

    write_asar(asar_path, &mut meta, &payload, &replacements)?;
    log("ok", &format!("[OK] Official Antigravity (Electron) patched: {}", asar_path.display()));
    Ok(())
}

pub fn uninstall_electron_with_log(
    asar_path: &Path,
    close_running: bool,
    log: &mut dyn FnMut(&str, &str),
) -> Result<(), String> {
    if is_process_running("Antigravity.exe") {
        if close_running {
            log("info", "[INFO] Closing Antigravity.exe...");
            kill_process("Antigravity.exe");
            std::thread::sleep(std::time::Duration::from_millis(800));
        } else {
            return Err("Antigravity.exe must be closed before modifying app.asar".to_string());
        }
    }

    let backup = asar_path.with_file_name("app.asar.backup");
    if backup.is_file() {
        fs::copy(&backup, asar_path).map_err(|e| format!("Restore failed: {e}"))?;
        let _ = fs::remove_file(&backup);
        log("ok", &format!("[OK] Restored original {} and removed backup.", asar_path.display()));
        return Ok(());
    }

    if !asar_path.is_file() {
        return Err(format!("app.asar not found: {}", asar_path.display()));
    }

    let (mut meta, payload) = read_asar(asar_path)?;
    let utils_raw = get_asar_text(&meta, &payload, "dist/utils.js")?;
    let preload_raw = get_asar_text(&meta, &payload, "dist/preload.js")?;

    if !utils_raw.contains(HOOK_START) && !preload_raw.contains(HOOK_START) {
        log("info", "[INFO] Official Antigravity (Electron) has no custom theme hooks.");
        return Ok(());
    }

    let mut replacements = HashMap::new();
    if utils_raw.contains(HOOK_START) {
        replacements.insert("dist/utils.js".to_string(), strip_existing_hook(&utils_raw).into_bytes());
    }
    if preload_raw.contains(HOOK_START) {
        replacements.insert("dist/preload.js".to_string(), strip_existing_hook(&preload_raw).into_bytes());
    }
    write_asar(asar_path, &mut meta, &payload, &replacements)?;
    log("ok", &format!("[OK] Stripped custom theme hooks cleanly from {}", asar_path.display()));
    Ok(())
}

pub fn install_rust_addon_with_log(
    addons_root: &Path,
    close_running: bool,
    log: &mut dyn FnMut(&str, &str),
) -> Result<(), String> {
    let dir = addons_root.join("custom-theme");
    fs::create_dir_all(&dir).map_err(|e| format!("mkdir {}: {e}", dir.display()))?;

    if close_running && is_process_running("antigravity-rust.exe") {
        log("info", "[INFO] Closing antigravity-rust.exe...");
        kill_process("antigravity-rust.exe");
        std::thread::sleep(std::time::Duration::from_millis(650));
    }

    if is_process_running("theme-sidecar.exe") {
        log("info", "[INFO] Stopping running theme-sidecar.exe before update...");
        kill_process("theme-sidecar.exe");
        std::thread::sleep(std::time::Duration::from_millis(450));
    }

    let addon_json_out = if let Ok(mut v) = serde_json::from_str::<Value>(ADDON_JSON) {
        if let Some(obj) = v.as_object_mut() {
            obj.insert("version".to_string(), json!(env!("CARGO_PKG_VERSION")));
        }
        serde_json::to_string_pretty(&v).unwrap_or_else(|_| ADDON_JSON.to_string())
    } else {
        ADDON_JSON.to_string()
    };
    fs::write(dir.join("addon.json"), addon_json_out.as_bytes()).map_err(|e| e.to_string())?;
    fs::write(dir.join("mount.js"), MOUNT_JS.as_bytes()).map_err(|e| e.to_string())?;
    fs::write(dir.join("preload.js"), PRELOAD_JS.as_bytes()).map_err(|e| e.to_string())?;
    fs::write(dir.join("custom_theme.js"), CUSTOM_THEME_JS.as_bytes()).map_err(|e| e.to_string())?;
    fs::write(dir.join("export_chats.py"), EXPORT_CHATS_PY.as_bytes()).map_err(|e| e.to_string())?;

    let sidecar_dst = dir.join("theme-sidecar.exe");
    if let Err(e) = fs::write(&sidecar_dst, THEME_SIDECAR_EXE) {
        if is_process_running("antigravity-rust.exe") {
            kill_process("theme-sidecar.exe");
            std::thread::sleep(std::time::Duration::from_millis(500));
            fs::write(&sidecar_dst, THEME_SIDECAR_EXE).map_err(|e2| {
                format!("Failed writing {}: {e2} (close antigravity-rust from tray and retry)", sidecar_dst.display())
            })?;
        } else {
            return Err(format!("Failed writing {}: {e}", sidecar_dst.display()));
        }
    }

    log("ok", &format!("[OK] Cheburektt/antigravity-rust addon installed: {}", dir.display()));
    if is_process_running("antigravity-rust.exe") {
        log("warn", "[NOTE] antigravity-rust is running — restart via Tray -> Exit to apply.");
    }
    Ok(())
}

pub fn uninstall_rust_addon_with_log(
    addons_root: &Path,
    close_running: bool,
    log: &mut dyn FnMut(&str, &str),
) -> Result<(), String> {
    let dir = addons_root.join("custom-theme");
    if !dir.exists() {
        log("info", &format!("[INFO] Rust addon folder does not exist: {}", dir.display()));
        return Ok(());
    }

    if close_running && is_process_running("antigravity-rust.exe") {
        log("info", "[INFO] Closing antigravity-rust.exe...");
        kill_process("antigravity-rust.exe");
        std::thread::sleep(std::time::Duration::from_millis(650));
    }

    if is_process_running("theme-sidecar.exe") {
        log("info", "[INFO] Stopping theme-sidecar.exe...");
        kill_process("theme-sidecar.exe");
        std::thread::sleep(std::time::Duration::from_millis(500));
    }

    if let Err(e) = fs::remove_dir_all(&dir) {
        if is_process_running("theme-sidecar.exe") {
            kill_process("theme-sidecar.exe");
            std::thread::sleep(std::time::Duration::from_millis(500));
        }
        if let Err(e2) = fs::remove_dir_all(&dir) {
            return Err(format!("Failed to remove {}: {e2} (first error: {e})", dir.display()));
        }
    }

    log("ok", &format!("[OK] Removed Cheburektt/antigravity-rust addon: {}", dir.display()));
    if is_process_running("antigravity-rust.exe") {
        log("warn", "[NOTE] Restart antigravity-rust completely (Tray -> Exit) to finish unloading.");
    }
    Ok(())
}

pub fn clean_shared_scripts_with_log(log: &mut dyn FnMut(&str, &str)) {
    let td = theme_dir();
    if !td.is_dir() {
        return;
    }
    for name in ["custom_theme.js", "export_chats.py", "patch_antigravity.py", "apply_patch.cmd"] {
        let p = td.join(name);
        if p.is_file() && fs::remove_file(&p).is_ok() {
            log("info", &format!("[OK] Removed shared script: {}", p.display()));
        }
    }
    if let Ok(mut entries) = fs::read_dir(&td) {
        if entries.next().is_none() {
            let _ = fs::remove_dir(&td);
        }
    }
}

#[cfg(windows)]
fn attach_parent_console_if_needed() {
    use windows_sys::Win32::System::Console::{AttachConsole, ATTACH_PARENT_PROCESS};
    unsafe {
        let _ = AttachConsole(ATTACH_PARENT_PROCESS);
    }
}

#[cfg(not(windows))]
fn attach_parent_console_if_needed() {}

#[derive(Clone, Copy, PartialEq, Eq)]
enum Action {
    Both,
    ElectronOnly,
    RustOnly,
    RestoreElectron,
    UninstallAll,
}

fn run_cli() {
    let mut action = Action::Both;
    let mut auto_yes = false;
    let mut explicit_asar: Option<PathBuf> = None;
    let mut explicit_rust_root: Option<PathBuf> = None;
    let mut clean_shared = false;

    let mut args = env::args().skip(1);
    while let Some(arg) = args.next() {
        match arg.as_str() {
            "--all" | "--both" => action = Action::Both,
            "--electron" => action = Action::ElectronOnly,
            "--rust" => action = Action::RustOnly,
            "--restore" => action = Action::RestoreElectron,
            "--uninstall" => action = Action::UninstallAll,
            "--clean-shared" => clean_shared = true,
            "--yes" | "-y" => auto_yes = true,
            "--asar" => {
                if let Some(p) = args.next() {
                    explicit_asar = Some(PathBuf::from(p));
                }
            }
            "--rust-dir" => {
                if let Some(p) = args.next() {
                    explicit_rust_root = Some(resolve_rust_addons_root(&p));
                }
            }
            "--help" | "-h" => {
                println!("Antigravity Custom Theme Installer v{}", env!("CARGO_PKG_VERSION"));
                println!("Original Author: Rodion224 | License: GNU GPL v3.0");
                println!("Repos: https://github.com/Rodion224/Antigravity-Custom-Theme");
                println!("       https://github.com/Cheburektt/antigravity-rust");
                println!("Run without flags for GUI mode, or pass CLI flags:");
                println!("Flags: --all | --electron | --rust | --restore | --uninstall [--clean-shared] | --yes | --asar <path> | --rust-dir <path>");
                return;
            }
            _ => {}
        }
    }

    let found_asar = find_electron_asar(explicit_asar.as_deref());
    let rust_root = explicit_rust_root.unwrap_or_else(default_rust_addons_root);
    let found_rust = detect_rust_exe(None).is_some() || rust_root.is_dir();

    println!("==================================================================");
    println!("  Antigravity Custom Theme & Chat Exporter Installer (v{})", env!("CARGO_PKG_VERSION"));
    println!("  Original Author: Rodion224 | License: GNU GPL v3.0");
    println!("  Official Antigravity (Electron) + Cheburektt/antigravity-rust");
    println!("  Rust client: https://github.com/Cheburektt/antigravity-rust");
    println!("==================================================================");
    println!(
        "Detected / Obnaruzheno:\n  - Official Antigravity (Electron): {}\n  - Cheburektt/antigravity-rust:     {}\n",
        found_asar.as_ref().map(|p| p.display().to_string()).unwrap_or_else(|| "not found / ne nayden".to_string()),
        if found_rust { "detected / nayden" } else { "ready to install (~/.gemini/antigravity/rust-addons)" }
    );

    let confirm_close_electron = || -> bool {
        if !is_process_running("Antigravity.exe") || auto_yes {
            return true;
        }
        let ans = prompt_line("[!] Antigravity.exe is running. Close it automatically before modifying app.asar? [Y/n]: ");
        ans.is_empty() || ans.eq_ignore_ascii_case("y") || ans.eq_ignore_ascii_case("yes")
    };

    let mut cli_log = |lvl: &str, msg: &str| {
        if lvl == "err" {
            eprintln!("{msg}");
        } else {
            println!("{msg}");
        }
    };

    let mut had_err = false;
    match action {
        Action::RestoreElectron => {
            if let Some(asar) = found_asar {
                let close_ok = confirm_close_electron();
                if let Err(e) = uninstall_electron_with_log(&asar, close_ok, &mut cli_log) {
                    eprintln!("[ERROR] {e}");
                    had_err = true;
                }
            } else {
                eprintln!("[ERROR] Official Antigravity app.asar not found.");
                had_err = true;
            }
        }
        Action::UninstallAll => {
            if let Some(asar) = found_asar {
                let close_ok = confirm_close_electron();
                if let Err(e) = uninstall_electron_with_log(&asar, close_ok, &mut cli_log) {
                    eprintln!("[ERROR] Electron uninstall: {e}");
                    had_err = true;
                }
            }
            if let Err(e) = uninstall_rust_addon_with_log(&rust_root, auto_yes, &mut cli_log) {
                eprintln!("[ERROR] Rust uninstall: {e}");
                had_err = true;
            }
            if clean_shared {
                clean_shared_scripts_with_log(&mut cli_log);
            }
        }
        Action::ElectronOnly => {
            if let Err(e) = write_shared_files_with_log(&mut cli_log) {
                eprintln!("[ERROR] {e}");
                had_err = true;
            }
            if let Some(asar) = found_asar {
                let close_ok = confirm_close_electron();
                if let Err(e) = install_electron_with_log(&asar, close_ok, &mut cli_log) {
                    eprintln!("[ERROR] {e}");
                    had_err = true;
                }
            } else {
                eprintln!("[ERROR] Official Antigravity app.asar not found.");
                had_err = true;
            }
        }
        Action::RustOnly => {
            if let Err(e) = write_shared_files_with_log(&mut cli_log) {
                eprintln!("[ERROR] {e}");
                had_err = true;
            }
            if let Err(e) = install_rust_addon_with_log(&rust_root, auto_yes, &mut cli_log) {
                eprintln!("[ERROR] {e}");
                had_err = true;
            }
        }
        Action::Both => {
            if let Err(e) = write_shared_files_with_log(&mut cli_log) {
                eprintln!("[ERROR] {e}");
                had_err = true;
            }
            if let Some(asar) = &found_asar {
                let close_ok = confirm_close_electron();
                if let Err(e) = install_electron_with_log(asar, close_ok, &mut cli_log) {
                    eprintln!("[ERROR] Electron patch error: {e}");
                    had_err = true;
                }
            } else {
                println!("[SKIP] Official Antigravity app.asar not found, skipping Electron patch.");
            }
            if let Err(e) = install_rust_addon_with_log(&rust_root, auto_yes, &mut cli_log) {
                eprintln!("[ERROR] Rust addon error: {e}");
                had_err = true;
            }
        }
    }

    println!();
    if had_err {
        println!("[DONE WITH ERRORS] Check messages above.");
        std::process::exit(1);
    } else {
        println!("[SUCCESS] Everything is installed / Vsyo uspeshno ustanovleno!");
    }
}

fn main() {
    if env::args_os().len() > 1 {
        attach_parent_console_if_needed();
        run_cli();
    } else {
        gui::run_gui();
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
    fn test_semver_compare() {
        assert!(is_newer_version("v2.1.2", "2.1.1"));
        assert!(is_newer_version("2.2.0", "2.1.9"));
        assert!(!is_newer_version("2.1.0", "2.1.0"));
        assert!(!is_newer_version("v2.0.1", "2.1.0"));
    }

    #[test]
    fn test_asar_roundtrip_and_uninstall_strip() {
        let f1 = b"console.log('a');\n/* AG_CUSTOM_THEME_HOOK_START */\nconsole.log('hook');\n/* AG_CUSTOM_THEME_HOOK_END */\n";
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

        let tmp = env::temp_dir().join("ag_installer_gui_test.asar");
        write_asar(&tmp, &mut meta, &payload, &HashMap::new()).expect("write_asar");

        let mut logs = Vec::new();
        let mut logger = |_lvl: &str, msg: &str| logs.push(msg.to_string());
        uninstall_electron_with_log(&tmp, false, &mut logger).expect("strip uninstall");

        let (m2, p2) = read_asar(&tmp).expect("read_asar");
        let utils_after = get_asar_text(&m2, &p2, "dist/utils.js").unwrap();
        assert!(!utils_after.contains(HOOK_START));
        assert!(utils_after.contains("console.log('a');"));
        let _ = fs::remove_file(&tmp);
    }

    #[test]
    fn test_resolve_rust_addons_root_normalizes() {
        let p = resolve_rust_addons_root(r"C:\Users\Test\.gemini\antigravity\rust-addons\custom-theme");
        assert_eq!(p, PathBuf::from(r"C:\Users\Test\.gemini\antigravity\rust-addons"));
        let p2 = resolve_rust_addons_root(r"C:\Users\Test\.gemini\antigravity\rust-addons");
        assert_eq!(p2, PathBuf::from(r"C:\Users\Test\.gemini\antigravity\rust-addons"));
    }
}
