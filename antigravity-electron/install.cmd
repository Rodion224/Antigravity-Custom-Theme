@echo off
setlocal
set "SCRIPT_DIR=%~dp0"
set "REPO_DIR=%SCRIPT_DIR%.."
set "THEME_DIR=%USERPROFILE%\.gemini\config\theme"

echo Installing Custom Theme for Official Antigravity (Electron)...
echo Ustanovka Custom Theme dlya obychnogo Antigravity (Electron)...
echo.

if not exist "%THEME_DIR%" mkdir "%THEME_DIR%"

copy /Y "%REPO_DIR%\shared\custom_theme.js" "%THEME_DIR%\custom_theme.js" >nul
if errorlevel 1 goto fail
copy /Y "%REPO_DIR%\shared\export_chats.py" "%THEME_DIR%\export_chats.py" >nul
if errorlevel 1 goto fail
copy /Y "%SCRIPT_DIR%patch_antigravity.py" "%THEME_DIR%\patch_antigravity.py" >nul
if errorlevel 1 goto fail
copy /Y "%SCRIPT_DIR%apply_patch.cmd" "%THEME_DIR%\apply_patch.cmd" >nul
if errorlevel 1 goto fail

echo [OK] Files copied / Fayly skopirovany v "%THEME_DIR%"
call "%THEME_DIR%\apply_patch.cmd"
exit /b %ERRORLEVEL%

:fail
echo [ERROR] Failed to copy theme files into "%THEME_DIR%" / Oshibka kopirovaniya faylov.
pause
exit /b 1
