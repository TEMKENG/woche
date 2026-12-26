@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1"
set "EXITCODE=%ERRORLEVEL%"
if "%EXITCODE%"=="0" exit /b 0
if "%EXITCODE%"=="-1073741510" exit /b 0
if "%EXITCODE%"=="3221225786" exit /b 0
echo.
echo woche. konnte nicht gestartet werden.
pause
