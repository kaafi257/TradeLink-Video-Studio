@echo off
rem One double-click setup for the renderer on Windows 10 or 11. Safe to run again: it skips what is already done.
rem It installs Node.js and FFmpeg only if missing (free, from the official winget catalogue), installs the renderer's
rem packages, asks for the renderer login once, runs the setup check and then turns on auto-start. No administrator rights.
cd /d "%~dp0"
echo.
echo === TradeLink renderer setup ===
echo.

rem --- 1. Node.js 22 or newer ---
where node >nul 2>&1
if errorlevel 1 goto need_node
node -e "process.exit(Number(process.versions.node.split('.')[0])>=22?0:1)" >nul 2>&1
if errorlevel 1 goto need_node
echo [1/5] Node.js is installed.
goto step_ffmpeg

:need_node
echo [1/5] Node.js 22 or newer is missing.
where winget >nul 2>&1
if errorlevel 1 goto manual_node
choice /c YN /m "Install Node.js LTS now with winget (free)"
if errorlevel 2 goto manual_node
winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
echo.
echo Node.js was installed. Close this window and double-click install-renderer.bat again so Windows can find it.
pause
exit /b 0

:manual_node
echo Install Node.js 22 LTS from https://nodejs.org ^(default options^), then double-click install-renderer.bat again.
pause
exit /b 1

rem --- 2. FFmpeg ---
:step_ffmpeg
where ffmpeg >nul 2>&1
if errorlevel 1 goto need_ffmpeg
where ffprobe >nul 2>&1
if errorlevel 1 goto need_ffmpeg
echo [2/5] FFmpeg is installed.
goto step_npm

:need_ffmpeg
echo [2/5] FFmpeg is missing.
where winget >nul 2>&1
if errorlevel 1 goto manual_ffmpeg
choice /c YN /m "Install FFmpeg now with winget (free)"
if errorlevel 2 goto manual_ffmpeg
winget install -e --id Gyan.FFmpeg --accept-package-agreements --accept-source-agreements
echo.
echo FFmpeg was installed. Close this window and double-click install-renderer.bat again so Windows can find it.
pause
exit /b 0

:manual_ffmpeg
echo Get the "release full" build from https://www.gyan.dev/ffmpeg/builds/ , unzip it to C:\ffmpeg and add C:\ffmpeg\bin to PATH.
echo Then double-click install-renderer.bat again.
pause
exit /b 1

rem --- 3. Packages ---
:step_npm
echo [3/5] Installing the renderer packages. This can take a minute.
call npm install --no-audit --no-fund
if errorlevel 1 (
  echo.
  echo npm install failed. Check your internet connection and run this again.
  pause
  exit /b 1
)

rem --- 4. Settings (.env) ---
if exist ".env" (
  echo [4/5] Keeping your existing .env settings.
  goto step_check
)
echo [4/5] Renderer settings.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup-env.ps1"
if errorlevel 1 (
  echo.
  echo The settings were not saved. Run install-renderer.bat again.
  pause
  exit /b 1
)

rem --- 5. Check, then auto-start ---
:step_check
echo [5/5] Checking everything, then turning on auto-start.
call "%~dp0install-autostart.bat"
exit /b 0
