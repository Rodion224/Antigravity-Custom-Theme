// Antigravity Custom Theme Single-File Installer — Native GUI (tao + wry WebView2)
// Copyright (C) 2026 Rodion224
// SPDX-License-Identifier: GPL-3.0-or-later

use crate::{
    build_gui_state, clean_shared_scripts_with_log, detect_rust_exe, inspect_electron_status,
    install_electron_with_log, install_rust_addon_with_log, resolve_electron_asar_input,
    resolve_rust_addons_root, uninstall_electron_with_log, uninstall_rust_addon_with_log,
    write_shared_files_with_log, GuiState,
};
use serde::Deserialize;
use std::env;
use std::path::PathBuf;
use tao::dpi::LogicalSize;
use tao::event::{Event, WindowEvent};
use tao::event_loop::{ControlFlow, EventLoopBuilder, EventLoopProxy};
use tao::window::WindowBuilder;
use wry::{WebContext, WebViewBuilder};

const UI_HTML: &str = include_str!("ui.html");

enum GuiEvent {
    Ipc(String),
    Log(String, String),
    WorkDone(GuiState, bool),
}

#[derive(Deserialize)]
#[serde(tag = "cmd", rename_all = "camelCase")]
enum IpcCmd {
    Ready,
    OpenUrl {
        url: String,
    },
    BrowseElectron {
        current: String,
    },
    BrowseRustDir {
        current: String,
    },
    BrowseRustExe {
        current: String,
    },
    SetPaths {
        #[serde(rename = "asarPath")]
        asar_path: String,
        #[serde(rename = "rustAddonsRoot")]
        rust_addons_root: String,
    },
    Rescan {
        #[serde(rename = "asarPath")]
        asar_path: String,
        #[serde(rename = "rustAddonsRoot")]
        rust_addons_root: String,
    },
    Install {
        electron: bool,
        rust: bool,
        #[serde(rename = "asarPath")]
        asar_path: String,
        #[serde(rename = "rustAddonsRoot")]
        rust_addons_root: String,
        #[serde(rename = "closeRunningElectron")]
        close_running_electron: bool,
    },
    Uninstall {
        electron: bool,
        rust: bool,
        #[serde(rename = "asarPath")]
        asar_path: String,
        #[serde(rename = "rustAddonsRoot")]
        rust_addons_root: String,
        #[serde(rename = "cleanShared")]
        clean_shared: bool,
        #[serde(rename = "closeRunningElectron")]
        close_running_electron: bool,
    },
}

#[cfg(windows)]
fn enable_dark_titlebar(window: &tao::window::Window) {
    use tao::platform::windows::WindowExtWindows;
    use windows_sys::Win32::Graphics::Dwm::{DwmSetWindowAttribute, DWMWA_USE_IMMERSIVE_DARK_MODE};
    let hwnd = window.hwnd() as *mut core::ffi::c_void;
    let enabled: i32 = 1;
    unsafe {
        let _ = DwmSetWindowAttribute(
            hwnd,
            DWMWA_USE_IMMERSIVE_DARK_MODE as u32,
            &enabled as *const i32 as *const core::ffi::c_void,
            std::mem::size_of::<i32>() as u32,
        );
    }
}

#[cfg(not(windows))]
fn enable_dark_titlebar(_window: &tao::window::Window) {}

#[cfg(windows)]
fn default_ui_lang() -> &'static str {
    use windows_sys::Win32::Globalization::GetUserDefaultUILanguage;
    let lang_id = unsafe { GetUserDefaultUILanguage() };
    let primary = lang_id & 0x3FF;
    // Russian (0x19), Ukrainian (0x22), Belarusian (0x23), Kazakh (0x3F) -> Russian UI by default
    if matches!(primary, 0x19 | 0x22 | 0x23 | 0x3F) {
        "ru"
    } else {
        "en"
    }
}

#[cfg(not(windows))]
fn default_ui_lang() -> &'static str {
    "en"
}

fn push_log(proxy: &EventLoopProxy<GuiEvent>, level: &str, msg: &str) {
    let _ = proxy.send_event(GuiEvent::Log(msg.to_string(), level.to_string()));
}

pub fn run_gui() {
    let event_loop = EventLoopBuilder::<GuiEvent>::with_user_event().build();
    let proxy = event_loop.create_proxy();

    let window = WindowBuilder::new()
        .with_title("Antigravity Custom Theme Installer")
        .with_inner_size(LogicalSize::new(730.0, 770.0))
        .with_min_inner_size(LogicalSize::new(620.0, 640.0))
        .with_visible(false)
        .build(&event_loop)
        .expect("Failed to create GUI window");

    enable_dark_titlebar(&window);

    let wv_data_dir = env::temp_dir().join("ag-theme-installer-wv2");
    let mut web_context = WebContext::new(Some(wv_data_dir));

    let ipc_proxy = proxy.clone();
    let webview = WebViewBuilder::new_with_web_context(&mut web_context)
        .with_background_color((11, 12, 16, 255))
        .with_html(UI_HTML)
        .with_ipc_handler(move |req| {
            let _ = ipc_proxy.send_event(GuiEvent::Ipc(req.body().to_string()));
        })
        .with_navigation_handler(|url| {
            url.starts_with("about:") || url.starts_with("data:") || url.starts_with("http://wry.") || url.starts_with("https://wry.")
        })
        .build(&window)
        .expect("Failed to initialize WebView2");

    let mut cur_asar: Option<PathBuf> = crate::find_electron_asar(None);
    let mut cur_rust_root: PathBuf = crate::default_rust_addons_root();
    let mut cur_rust_exe: Option<PathBuf> = detect_rust_exe(None);
    let lang = default_ui_lang().to_string();

    event_loop.run(move |event, _, control_flow| {
        *control_flow = ControlFlow::Wait;
        match event {
            Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } => {
                *control_flow = ControlFlow::Exit;
            }
            Event::UserEvent(gui_ev) => match gui_ev {
                GuiEvent::Log(msg, level) => {
                    let j_msg = serde_json::to_string(&msg).unwrap_or_else(|_| "\"\"".to_string());
                    let j_lvl = serde_json::to_string(&level).unwrap_or_else(|_| "\"info\"".to_string());
                    let _ = webview.evaluate_script(&format!(
                        "window.__AG_INSTALLER__ && window.__AG_INSTALLER__.log({j_msg}, {j_lvl});"
                    ));
                }
                GuiEvent::WorkDone(st, ok) => {
                    cur_asar = if st.electron.asar_path.is_empty() {
                        None
                    } else {
                        Some(PathBuf::from(&st.electron.asar_path))
                    };
                    if !st.rust.addons_root.is_empty() {
                        cur_rust_root = PathBuf::from(&st.rust.addons_root);
                    }
                    cur_rust_exe = if st.rust.exe_path.is_empty() {
                        None
                    } else {
                        Some(PathBuf::from(&st.rust.exe_path))
                    };
                    if let Ok(json_str) = serde_json::to_string(&st) {
                        let _ = webview.evaluate_script(&format!(
                            "window.__AG_INSTALLER__ && window.__AG_INSTALLER__.done({json_str}, {});",
                            if ok { "true" } else { "false" }
                        ));
                    }
                }
                GuiEvent::Ipc(raw) => {
                    let Ok(cmd) = serde_json::from_str::<IpcCmd>(&raw) else {
                        return;
                    };
                    match cmd {
                        IpcCmd::Ready => {
                            window.set_visible(true);
                            let st = build_gui_state(
                                cur_asar.as_deref(),
                                &cur_rust_root,
                                cur_rust_exe.as_deref(),
                                &lang,
                                true,
                            );
                            if let Ok(json_str) = serde_json::to_string(&st) {
                                let _ = webview.evaluate_script(&format!(
                                    "window.__AG_INSTALLER__ && window.__AG_INSTALLER__.init({json_str});"
                                ));
                            }
                        }
                        IpcCmd::OpenUrl { url } => {
                            if url == "https://github.com/Rodion224/Antigravity-Custom-Theme"
                                || url == "https://github.com/Cheburektt/antigravity-rust"
                            {
                                let _ = open::that_detached(url);
                            }
                        }
                        IpcCmd::BrowseElectron { current } => {
                            let mut dlg = rfd::FileDialog::new()
                                .set_parent(&window)
                                .set_title("Select app.asar or Antigravity.exe")
                                .add_filter("Antigravity (app.asar, Antigravity.exe)", &["asar", "exe"]);
                            if let Some(p) = resolve_electron_asar_input(&current).or_else(|| cur_asar.clone()) {
                                if let Some(dir) = p.parent() {
                                    if dir.is_dir() {
                                        dlg = dlg.set_directory(dir);
                                    }
                                }
                            }
                            if let Some(picked) = dlg.pick_file() {
                                let raw_s = picked.to_string_lossy().to_string();
                                cur_asar = resolve_electron_asar_input(&raw_s).or(Some(picked));
                                let st = build_gui_state(
                                    cur_asar.as_deref(),
                                    &cur_rust_root,
                                    cur_rust_exe.as_deref(),
                                    &lang,
                                    false,
                                );
                                if let Ok(json_str) = serde_json::to_string(&st) {
                                    let _ = webview.evaluate_script(&format!(
                                        "window.__AG_INSTALLER__ && window.__AG_INSTALLER__.updateState({json_str});"
                                    ));
                                }
                            }
                        }
                        IpcCmd::BrowseRustDir { current } => {
                            let mut dlg = rfd::FileDialog::new()
                                .set_parent(&window)
                                .set_title("Select rust-addons folder");
                            let base = resolve_rust_addons_root(&current);
                            if base.is_dir() {
                                dlg = dlg.set_directory(&base);
                            }
                            if let Some(picked) = dlg.pick_folder() {
                                cur_rust_root = resolve_rust_addons_root(&picked.to_string_lossy());
                                let st = build_gui_state(
                                    cur_asar.as_deref(),
                                    &cur_rust_root,
                                    cur_rust_exe.as_deref(),
                                    &lang,
                                    false,
                                );
                                if let Ok(json_str) = serde_json::to_string(&st) {
                                    let _ = webview.evaluate_script(&format!(
                                        "window.__AG_INSTALLER__ && window.__AG_INSTALLER__.updateState({json_str});"
                                    ));
                                }
                            }
                        }
                        IpcCmd::BrowseRustExe { current } => {
                            let mut dlg = rfd::FileDialog::new()
                                .set_parent(&window)
                                .set_title("Select antigravity-rust.exe")
                                .add_filter("Executable (*.exe)", &["exe"]);
                            let cur_p = PathBuf::from(&current);
                            if let Some(dir) = cur_p.parent() {
                                if dir.is_dir() {
                                    dlg = dlg.set_directory(dir);
                                }
                            }
                            if let Some(picked) = dlg.pick_file() {
                                cur_rust_exe = detect_rust_exe(Some(&picked)).or(Some(picked));
                                let st = build_gui_state(
                                    cur_asar.as_deref(),
                                    &cur_rust_root,
                                    cur_rust_exe.as_deref(),
                                    &lang,
                                    false,
                                );
                                if let Ok(json_str) = serde_json::to_string(&st) {
                                    let _ = webview.evaluate_script(&format!(
                                        "window.__AG_INSTALLER__ && window.__AG_INSTALLER__.updateState({json_str});"
                                    ));
                                }
                            }
                        }
                        IpcCmd::SetPaths {
                            asar_path,
                            rust_addons_root,
                        }
                        | IpcCmd::Rescan {
                            asar_path,
                            rust_addons_root,
                        } => {
                            cur_asar = if asar_path.trim().is_empty() {
                                crate::find_electron_asar(None)
                            } else {
                                resolve_electron_asar_input(&asar_path).or_else(|| Some(PathBuf::from(asar_path.trim())))
                            };
                            cur_rust_root = if rust_addons_root.trim().is_empty() {
                                crate::default_rust_addons_root()
                            } else {
                                resolve_rust_addons_root(&rust_addons_root)
                            };
                            cur_rust_exe = detect_rust_exe(cur_rust_exe.as_deref());
                            let st = build_gui_state(
                                cur_asar.as_deref(),
                                &cur_rust_root,
                                cur_rust_exe.as_deref(),
                                &lang,
                                false,
                            );
                            if let Ok(json_str) = serde_json::to_string(&st) {
                                let _ = webview.evaluate_script(&format!(
                                    "window.__AG_INSTALLER__ && window.__AG_INSTALLER__.updateState({json_str});"
                                ));
                            }
                        }
                        IpcCmd::Install {
                            electron,
                            rust,
                            asar_path,
                            rust_addons_root,
                            close_running_electron,
                        } => {
                            let asar_opt = if asar_path.trim().is_empty() {
                                cur_asar.clone()
                            } else {
                                resolve_electron_asar_input(&asar_path).or_else(|| Some(PathBuf::from(asar_path.trim())))
                            };
                            let rust_root = if rust_addons_root.trim().is_empty() {
                                cur_rust_root.clone()
                            } else {
                                resolve_rust_addons_root(&rust_addons_root)
                            };
                            let rust_exe = cur_rust_exe.clone();
                            let ui_lang = lang.clone();
                            let p = proxy.clone();

                            std::thread::spawn(move || {
                                let mut ok = true;
                                let mut logger = |lvl: &str, msg: &str| push_log(&p, lvl, msg);

                                if let Err(e) = write_shared_files_with_log(&mut logger) {
                                    push_log(&p, "err", &format!("[ERROR] {e}"));
                                    ok = false;
                                }

                                if electron {
                                    match asar_opt.as_deref() {
                                        Some(asar) if asar.is_file() => {
                                            if let Err(e) = install_electron_with_log(
                                                asar,
                                                close_running_electron,
                                                &mut logger,
                                            ) {
                                                push_log(&p, "err", &format!("[ERROR] Electron: {e}"));
                                                ok = false;
                                            }
                                        }
                                        _ => {
                                            push_log(
                                                &p,
                                                "err",
                                                "[ERROR] Electron app.asar path not found / invalid.",
                                            );
                                            ok = false;
                                        }
                                    }
                                }

                                if rust {
                                    if let Err(e) = install_rust_addon_with_log(&rust_root, &mut logger) {
                                        push_log(&p, "err", &format!("[ERROR] Rust addon: {e}"));
                                        ok = false;
                                    }
                                }

                                if ok {
                                    push_log(&p, "ok", "[SUCCESS] Done!");
                                }
                                let next_st = build_gui_state(
                                    asar_opt.as_deref(),
                                    &rust_root,
                                    rust_exe.as_deref(),
                                    &ui_lang,
                                    false,
                                );
                                let _ = p.send_event(GuiEvent::WorkDone(next_st, ok));
                            });
                        }
                        IpcCmd::Uninstall {
                            electron,
                            rust,
                            asar_path,
                            rust_addons_root,
                            clean_shared,
                            close_running_electron,
                        } => {
                            let asar_opt = if asar_path.trim().is_empty() {
                                cur_asar.clone()
                            } else {
                                resolve_electron_asar_input(&asar_path).or_else(|| Some(PathBuf::from(asar_path.trim())))
                            };
                            let rust_root = if rust_addons_root.trim().is_empty() {
                                cur_rust_root.clone()
                            } else {
                                resolve_rust_addons_root(&rust_addons_root)
                            };
                            let rust_exe = cur_rust_exe.clone();
                            let ui_lang = lang.clone();
                            let p = proxy.clone();

                            std::thread::spawn(move || {
                                let mut ok = true;
                                let mut logger = |lvl: &str, msg: &str| push_log(&p, lvl, msg);

                                if electron {
                                    match asar_opt.as_deref() {
                                        Some(asar) if asar.is_file() => {
                                            if let Err(e) = uninstall_electron_with_log(
                                                asar,
                                                close_running_electron,
                                                &mut logger,
                                            ) {
                                                push_log(&p, "err", &format!("[ERROR] Electron uninstall: {e}"));
                                                ok = false;
                                            }
                                        }
                                        _ => {
                                            push_log(&p, "warn", "[SKIP] Electron app.asar not specified.");
                                        }
                                    }
                                }

                                if rust {
                                    if let Err(e) = uninstall_rust_addon_with_log(&rust_root, &mut logger) {
                                        push_log(&p, "err", &format!("[ERROR] Rust uninstall: {e}"));
                                        ok = false;
                                    }
                                }

                                let el_still = asar_opt
                                    .as_deref()
                                    .map(|a| inspect_electron_status(Some(a)).patched)
                                    .unwrap_or(false);
                                let rust_still = rust_root.join("custom-theme").join("addon.json").is_file();

                                if clean_shared || (!el_still && !rust_still) {
                                    if clean_shared {
                                        clean_shared_scripts_with_log(&mut logger);
                                    } else {
                                        push_log(
                                            &p,
                                            "info",
                                            "[INFO] Shared config kept in ~/.gemini/config/theme (model_names.json preserved).",
                                        );
                                    }
                                }

                                if ok {
                                    push_log(&p, "ok", "[SUCCESS] Uninstalled cleanly.");
                                }
                                let next_st = build_gui_state(
                                    asar_opt.as_deref(),
                                    &rust_root,
                                    rust_exe.as_deref(),
                                    &ui_lang,
                                    false,
                                );
                                let _ = p.send_event(GuiEvent::WorkDone(next_st, ok));
                            });
                        }
                    }
                }
            },
            _ => {}
        }
    });
}
