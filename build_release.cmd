@echo off
setlocal
set "REPO_DIR=%~dp0"
set "DIST_DIR=%REPO_DIR%dist"

where cargo >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Cargo / Rust toolchain not found in PATH.
  echo Install Rust from https://rustup.rs/
  if "%CI%"=="" pause
  exit /b 1
)

echo [1/2] Building theme-sidecar.exe...
pushd "%REPO_DIR%antigravity-rust\sidecar-src"
cargo build --release
if errorlevel 1 (
  popd
  echo [ERROR] Failed to build theme-sidecar.exe
  if "%CI%"=="" pause
  exit /b 1
)
popd

set "AG_SIDECAR_EXE=%REPO_DIR%antigravity-rust\sidecar-src\target\release\theme-sidecar.exe"
if not exist "%AG_SIDECAR_EXE%" (
  echo [ERROR] Missing built sidecar at "%AG_SIDECAR_EXE%"
  if "%CI%"=="" pause
  exit /b 1
)

echo [2/2] Building single-file installer AntigravityCustomThemeInstaller.exe...
pushd "%REPO_DIR%installer-src"
cargo build --release
if errorlevel 1 (
  popd
  echo [ERROR] Failed to build AntigravityCustomThemeInstaller.exe
  if "%CI%"=="" pause
  exit /b 1
)
popd

if not exist "%DIST_DIR%" mkdir "%DIST_DIR%"
copy /Y "%REPO_DIR%installer-src\target\release\antigravity-theme-installer.exe" "%DIST_DIR%\AntigravityCustomThemeInstaller.exe" >nul
if errorlevel 1 (
  echo [ERROR] Failed to copy output installer to "%DIST_DIR%"
  if "%CI%"=="" pause
  exit /b 1
)

echo.
echo [OK] Release installer ready for GitHub Releases:
echo      %DIST_DIR%\AntigravityCustomThemeInstaller.exe
exit /b 0
