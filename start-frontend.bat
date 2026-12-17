@echo off
setlocal
title Gather website
cd /d "%~dp0frontend"

where npm >nul 2>nul
if errorlevel 1 goto nonode

if not exist "node_modules" (
  echo Installing website packages - the first run takes a minute or two...
  call npm install
  if errorlevel 1 goto npmerror
)

echo.
echo  Website starting at http://localhost:5173 - your browser will open by itself.
echo  Keep this window open. Press Ctrl+C to stop.
echo.
call npm run dev
pause
exit /b 0

:nonode
echo.
echo  Node.js was not found. Install the LTS version from https://nodejs.org
echo  then close and reopen this window.
pause
exit /b 1

:npmerror
echo.
echo  npm install failed. Copy the error above and send it to Claude.
pause
exit /b 1
