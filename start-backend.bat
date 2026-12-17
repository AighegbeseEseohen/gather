@echo off
setlocal
title Gather API
cd /d "%~dp0backend"

rem ---- find Python ----
set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY where python >nul 2>nul && set "PY=python"
if not defined PY goto nopython

rem ---- virtual environment ----
if not exist "venv\Scripts\python.exe" (
  echo Creating Python virtual environment...
  %PY% -m venv venv
  if errorlevel 1 goto nopython
)

rem ---- settings file ----
if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo.
  echo  First run: Notepad will open backend\.env
  echo  Replace YOUR_PASSWORD with your MySQL password, add your GEMINI_API_KEY,
  echo  then SAVE and CLOSE Notepad to continue.
  echo.
  notepad ".env"
)

echo Installing Python packages - the first run takes a few minutes...
"venv\Scripts\python.exe" -m pip install --disable-pip-version-check -r requirements.txt
if errorlevel 1 goto piperror

echo.
echo Loading sample events...
"venv\Scripts\python.exe" -m scripts.seed
if errorlevel 1 goto dberror

echo.
echo  API running at http://127.0.0.1:8000   (docs: http://127.0.0.1:8000/docs)
echo  Keep this window open. Press Ctrl+C to stop.
echo.
"venv\Scripts\python.exe" -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
pause
exit /b 0

:nopython
echo.
echo  Python was not found. Install Python 3.11 or newer from https://www.python.org/downloads/
echo  and tick "Add python.exe to PATH" during setup. Then run this file again.
pause
exit /b 1

:piperror
echo.
echo  Installing packages failed. Copy the error above and send it to Claude.
pause
exit /b 1

:dberror
echo.
echo  Could not set up the database - see the message above.
echo  Fix backend\.env (opens now), save it, then run this file again.
notepad ".env"
pause
exit /b 1
