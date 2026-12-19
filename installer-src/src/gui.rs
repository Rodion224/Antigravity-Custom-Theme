// Antigravity Custom Theme Single-File Installer — Native GUI (tao + wry WebView2)
// Copyright (C) 2026 Rodion224
// SPDX-License-Identifier: GPL-3.0-or-later

use crate::{
    build_gui_state, check_github_update, clean_shared_scripts_with_log, detect_rust_exe,
    download_and_self_update, install_electron_with_log,
    install_rust_addon_with_log, load_installer_prefs, resolve_electron_asar_input,
    resolve_rust_addons_root, save_installer_prefs, uninstall_electron_with_log,
    uninstall_rust_addon_with_log, write_shared_files_with_log, GuiState, UpdateInfo,
};
use serde::Deserialize;
use std::env;
use std::path::PathBuf;
use tao::dpi::LogicalSize;
use tao::event::{Event, WindowEvent};
use tao::event_loop::{ControlFlow, EventLoopBuilder, EventLoopProxy};
use tao::window::{Icon, WindowBuilder};
use wry::{WebContext, WebViewBuilder};

const UI_HTML: &str = include_str!("ui.html");
const ICON_64_RGBA: &[u8] = include_bytes!("../assets/icon_64.rgba");

enum GuiEvent {
    Ipc(String),
    Log(String, String),
    WorkDone(GuiState, bool),
    UpdateChecked(UpdateInfo),
    SelfUpdateDone(Result<(), String>),
}

#[derive(Deserialize)]
#[serde(tag = "cmd", rename_all = "camelCase")]
enum IpcCmd {
    Ready,
    OpenUrl {
        url: String,
    },
    SetTheme {
        dark: bool,
    },
    SetLang {
        lang: String,
    },
    CheckUpdates,
    SelfUpdate {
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
        #[serde(rename = "closeRunningElectron", default)]
        close_running_electron: bool,
        #[serde(rename = "closeRunningRust", default)]
        close_running_rust: bool,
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
        #[serde(rename = "closeRunningElectron", default)]
        close_running_electron: bool,
        #[serde(rename = "closeRunningRust", default)]
        close_running_rust: bool,
    },
}

#[cfg(windows)]
fn set_window_dark_titlebar_and_icon(window: &tao::window::Window, dark: bool) {
    use tao::platform::windows::WindowExtWindows;
    use windows_sys::Win32::Graphics::Dwm::{DwmSetWindowAttribute, DWMWA_USE_IMMERSIVE_DARK_MODE};
    use windows_sys::Win32::System::LibraryLoader::GetModuleHandleW;
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        LoadImageW, SendMessageW, SetClassLongPtrW, GCLP_HICON, GCLP_HICONSM, ICON_BIG,
        ICON_SMALL, IMAGE_ICON, LR_DEFAULTSIZE, LR_SHARED, WM_SETICON,
    };
    let hwnd = window.hwnd() as *mut core::ffi::c_void;
    let enabled: i32 = if dark { 1 } else { 0 };
    unsafe {
        let _ = DwmSetWindowAttribute(
            hwnd,
            DWMWA_USE_IMMERSIVE_DARK_MODE as u32,
            &enabled as *const i32 as *const core::ffi::c_void,
            std::mem::size_of::<i32>() as u32,
        );
        let hinst = GetModuleHandleW(core::ptr::null());
        let res_id = 1usize as *const u16;
        let big = LoadImageW(hinst, res_id, IMAGE_ICON, 48, 48, LR_SHARED);
        let small = LoadImageW(hinst, res_id, IMAGE_ICON, 16, 16, LR_SHARED);
        let fallback = if big.is_null() {
            LoadImageW(hinst, res_id, IMAGE_ICON, 0, 0, LR_DEFAULTSIZE | LR_SHARED)
        } else {
            big
        };
        if !fallback.is_null() {
            SetClassLongPtrW(hwnd, GCLP_HICON, fallback as isize);
            SendMessageW(hwnd, WM_SETICON, ICON_BIG as usize, fallback as isize);
        }
        if !small.is_null() {
            SetClassLongPtrW(hwnd, GCLP_HICONSM, small as isize);
            SendMessageW(hwnd, WM_SETICON, ICON_SMALL as usize, small as isize);
        } else if !fallback.is_null() {
            SetClassLongPtrW(hwnd, GCLP_HICONSM, fallback as isize);
            SendMessageW(hwnd, WM_SETICON, ICON_SMALL as usize, fallback as isize);
        }
    }
}

#[cfg(not(windows))]
fn set_window_dark_titlebar_and_icon(_window: &tao::window::Window, _dark: bool) {}

#[cfg(windows)]
fn default_ui_lang() -> &'static str {
    use windows_sys::Win32::Globalization::GetUserDefaultUILanguage;
    let lang_id = unsafe { GetUserDefaultUILanguage() };
    let primary = lang_id & 0x3FF;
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

    let win_icon = Icon::from_rgba(ICON_64_RGBA.to_vec(), 64, 64).ok();

    let mut wb = WindowBuilder::new()
        .with_title("Antigravity Custom Theme")
        .with_inner_size(LogicalSize::new(940.0, 620.0))
        .with_min_inner_size(LogicalSize::new(780.0, 520.0))
        .with_visible(false);
    if let Some(ic) = win_icon {
        #[cfg(windows)]
        {
            use tao::platform::windows::WindowBuilderExtWindows;
            wb = wb.with_taskbar_icon(Some(ic.clone()));
        }
        wb = wb.with_window_icon(Some(ic));
    }
    let window = wb.build(&event_loop).expect("Failed to create GUI window");

    let mut prefs = load_installer_prefs();
    let mut is_dark = prefs.dark;
    let mut lang = prefs
        .lang
        .clone()
        .filter(|l| l == "ru" || l == "en")
        .unwrap_or_else(|| default_ui_lang().to_string());

    set_window_dark_titlebar_and_icon(&window, is_dark);

    let wv_data_dir = env::temp_dir().join("ag-theme-installer-wv2");
    let mut web_context = WebContext::new(Some(wv_data_dir));

    let ipc_proxy = proxy.clone();
    let webview = WebViewBuilder::new_with_web_context(&mut web_context)
        .with_background_color(if is_dark { (10, 10, 12, 255) } else { (244, 245, 248, 255) })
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
    let mut initial_check_started = false;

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
                GuiEvent::UpdateChecked(info) => {
                    if let Ok(json_str) = serde_json::to_string(&info) {
                        let _ = webview.evaluate_script(&format!(
                            "window.__AG_INSTALLER__ && window.__AG_INSTALLER__.onUpdateInfo({json_str});"
                        ));
                    }
                }
                GuiEvent::SelfUpdateDone(res) => match res {
                    Ok(()) => {
                        std::process::exit(0);
                    }
                    Err(e) => {
                        let j_err = serde_json::to_string(&e).unwrap_or_else(|_| "\"Update failed\"".to_string());
                        let _ = webview.evaluate_script(&format!(
                            "window.__AG_INSTALLER__ && window.__AG_INSTALLER__.onSelfUpdateError({j_err});"
                        ));
                    }
                },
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
                            set_window_dark_titlebar_and_icon(&window, is_dark);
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
                            if !initial_check_started {
                                initial_check_started = true;
                                let p = proxy.clone();
                                std::thread::spawn(move || {
                                    let info = check_github_update();
                                    let _ = p.send_event(GuiEvent::UpdateChecked(info));
                                });
                            }
                        }
                        IpcCmd::SetTheme { dark } => {
                            is_dark = dark;
                            prefs.dark = dark;
                            save_installer_prefs(&prefs);
                            set_window_dark_titlebar_and_icon(&window, dark);
                        }
                        IpcCmd::SetLang { lang: next_lang } => {
                            if next_lang == "ru" || next_lang == "en" {
                                lang = next_lang.clone();
                                prefs.lang = Some(next_lang);
                                save_installer_prefs(&prefs);
                            }
                        }
                        IpcCmd::OpenUrl { url } => {
                            if url.starts_with("https://github.com/Rodion224/Antigravity-Custom-Theme")
                                || url.starts_with("https://github.com/Cheburektt/antigravity-rust")
                            {
                                let _ = open::that_detached(url);
                            }
                        }
                        IpcCmd::CheckUpdates => {
                            let p = proxy.clone();
                            std::thread::spawn(move || {
                                let info = check_github_update();
                                let _ = p.send_event(GuiEvent::UpdateChecked(info));
                            });
                        }
                        IpcCmd::SelfUpdate { url } => {
                            let p = proxy.clone();
                            std::thread::spawn(move || {
                                let mut logger = |lvl: &str, msg: &str| push_log(&p, lvl, msg);
                                let res = download_and_self_update(&url, &mut logger);
                                let _ = p.send_event(GuiEvent::SelfUpdateDone(res));
                            });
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
                            close_running_rust,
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
                                    if let Err(e) = install_rust_addon_with_log(
                                        &rust_root,
                                        close_running_rust,
                                        &mut logger,
                                    ) {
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
                            close_running_rust,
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
                                    if let Err(e) = uninstall_rust_addon_with_log(
                                        &rust_root,
                                        close_running_rust,
                                        &mut logger,
                                    ) {
                                        push_log(&p, "err", &format!("[ERROR] Rust uninstall: {e}"));
                                        ok = false;
                                    }
                                }

                                if clean_shared {
                                    clean_shared_scripts_with_log(&mut logger);
                                } else {
                                    push_log(
                                        &p,
                                        "info",
                                        "[INFO] Shared config kept in ~/.gemini/config/theme (model_names.json preserved).",
                                    );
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
