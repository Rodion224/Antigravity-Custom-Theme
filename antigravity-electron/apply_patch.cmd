@echo off
echo Waiting for Antigravity to close before patching app.asar...
:waitloop
tasklist /FI "IMAGENAME eq Antigravity.exe" 2>NUL | find /I /N "Antigravity.exe">NUL
if "%ERRORLEVEL%"=="0" (
  echo Antigravity.exe is still running. Close Antigravity or press Ctrl+C to cancel...
  timeout /t 2 /nobreak >NUL
  goto waitloop
)
python "%USERPROFILE%\.gemini\config\theme\patch_antigravity.py"
if "%ERRORLEVEL%"=="0" (
  echo Patch applied! Launching Antigravity...
  start "" "%LOCALAPPDATA%\Programs\Antigravity\Antigravity.exe" >NUL 2>&1
  exit /b 0
) else (
  echo Patch failed with error %ERRORLEVEL%.
  pause
)
