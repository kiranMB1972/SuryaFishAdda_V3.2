@echo off
rem ==========================================================================================
rem  Surya Fish Adda - StopApplication.bat : stops the running app (port 8093) and its server window,
rem  and (V2.4) closes the app's own Microsoft Edge window too.
rem
rem  Which Edge window is closed: ONLY the one this app opened (Run_All.bat / the Edge launcher start it with its own
rem  profile folder %LOCALAPPDATA%\SuryaFishAdda\edge). The hotel's / your other Edge windows and tabs are never touched.
rem  The window is first asked to close politely (like clicking X); anything still open after 3 seconds is ended.
rem ==========================================================================================
setlocal
set "PORT=8093"
set "FOUND="
rem V6.0: before the server stops, it tells EVERY open 8093 tab on this PC (Chrome, normal Edge, any profile) to close; it answers how many there were.
rem (V5.2 only looked for the app's own Edge profile, so a normal Edge window reopened by Windows after boot showed "No ... window was open".)
set "TABS=0"
for /f "tokens=2 delims=:}" %%n in ('curl -s -m 3 -X POST http://localhost:%PORT%/api/v6/tabs/stop 2^>nul') do set "TABS=%%n"
if not "%TABS%"=="0" timeout /t 4 /nobreak >nul
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":%PORT% " ^| findstr LISTENING') do (
  taskkill /F /PID %%p >nul 2>&1
  set "FOUND=1"
)
taskkill /F /FI "WINDOWTITLE eq SuryaFishAdda-Server*" >nul 2>&1
if defined FOUND ( echo Surya Fish Adda stopped. ) else ( echo Surya Fish Adda was not running. )

rem V2.4: close the app's Edge window (polite close first, then end what is left). Exit code 1 = a window was closed.
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$p = @(Get-CimInstance Win32_Process -Filter \"Name='msedge.exe'\" | Where-Object { $_.CommandLine -like '*SuryaFishAdda\edge*' });" ^
  "if ($p.Count -eq 0) { exit 0 }" ^
  "$p | Where-Object { $_.CommandLine -notlike '*--type=*' } | ForEach-Object { $x = Get-Process -Id $_.ProcessId -ErrorAction SilentlyContinue; if ($x) { [void]$x.CloseMainWindow() } };" ^
  "for ($i = 0; $i -lt 30; $i++) { Start-Sleep -Milliseconds 100; if (-not ($p | Where-Object { Get-Process -Id $_.ProcessId -ErrorAction SilentlyContinue })) { break } };" ^
  "$p | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue };" ^
  "exit 1" >nul 2>&1
set "APPWIN=0"
if errorlevel 1 set "APPWIN=1"
if "%APPWIN%"=="1" echo Surya Fish Adda Edge window closed.
if not "%TABS%"=="0" echo %TABS% Surya Fish Adda tab^(s^) told to close ^(any browser^). A tab Windows will not let close shows "Surya Fish Adda stopped".
if "%APPWIN%"=="0" if "%TABS%"=="0" echo No Surya Fish Adda window or tab was open.

if not defined NOPAUSE timeout /t 3 >nul
exit /b 0
