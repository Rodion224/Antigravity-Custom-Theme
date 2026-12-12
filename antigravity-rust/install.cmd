@echo off
setlocal
set "SCRIPT_DIR=%~dp0"
set "REPO_DIR=%SCRIPT_DIR%.."
set "ADDON_DIR=%USERPROFILE%\.gemini\antigravity\rust-addons\custom-theme"
set "THEME_DIR=%USERPROFILE%\.gemini\config\theme"

echo Installing Custom Theme addon for Cheburektt/antigravity-rust:
echo https://github.com/Cheburektt/antigravity-rust
echo.

if not exist "%ADDON_DIR%" mkdir "%ADDON_DIR%"
if not exist "%THEME_DIR%" mkdir "%THEME_DIR%"

copy /Y "%SCRIPT_DIR%custom-theme\addon.json" "%ADDON_DIR%\addon.json" >nul || goto fail
copy /Y "%SCRIPT_DIR%custom-theme\mount.js" "%ADDON_DIR%\mount.js" >nul || goto fail
copy /Y "%SCRIPT_DIR%custom-theme\preload.js" "%ADDON_DIR%\preload.js" >nul || goto fail
copy /Y "%REPO_DIR%\shared\custom_theme.js" "%ADDON_DIR%\custom_theme.js" >nul || goto fail
copy /Y "%REPO_DIR%\shared\export_chats.py" "%ADDON_DIR%\export_chats.py" >nul || goto fail

copy /Y "%REPO_DIR%\shared\custom_theme.js" "%THEME_DIR%\custom_theme.js" >nul || goto fail
copy /Y "%REPO_DIR%\shared\export_chats.py" "%THEME_DIR%\export_chats.py" >nul || goto fail

if exist "%SCRIPT_DIR%custom-theme\theme-sidecar.exe" (
  copy /Y "%SCRIPT_DIR%custom-theme\theme-sidecar.exe" "%ADDON_DIR%\theme-sidecar.exe" >nul || goto fail
  echo [OK] Copied prebuilt theme-sidecar.exe / Skopirovan gotovyy theme-sidecar.exe
) else (
  echo [INFO] Building theme-sidecar.exe from source / Sborka theme-sidecar.exe iz ishodnikov...
  call "%SCRIPT_DIR%build_sidecar.cmd"
  if errorlevel 1 goto fail
  copy /Y "%SCRIPT_DIR%custom-theme\theme-sidecar.exe" "%ADDON_DIR%\theme-sidecar.exe" >nul || goto fail
)

echo.
echo [OK] Installed addon for Cheburektt/antigravity-rust into:
echo      %ADDON_DIR%
echo      %THEME_DIR%
echo Fully restart antigravity-rust ^(Tray icon -^> Exit / PKM po ikonke v tree -^> Vyhod^) to apply.
exit /b 0

:fail
echo [ERROR] Installation failed / Oshibka ustanovki.
pause
exit /b 1
