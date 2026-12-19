@echo off
rem Check_Audio.bat - V8.0 sound-first hardware report (called by Build_all.bat and Run_All.bat). Read-only; never stops a build or the app.
rem Exit code: 0 = speaker OK, 1 = no speaker / Windows Audio stopped, 2 = could not check.
where powershell >nul 2>&1 || ( echo [Audio] PowerShell not found - sound check skipped. & exit /b 2 )
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Check_Audio.ps1"
exit /b %errorlevel%
