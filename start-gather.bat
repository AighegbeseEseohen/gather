@echo off
rem Starts the API and the website in two separate windows.
start "Gather API" cmd /k ""%~dp0start-backend.bat""
rem Give the API a head start before the website opens
timeout /t 8 /nobreak >nul
start "Gather website" cmd /k ""%~dp0start-frontend.bat""
