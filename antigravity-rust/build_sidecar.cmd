@echo off
setlocal
set "SCRIPT_DIR=%~dp0"
set "SRC_DIR=%SCRIPT_DIR%sidecar-src"
set "OUT_EXE=%SCRIPT_DIR%custom-theme\theme-sidecar.exe"

echo Target client / Client: Cheburektt/antigravity-rust (https://github.com/Cheburektt/antigravity-rust)

where cargo >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Cargo / Rust toolchain not found in PATH.
  echo         Rust / Cargo ne nayden v PATH.
  echo Install Rust from https://rustup.rs/ or download theme-sidecar.exe from GitHub Releases.
  pause
  exit /b 1
)

pushd "%SRC_DIR%"
cargo build --release
if errorlevel 1 (
  popd
  echo [ERROR] cargo build --release failed / Oshibka sborki cargo build --release.
  pause
  exit /b 1
)
popd

copy /Y "%SRC_DIR%\target\release\theme-sidecar.exe" "%OUT_EXE%" >nul
if errorlevel 1 (
  echo [ERROR] Failed to copy compiled theme-sidecar.exe / Ne udalos skopirovat theme-sidecar.exe.
  pause
  exit /b 1
)

echo [OK] Built / Sobrano: "%OUT_EXE%"
exit /b 0
