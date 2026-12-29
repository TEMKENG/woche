@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0autostart.ps1" -Action remove
if errorlevel 1 (
  echo.
  echo Autostart konnte nicht entfernt werden.
)
pause
