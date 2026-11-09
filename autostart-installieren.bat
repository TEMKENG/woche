@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0autostart.ps1" -Action install
if errorlevel 1 (
  echo.
  echo Autostart konnte nicht eingerichtet werden.
)
pause
