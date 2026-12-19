// Antigravity Custom Theme Sidecar for Cheburektt/antigravity-rust
// Copyright (C) 2026 Rodion224
// SPDX-License-Identifier: GPL-3.0-or-later

use serde_json::{json, Value};
use std::collections::HashMap;
use std::env;
use std::fs;
use std::io::{self, BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

const MAX_BODY_BYTES: usize = 32 * 1024 * 1024;

#[derive(Clone, Default)]
struct ExportJobStatus {
    state: String,
    current: u64,
    total: u64,
    current_title: String,
    output_path: String,
    size_bytes: u64,
    projects_count: u64,
    conversations_total: u64,
    conversations_full: u64,
    total_steps: u64,
    total_artifacts: u64,
    error: String,
}

impl ExportJobStatus {
    fn to_json(&self) -> Value {
        json!({
            "state": self.state,
            "current": self.current,
            "total": self.total,
            "currentTitle": self.current_title,
            "outputPath": self.output_path,
            "sizeBytes": self.size_bytes,
            "projectsCount": self.projects_count,
            "conversationsTotal": self.conversations_total,
            "conversationsWithFullSteps": self.conversations_full,
            "totalSteps": self.total_steps,
            "totalArtifacts": self.total_artifacts,
            "error": self.error,
        })
    }
}

struct AppState {
    token: String,
    theme_dir: PathBuf,
    addon_dir: PathBuf,
    io_lock: Mutex<()>,
    export_jobs: Mutex<HashMap<String, ExportJobStatus>>,
}

fn main() {
    let mut token = String::new();
    let mut addon_dir = env::current_dir().unwrap_or_else(|_| PathBuf::from("."));

    let mut args = env::args().skip(1);
    while let Some(arg) = args.next() {
        match arg.as_str() {
            "--token" => {
                if let Some(v) = args.next() {
                    token = v;
                }
            }
            "--addon-dir" => {
                if let Some(v) = args.next() {
                    addon_dir = PathBuf::from(v);
                }
            }
            "--port" | "--parent-hwnd" => {
                let _ = args.next();
            }
            _ => {}
        }
    }

    spawn_parent_watchdog();

    let home = env::var_os("USERPROFILE")
        .or_else(|| env::var_os("HOME"))
        .map(PathBuf::from)
        .unwrap_or_else(|| addon_dir.clone());
    let theme_dir = home.join(".gemini").join("config").join("theme");
    let _ = fs::create_dir_all(&theme_dir);

    let listener = TcpListener::bind("127.0.0.1:0").expect("bind 127.0.0.1:0");
    let port = listener.local_addr().expect("local_addr").port();

    println!("SIDECAR_PORT={port}");
    let _ = io::stdout().flush();

    let state = Arc::new(AppState {
        token,
        theme_dir,
        addon_dir,
        io_lock: Mutex::new(()),
        export_jobs: Mutex::new(HashMap::new()),
    });

    for stream in listener.incoming() {
        if let Ok(stream) = stream {
            let st = Arc::clone(&state);
            thread::spawn(move || {
                let _ = handle_client(stream, &st);
            });
        }
    }
}

#[cfg(windows)]
fn spawn_parent_watchdog() {
    let Ok(pid_str) = env::var("ANTIGRAVITY_RUST_PID") else {
        return;
    };
    let Ok(pid) = pid_str.trim().parse::<u32>() else {
        return;
    };
    if pid == 0 {
        return;
    }

    thread::spawn(move || {
        #[link(name = "kernel32")]
        extern "system" {
            fn OpenProcess(access: u32, inherit: i32, pid: u32) -> isize;
            fn WaitForSingleObject(handle: isize, ms: u32) -> u32;
            fn CloseHandle(handle: isize) -> i32;
        }
        const SYNCHRONIZE: u32 = 0x0010_0000;
        const INFINITE: u32 = 0xFFFF_FFFF;

        unsafe {
            let h = OpenProcess(SYNCHRONIZE, 0, pid);
            if h != 0 {
                let _ = WaitForSingleObject(h, INFINITE);
                let _ = CloseHandle(h);
                std::process::exit(0);
            }
        }
    });
}

#[cfg(not(windows))]
fn spawn_parent_watchdog() {}

fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0u8;
    for (&x, &y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

fn handle_client(mut stream: TcpStream, state: &Arc<AppState>) -> io::Result<()> {
    let _ = stream.set_read_timeout(Some(Duration::from_secs(30)));
    let _ = stream.set_write_timeout(Some(Duration::from_secs(30)));

    let mut reader = BufReader::new(stream.try_clone()?);
    let mut request_line = String::new();
    if reader.read_line(&mut request_line)? == 0 {
        return Ok(());
    }
    let mut parts = request_line.split_whitespace();
    let method = parts.next().unwrap_or("");
    let raw_target = parts.next().unwrap_or("/");
    let path = raw_target.split('?').next().unwrap_or("/");

    let mut auth_header = String::new();
    let mut content_length: usize = 0;

    loop {
        let mut line = String::new();
        let n = reader.read_line(&mut line)?;
        if n == 0 || line == "\r\n" || line == "\n" {
            break;
        }
        if let Some((k, v)) = line.split_once(':') {
            let key = k.trim();
            let val = v.trim();
            if key.eq_ignore_ascii_case("authorization") {
                auth_header = val.to_string();
            } else if key.eq_ignore_ascii_case("content-length") {
                if let Ok(len) = val.parse::<usize>() {
                    content_length = len;
                }
            }
        }
    }

    if !state.token.is_empty() {
        let expected = format!("Bearer {}", state.token);
        if !constant_time_eq(auth_header.as_bytes(), expected.as_bytes()) {
            return send_response(
                &mut stream,
                401,
                "Unauthorized",
                "application/json",
                br#"{"error":"unauthorized"}"#,
            );
        }
    }

    if content_length > MAX_BODY_BYTES {
        return send_response(
            &mut stream,
            413,
            "Payload Too Large",
            "application/json",
            br#"{"error":"payload too large"}"#,
        );
    }

    let mut body = vec![0u8; content_length];
    if content_length > 0 {
        reader.read_exact(&mut body)?;
    }

    match (method, path) {
        ("GET", "/bootstrap") => {
            let js = build_bootstrap_js(state);
            send_response(
                &mut stream,
                200,
                "OK",
                "application/javascript; charset=utf-8",
                js.as_bytes(),
            )
        }
        ("POST", "/ipc") => {
            let (status, reason, payload) = handle_ipc(&body, state);
            send_response(&mut stream, status, reason, "application/json; charset=utf-8", &payload)
        }
        ("GET", "/events") => {
            let hdr = "HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n: connected\n\n";
            stream.write_all(hdr.as_bytes())?;
            stream.flush()?;
            loop {
                thread::sleep(Duration::from_secs(25));
                if stream.write_all(b": keepalive\n\n").is_err() || stream.flush().is_err() {
                    break;
                }
            }
            Ok(())
        }
        _ => send_response(
            &mut stream,
            404,
            "Not Found",
            "application/json",
            br#"{"error":"not found"}"#,
        ),
    }
}

fn send_response(
    stream: &mut TcpStream,
    status: u16,
    reason: &str,
    content_type: &str,
    body: &[u8],
) -> io::Result<()> {
    let hdr = format!(
        "HTTP/1.1 {status} {reason}\r\nContent-Type: {content_type}\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n",
        body.len()
    );
    stream.write_all(hdr.as_bytes())?;
    stream.write_all(body)?;
    stream.flush()
}

fn read_json_object_str(path: &Path) -> String {
    let Ok(raw) = fs::read_to_string(path) else {
        return "{}".to_string();
    };
    let clean = raw.trim_start_matches('\u{feff}').trim();
    if clean.is_empty() {
        return "{}".to_string();
    }
    match serde_json::from_str::<Value>(clean) {
        Ok(v @ Value::Object(_)) => serde_json::to_string(&v).unwrap_or_else(|_| "{}".to_string()),
        _ => "{}".to_string(),
    }
}

fn read_json_value(path: &Path) -> Value {
    let Ok(raw) = fs::read_to_string(path) else {
        return Value::Object(serde_json::Map::new());
    };
    let clean = raw.trim_start_matches('\u{feff}').trim();
    if clean.is_empty() {
        return Value::Object(serde_json::Map::new());
    }
    match serde_json::from_str::<Value>(clean) {
        Ok(v @ Value::Object(_)) => v,
        _ => Value::Object(serde_json::Map::new()),
    }
}

fn write_json_atomic(path: &Path, val: &Value, pretty: bool) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("mkdir failed: {e}"))?;
    }
    let content = if pretty {
        serde_json::to_string_pretty(val)
    } else {
        serde_json::to_string(val)
    }
    .map_err(|e| format!("serialize failed: {e}"))?;

    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, content.as_bytes()).map_err(|e| format!("write tmp failed: {e}"))?;
    if fs::rename(&tmp, path).is_err() {
        fs::write(path, content.as_bytes()).map_err(|e| format!("fallback write failed: {e}"))?;
        let _ = fs::remove_file(&tmp);
    }
    Ok(())
}

fn build_bootstrap_js(state: &AppState) -> String {
    let _guard = state.io_lock.lock();
    let names_json = read_json_object_str(&state.theme_dir.join("model_names.json"));
    let i18n_json = read_json_object_str(&state.theme_dir.join("auto_i18n_cache.json"));

    let primary_theme = state.theme_dir.join("custom_theme.js");
    let fallback_theme = state.addon_dir.join("custom_theme.js");
    let theme_js = fs::read_to_string(&primary_theme)
        .or_else(|_| fs::read_to_string(&fallback_theme))
        .unwrap_or_default();

    let mut out = String::with_capacity(names_json.len() + i18n_json.len() + theme_js.len() + 128);
    out.push_str("window.__AG_INITIAL_MODEL_NAMES__ = ");
    out.push_str(&names_json);
    out.push_str(";\nwindow.__AG_INITIAL_I18N_CACHE__ = ");
    out.push_str(&i18n_json);
    out.push_str(";\n");
    out.push_str(&theme_js);
    out.push('\n');
    out
}

fn handle_ipc(body: &[u8], state: &Arc<AppState>) -> (u16, &'static str, Vec<u8>) {
    let req: Value = match serde_json::from_slice(body) {
        Ok(v) => v,
        Err(e) => {
            return (
                400,
                "Bad Request",
                format!("{{\"error\":\"invalid json: {e}\"}}").into_bytes(),
            );
        }
    };

    let channel = req.get("channel").and_then(|v| v.as_str()).unwrap_or("");
    let first_arg = req
        .get("args")
        .and_then(|v| v.as_array())
        .and_then(|arr| arr.first())
        .cloned()
        .unwrap_or_else(|| Value::Object(serde_json::Map::new()));

    match channel {
        "ag-theme:load-model-names" => {
            let _guard = state.io_lock.lock();
            let val = read_json_value(&state.theme_dir.join("model_names.json"));
            let bytes = serde_json::to_vec(&val).unwrap_or_else(|_| b"{}".to_vec());
            (200, "OK", bytes)
        }
        "ag-theme:save-model-names" => {
            let _guard = state.io_lock.lock();
            let obj = if first_arg.is_object() {
                first_arg
            } else {
                Value::Object(serde_json::Map::new())
            };
            match write_json_atomic(&state.theme_dir.join("model_names.json"), &obj, true) {
                Ok(()) => (200, "OK", b"true".to_vec()),
                Err(e) => (500, "Internal Server Error", e.into_bytes()),
            }
        }
        "ag-theme:load-i18n-cache" => {
            let _guard = state.io_lock.lock();
            let val = read_json_value(&state.theme_dir.join("auto_i18n_cache.json"));
            let bytes = serde_json::to_vec(&val).unwrap_or_else(|_| b"{}".to_vec());
            (200, "OK", bytes)
        }
        "ag-theme:save-i18n-cache" => {
            let _guard = state.io_lock.lock();
            let obj = if first_arg.is_object() {
                first_arg
            } else {
                Value::Object(serde_json::Map::new())
            };
            match write_json_atomic(&state.theme_dir.join("auto_i18n_cache.json"), &obj, false) {
                Ok(()) => (200, "OK", b"true".to_vec()),
                Err(e) => (500, "Internal Server Error", e.into_bytes()),
            }
        }
        "ag-theme:start-export-job" => {
            let include_thinking = first_arg
                .get("includeThinkingLogs")
                .and_then(|v| v.as_bool())
                .unwrap_or(true);
            let include_artifacts = first_arg
                .get("includeArtifacts")
                .and_then(|v| v.as_bool())
                .unwrap_or(true);
            let ts = SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .map(|d| d.as_millis())
                .unwrap_or(0);
            let job_id = format!("exp_{ts}");
            let init_status = ExportJobStatus {
                state: "picking".to_string(),
                ..Default::default()
            };
            if let Ok(mut jobs) = state.export_jobs.lock() {
                jobs.insert(job_id.clone(), init_status);
            }
            spawn_export_worker(
                Arc::clone(state),
                job_id.clone(),
                include_thinking,
                include_artifacts,
            );
            let bytes = serde_json::to_vec(&json!({ "jobId": job_id })).unwrap_or_else(|_| b"{}".to_vec());
            (200, "OK", bytes)
        }
        "ag-theme:export-job-status" => {
            let job_id = first_arg.get("jobId").and_then(|v| v.as_str()).unwrap_or("");
            let status_json = state
                .export_jobs
                .lock()
                .ok()
                .and_then(|jobs| jobs.get(job_id).map(|j| j.to_json()))
                .unwrap_or_else(|| json!({ "state": "error", "error": "Unknown export job" }));
            let bytes = serde_json::to_vec(&status_json).unwrap_or_else(|_| b"{}".to_vec());
            (200, "OK", bytes)
        }
        "ag-theme:reveal-file" => {
            let path_str = first_arg.get("path").and_then(|v| v.as_str()).unwrap_or("");
            let ok = reveal_in_explorer(path_str);
            (200, "OK", if ok { b"true".to_vec() } else { b"false".to_vec() })
        }
        "ag-theme:get-account-stats" => {
            let bytes = collect_account_stats_bytes(state);
            (200, "OK", bytes)
        }
        _ => (404, "Not Found", b"Unknown channel".to_vec()),
    }
}

#[cfg(windows)]
fn to_wide_null(s: &str) -> Vec<u16> {
    s.encode_utf16().chain(std::iter::once(0)).collect()
}

#[cfg(windows)]
fn default_export_filename() -> String {
    #[repr(C)]
    struct SystemTimeWin {
        w_year: u16,
        w_month: u16,
        w_day_of_week: u16,
        w_day: u16,
        w_hour: u16,
        w_minute: u16,
        w_second: u16,
        w_milliseconds: u16,
    }
    #[link(name = "kernel32")]
    extern "system" {
        fn GetLocalTime(lp_system_time: *mut SystemTimeWin);
    }
    let mut st = SystemTimeWin {
        w_year: 2026,
        w_month: 1,
        w_day_of_week: 0,
        w_day: 1,
        w_hour: 0,
        w_minute: 0,
        w_second: 0,
        w_milliseconds: 0,
    };
    unsafe { GetLocalTime(&mut st) };
    format!(
        "antigravity-export-{:04}-{:02}-{:02}_{:02}-{:02}.zip",
        st.w_year, st.w_month, st.w_day, st.w_hour, st.w_minute
    )
}

#[cfg(windows)]
fn pick_save_zip_path() -> Option<PathBuf> {
    #[repr(C)]
    struct OpenFileNameW {
        l_struct_size: u32,
        hwnd_owner: isize,
        h_instance: isize,
        lpstr_filter: *const u16,
        lpstr_custom_filter: *mut u16,
        n_max_cust_filter: u32,
        n_filter_index: u32,
        lpstr_file: *mut u16,
        n_max_file: u32,
        lpstr_file_title: *mut u16,
        n_max_file_title: u32,
        lpstr_initial_dir: *const u16,
        lpstr_title: *const u16,
        flags: u32,
        n_file_offset: u16,
        n_file_extension: u16,
        lpstr_def_ext: *const u16,
        l_cust_data: isize,
        lpfn_hook: isize,
        lp_template_name: *const u16,
        pv_reserved: *const core::ffi::c_void,
        dw_reserved: u32,
        flags_ex: u32,
    }
    #[link(name = "comdlg32")]
    extern "system" {
        fn GetSaveFileNameW(lpofn: *mut OpenFileNameW) -> i32;
    }

    const OFN_OVERWRITEPROMPT: u32 = 0x0000_0002;
    const OFN_NOCHANGEDIR: u32 = 0x0000_0008;
    const OFN_PATHMUSTEXIST: u32 = 0x0000_0800;
    const OFN_EXPLORER: u32 = 0x0008_0000;

    let filter: Vec<u16> = "ZIP Archive (*.zip)\0*.zip\0All Files (*.*)\0*.*\0\0"
        .encode_utf16()
        .collect();
    let title = to_wide_null("Export Antigravity Chats & Projects");
    let def_ext = to_wide_null("zip");
    let init_dir_path = env::var_os("USERPROFILE")
        .map(|h| PathBuf::from(h).join("Downloads"))
        .filter(|p| p.is_dir())
        .unwrap_or_else(|| env::temp_dir());
    let init_dir = to_wide_null(&init_dir_path.display().to_string());

    let mut file_buf = vec![0u16; 1024];
    let def_name: Vec<u16> = default_export_filename().encode_utf16().collect();
    let copy_len = def_name.len().min(file_buf.len() - 1);
    file_buf[..copy_len].copy_from_slice(&def_name[..copy_len]);

    let mut ofn = OpenFileNameW {
        l_struct_size: std::mem::size_of::<OpenFileNameW>() as u32,
        hwnd_owner: 0,
        h_instance: 0,
        lpstr_filter: filter.as_ptr(),
        lpstr_custom_filter: std::ptr::null_mut(),
        n_max_cust_filter: 0,
        n_filter_index: 1,
        lpstr_file: file_buf.as_mut_ptr(),
        n_max_file: file_buf.len() as u32,
        lpstr_file_title: std::ptr::null_mut(),
        n_max_file_title: 0,
        lpstr_initial_dir: init_dir.as_ptr(),
        lpstr_title: title.as_ptr(),
        flags: OFN_OVERWRITEPROMPT | OFN_PATHMUSTEXIST | OFN_NOCHANGEDIR | OFN_EXPLORER,
        n_file_offset: 0,
        n_file_extension: 0,
        lpstr_def_ext: def_ext.as_ptr(),
        l_cust_data: 0,
        lpfn_hook: 0,
        lp_template_name: std::ptr::null(),
        pv_reserved: std::ptr::null(),
        dw_reserved: 0,
        flags_ex: 0,
    };

    let ok = unsafe { GetSaveFileNameW(&mut ofn) };
    if ok == 0 {
        return None;
    }
    let nul_pos = file_buf.iter().position(|&c| c == 0).unwrap_or(file_buf.len());
    let chosen = String::from_utf16_lossy(&file_buf[..nul_pos]);
    if chosen.trim().is_empty() {
        None
    } else {
        Some(PathBuf::from(chosen))
    }
}

#[cfg(not(windows))]
fn pick_save_zip_path() -> Option<PathBuf> {
    None
}

fn update_job(state: &AppState, job_id: &str, f: impl FnOnce(&mut ExportJobStatus)) {
    if let Ok(mut jobs) = state.export_jobs.lock() {
        if let Some(j) = jobs.get_mut(job_id) {
            f(j);
        }
    }
}

fn spawn_export_worker(
    state: Arc<AppState>,
    job_id: String,
    include_thinking: bool,
    include_artifacts: bool,
) {
    thread::spawn(move || {
        let Some(out_path) = pick_save_zip_path() else {
            update_job(&state, &job_id, |j| {
                j.state = "cancelled".to_string();
            });
            return;
        };

        let out_str = out_path.display().to_string();
        update_job(&state, &job_id, |j| {
            j.state = "exporting".to_string();
            j.output_path = out_str.clone();
        });

        let script_path = state.addon_dir.join("export_chats.py");
        if !script_path.is_file() {
            update_job(&state, &job_id, |j| {
                j.state = "error".to_string();
                j.error = format!("Missing exporter script: {}", script_path.display());
            });
            return;
        }

        let mut args: Vec<String> = vec![
            script_path.display().to_string(),
            out_str.clone(),
        ];
        if !include_thinking {
            args.push("--no-thinking-logs".to_string());
        }
        if !include_artifacts {
            args.push("--no-artifacts".to_string());
        }

        let mut child_res = None;
        for py_bin in ["python", "python3", "py"] {
            let mut cmd = Command::new(py_bin);
            if py_bin == "py" {
                cmd.arg("-3");
            }
            cmd.args(&args)
                .env("PYTHONUTF8", "1")
                .stdin(Stdio::null())
                .stdout(Stdio::piped())
                .stderr(Stdio::piped());
            #[cfg(windows)]
            {
                use std::os::windows::process::CommandExt;
                const CREATE_NO_WINDOW: u32 = 0x0800_0000;
                cmd.creation_flags(CREATE_NO_WINDOW);
            }
            if let Ok(c) = cmd.spawn() {
                child_res = Some(c);
                break;
            }
        }

        let mut child = match child_res {
            Some(c) => c,
            None => {
                update_job(&state, &job_id, |j| {
                    j.state = "error".to_string();
                    j.error = "Python 3 not found in PATH".to_string();
                });
                return;
            }
        };

        let mut saw_done = false;
        if let Some(stdout) = child.stdout.take() {
            let reader = BufReader::new(stdout);
            for line in reader.lines().flatten() {
                if let Ok(v) = serde_json::from_str::<Value>(&line) {
                    let tp = v.get("type").and_then(|x| x.as_str()).unwrap_or("");
                    if tp == "progress" {
                        let cur = v.get("current").and_then(|x| x.as_u64()).unwrap_or(0);
                        let tot = v.get("total").and_then(|x| x.as_u64()).unwrap_or(0);
                        let ttl = v.get("title").and_then(|x| x.as_str()).unwrap_or("").to_string();
                        update_job(&state, &job_id, |j| {
                            j.current = cur;
                            j.total = tot;
                            j.current_title = ttl;
                        });
                    } else if tp == "done" {
                        saw_done = true;
                        let sz = v.get("sizeBytes").and_then(|x| x.as_u64()).unwrap_or(0);
                        let pc = v.get("projectsCount").and_then(|x| x.as_u64()).unwrap_or(0);
                        let stats = v.get("stats");
                        let ct = stats.and_then(|s| s.get("conversationsTotal")).and_then(|x| x.as_u64()).unwrap_or(0);
                        let cf = stats.and_then(|s| s.get("conversationsWithFullSteps")).and_then(|x| x.as_u64()).unwrap_or(0);
                        let ts = stats.and_then(|s| s.get("totalSteps")).and_then(|x| x.as_u64()).unwrap_or(0);
                        let ta = stats.and_then(|s| s.get("totalArtifacts")).and_then(|x| x.as_u64()).unwrap_or(0);
                        update_job(&state, &job_id, |j| {
                            j.state = "done".to_string();
                            j.size_bytes = sz;
                            j.projects_count = pc;
                            j.conversations_total = ct;
                            j.conversations_full = cf;
                            j.total_steps = ts;
                            j.total_artifacts = ta;
                        });
                    } else if tp == "error" {
                        saw_done = true;
                        let err_msg = v.get("error").and_then(|x| x.as_str()).unwrap_or("Export failed").to_string();
                        update_job(&state, &job_id, |j| {
                            j.state = "error".to_string();
                            j.error = err_msg;
                        });
                    }
                }
            }
        }

        let status = child.wait();
        if !saw_done {
            let err_txt = child
                .stderr
                .take()
                .and_then(|mut se| {
                    let mut s = String::new();
                    se.read_to_string(&mut s).ok()?;
                    Some(s)
                })
                .unwrap_or_default();
            update_job(&state, &job_id, |j| {
                j.state = "error".to_string();
                j.error = if !err_txt.trim().is_empty() {
                    err_txt.trim().to_string()
                } else {
                    format!("Exporter exited unexpectedly: {status:?}")
                };
            });
        }
    });
}

fn collect_account_stats_bytes(state: &AppState) -> Vec<u8> {
    let script_path = {
        let p1 = state.addon_dir.join("export_chats.py");
        if p1.is_file() {
            p1
        } else {
            state.theme_dir.join("export_chats.py")
        }
    };
    if !script_path.is_file() {
        return serde_json::to_vec(&json!({
            "ok": false,
            "error": format!("Missing exporter script: {}", script_path.display())
        }))
        .unwrap_or_else(|_| b"{}".to_vec());
    }
    let script_arg = script_path.display().to_string();
    for py_bin in ["python", "python3", "py"] {
        let mut cmd = Command::new(py_bin);
        if py_bin == "py" {
            cmd.arg("-3");
        }
        cmd.arg(&script_arg)
            .arg("--stats-json")
            .env("PYTHONUTF8", "1")
            .stdin(Stdio::null())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped());
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            const CREATE_NO_WINDOW: u32 = 0x0800_0000;
            cmd.creation_flags(CREATE_NO_WINDOW);
        }
        if let Ok(output) = cmd.output() {
            let out_s = String::from_utf8_lossy(&output.stdout).trim().to_string();
            if !out_s.is_empty() && out_s.starts_with('{') {
                return out_s.into_bytes();
            }
            let err_s = String::from_utf8_lossy(&output.stderr).trim().to_string();
            return serde_json::to_vec(&json!({
                "ok": false,
                "error": if err_s.is_empty() { format!("Exit code: {:?}", output.status.code()) } else { err_s }
            }))
            .unwrap_or_else(|_| b"{}".to_vec());
        }
    }
    serde_json::to_vec(&json!({
        "ok": false,
        "error": "Python 3 not found in PATH"
    }))
    .unwrap_or_else(|_| b"{}".to_vec())
}

fn reveal_in_explorer(path_str: &str) -> bool {
    if path_str.trim().is_empty() {
        return false;
    }
    let p = PathBuf::from(path_str);
    if !p.exists() {
        if let Some(parent) = p.parent() {
            if parent.exists() {
                return Command::new("explorer.exe").arg(parent).spawn().is_ok();
            }
        }
        return false;
    }
    #[cfg(windows)]
    {
        return Command::new("explorer.exe")
            .arg(format!("/select,{}", p.display()))
            .spawn()
            .is_ok();
    }
    #[cfg(not(windows))]
    {
        false
    }
}
