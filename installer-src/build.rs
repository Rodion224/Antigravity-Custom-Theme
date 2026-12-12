use std::env;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

fn extract_hook(src: &str, name: &str, hook_start: &str, hook_end: &str) -> String {
    let marker = format!("{name} = r\"\"\"");
    let start_pos = src
        .find(&marker)
        .unwrap_or_else(|| panic!("Could not find {marker} in patch_antigravity.py"));
    let body_start = start_pos + marker.len();
    let end_rel = src[body_start..]
        .find("\"\"\"")
        .unwrap_or_else(|| panic!("Could not find closing triple quotes for {name}"));
    let raw = &src[body_start..body_start + end_rel];
    raw.replace("__HOOK_START__", hook_start)
        .replace("__HOOK_END__", hook_end)
}

fn find_rc_exe() -> Option<PathBuf> {
    if let Ok(path_var) = env::var("PATH") {
        for dir in env::split_paths(&path_var) {
            let cand = dir.join("rc.exe");
            if cand.is_file() {
                return Some(cand);
            }
        }
    }
    let kits_bin = Path::new(r"C:\Program Files (x86)\Windows Kits\10\bin");
    if kits_bin.is_dir() {
        if let Ok(entries) = fs::read_dir(kits_bin) {
            let mut dirs: Vec<PathBuf> = entries.flatten().map(|e| e.path()).collect();
            dirs.sort();
            dirs.reverse();
            for d in dirs {
                let cand = d.join("x64").join("rc.exe");
                if cand.is_file() {
                    return Some(cand);
                }
            }
        }
    }
    None
}

fn main() {
    let manifest_dir = PathBuf::from(env::var("CARGO_MANIFEST_DIR").unwrap());
    let repo_root = manifest_dir.parent().unwrap();
    let out_dir = PathBuf::from(env::var("OUT_DIR").unwrap());

    let patch_py = repo_root.join("antigravity-electron").join("patch_antigravity.py");
    println!("cargo:rerun-if-changed={}", patch_py.display());
    let src = fs::read_to_string(&patch_py).expect("read patch_antigravity.py");

    let hook_start = "/* AG_CUSTOM_THEME_HOOK_START */";
    let hook_end = "/* AG_CUSTOM_THEME_HOOK_END */";

    let utils_hook = extract_hook(&src, "UTILS_HOOK", hook_start, hook_end);
    let preload_hook = extract_hook(&src, "PRELOAD_HOOK", hook_start, hook_end);

    fs::write(out_dir.join("utils_hook.js"), utils_hook).expect("write utils_hook.js");
    fs::write(out_dir.join("preload_hook.js"), preload_hook).expect("write preload_hook.js");

    let sidecar_candidates = [
        env::var_os("AG_SIDECAR_EXE").map(PathBuf::from),
        Some(repo_root.join("antigravity-rust").join("custom-theme").join("theme-sidecar.exe")),
        Some(repo_root.join("antigravity-rust").join("sidecar-src").join("target").join("release").join("theme-sidecar.exe")),
    ];

    let mut chosen_sidecar: Option<PathBuf> = None;
    for cand in sidecar_candidates.into_iter().flatten() {
        println!("cargo:rerun-if-changed={}", cand.display());
        if cand.is_file() {
            chosen_sidecar = Some(cand);
            break;
        }
    }

    let sidecar_path = chosen_sidecar.unwrap_or_else(|| {
        panic!(
            "theme-sidecar.exe not found. Run antigravity-rust\\build_sidecar.cmd (or build_release.cmd) first."
        )
    });
    fs::copy(&sidecar_path, out_dir.join("theme-sidecar.exe")).expect("copy theme-sidecar.exe to OUT_DIR");

    // Embed Windows application icon (.ico -> .res via rc.exe)
    let ico_path = manifest_dir.join("assets").join("app.ico");
    println!("cargo:rerun-if-changed={}", ico_path.display());
    println!(
        "cargo:rerun-if-changed={}",
        manifest_dir.join("assets").join("icon_64.rgba").display()
    );
    println!("cargo:rerun-if-changed={}", manifest_dir.join("src").join("ui.html").display());

    if ico_path.is_file() {
        if let Some(rc_exe) = find_rc_exe() {
            let rc_file = out_dir.join("app.rc");
            let res_file = out_dir.join("app.res");
            let escaped = ico_path.to_string_lossy().replace('\\', "\\\\");
            fs::write(&rc_file, format!("1 ICON \"{escaped}\"\n")).expect("write app.rc");
            let status = Command::new(rc_exe)
                .args(["/nologo", "/fo"])
                .arg(&res_file)
                .arg(&rc_file)
                .status()
                .expect("run rc.exe");
            if status.success() && res_file.is_file() {
                println!("cargo:rustc-link-arg-bins={}", res_file.display());
            }
        }
    }

    for rel in [
        "shared/custom_theme.js",
        "shared/export_chats.py",
        "antigravity-electron/apply_patch.cmd",
        "antigravity-rust/custom-theme/addon.json",
        "antigravity-rust/custom-theme/mount.js",
        "antigravity-rust/custom-theme/preload.js",
    ] {
        let p = Path::new(repo_root).join(rel);
        println!("cargo:rerun-if-changed={}", p.display());
    }
}
