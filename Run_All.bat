@echo off
rem ==========================================================================================
rem  Surya Fish Adda - Run_All.bat  (the ONLY run script you use)                       V2.3 = fast start
rem    Run_All.bat        start the app (port 8093) -> open Microsoft Edge
rem    Run_All.bat stop   stop the app
rem  Builds first by itself when target\SuryaFishAdda.jar is missing.
rem  Secrets (Aiven, Twilio, Google key, UPI IDs) are read from %USERPROFILE%\SuryaFishAdda\secrets.properties
rem  - never from this folder. Without them it runs fully offline on the local database in .\data.
rem
rem  V2.3 - why it starts faster (everything that can overlap now overlaps):
rem    * the quick JUnit run (Maven = slow) is skipped when this exact jar already passed (stamp target\.junit_ok); Build_all.bat does the full run
rem    * the DB check runs while the old Edge window is closed, the microphone is allowed and the voice vault is checked - all in the background
rem    * the app is NOT started below-normal priority any more; it uses a class-data archive (target\fishadda.jsa, made on the 1st run) and a quick JIT
rem    * after the first good start the database schema is not re-checked over the internet (stamp in %USERPROFILE%\SuryaFishAdda)
rem    * Edge opens as soon as the page answers (1 s checks, not 2 s); the app warms its own screens in the background (v23/warmup)
rem ==========================================================================================
setlocal EnableDelayedExpansion
cd /d "%~dp0"
title Surya Fish Adda - Run
set "PORT=8093"
set "VER=V2_4"
rem V6.0: the app version shown on screen (read from application.properties: fishadda.version=6.0.0 -> V6.0)
set "APPVER="
for /f "tokens=2 delims==" %%V in ('findstr /b /c:"fishadda.version=" "src\main\resources\application.properties" 2^>nul') do set "APPVER=%%V"
if defined APPVER ( for /f "tokens=1,2 delims=." %%A in ("!APPVER!") do set "APPVER=V%%A.%%B" ) else ( set "APPVER=V6.0" )
title Surya Fish Adda !APPVER! - Run
echo Surya Fish Adda !APPVER!
if /i "%~1"=="stop" goto :stop

if not exist "target\SuryaFishAdda.jar" (
  echo First run: building ...
  set "NOPAUSE=1"
  call "%~dp0Build_all.bat" || ( pause & exit /b 1 )
)

rem ---- background helpers (they overlap with the checks and the start-up; none of them can delay the app) ----
rem V6.0: new folder name (was launcher-v24), so the launcher WITH the location permission is compiled fresh on every PC
if not exist "target\launcher-v60\EdgeLauncher.class" ( javac -d "target\launcher-v60" "services\edge-launcher\EdgeLauncher.java" >nul 2>&1 )
set "LAUNCH=java services\edge-launcher\EdgeLauncher.java"
if exist "target\launcher-v60\EdgeLauncher.class" set "LAUNCH=java -cp target\launcher-v60 EdgeLauncher"
start "" /b /low cmd /c "%LAUNCH% http://localhost:%PORT%/ --close >nul 2>&1"
start "" /b /low powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\Edge_Mic_Allow.ps1" -Port %PORT% >nul 2>&1
if exist "%~dp0scripts\Voice_Vault_Check.ps1" start "" /min /low powershell -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "%~dp0scripts\Voice_Vault_Check.ps1"

rem ---- quick JUnit: only when this exact jar has not passed yet (the stamp holds the jar's date and size) ----
set "JARSTAMP="
for %%F in ("target\SuryaFishAdda.jar") do set "JARSTAMP=%%~tF %%~zF"
set "OKSTAMP="
if exist "target\.junit_ok" set /p OKSTAMP=<"target\.junit_ok"
if not "!OKSTAMP!"=="!JARSTAMP!" (
  call "%~dp0RunAllJUNIT.bat" || ( pause & exit /b 1 )
  >"target\.junit_ok" echo !JARSTAMP!
) else (
  echo [JUnit] This jar already passed - skipped.
)

:dbcheck
call "%~dp0Check_DB.bat"
set "DBSTATE=%errorlevel%"
rem V8.0: sound-first hardware report (speaker primary, microphone optional) - read-only, never stops the app
call "%~dp0Check_Audio.bat" & rem (DBSTATE above is already saved)
if "%DBSTATE%"=="1" (
  echo.
  echo The cloud database is DOWN. Online orders will not work until it is UP.
  choice /C ROX /N /M "Press R to check again, O to start OFFLINE on the local database, X to exit: "
  if errorlevel 3 exit /b 1
  if errorlevel 2 ( set "FISHADDA_FORCE_OFFLINE=true" & echo Starting OFFLINE on the local database - online orders paused. & goto :dbdone )
  goto :dbcheck
)
:dbdone

if not exist "%USERPROFILE%\SuryaFishAdda\secrets.properties" (
  echo NOTE: %USERPROFILE%\SuryaFishAdda\secrets.properties not found - running OFFLINE ^(local database, no SMS, no Google address^).
)

rem V2.3: the cloud schema was already made / updated by an earlier start of THIS version: do not ask the internet database about every table again
set "SCHEMA_STAMP=%USERPROFILE%\SuryaFishAdda\schema_ok_%VER%.stamp"
if "%DBSTATE%"=="0" if exist "%SCHEMA_STAMP%" set "SPRING_JPA_HIBERNATE_DDL_AUTO=none"

rem V5.1: settings the CUSTOMER never sets - made here, once, and kept in secrets.properties
set "SECF=%USERPROFILE%\SuryaFishAdda\secrets.properties"
if not exist "%USERPROFILE%\SuryaFishAdda" mkdir "%USERPROFILE%\SuryaFishAdda"
findstr /b /c:"BANK_SMS_KEY=" "%SECF%" >nul 2>&1 || powershell -NoProfile -Command "Add-Content -Encoding ASCII '%SECF%' ('BANK_SMS_KEY=' + [guid]::NewGuid().ToString('N'))"
findstr /b /c:"APPROVE_SECRET=" "%SECF%" >nul 2>&1 || powershell -NoProfile -Command "Add-Content -Encoding ASCII '%SECF%' ('APPROVE_SECRET=' + [guid]::NewGuid().ToString('N'))"
rem the address the owners' phones use for the Rs 1 Approve link: the cloud address when hosted, else this PC on the Wi-Fi (same network only)
if not defined FISHADDA_PUBLIC_URL if not defined RENDER_EXTERNAL_URL (
  findstr /b /c:"FISHADDA_PUBLIC_URL=" "%SECF%" >nul 2>&1 || for /f "delims=" %%A in ('powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object {$_.IPAddress -match '^(192\.168|10\.|172\.(1[6-9]|2[0-9]|3[01]))'} | Select-Object -First 1).IPAddress" 2^>nul') do set "FISHADDA_PUBLIC_URL=http://%%A:%PORT%"
)
rem V5.1: Twilio is only a last resort (about 45 days) - remember its end date when Setup_Twilio.bat has saved the login
findstr /b /c:"TWILIO_SID=" "%SECF%" >nul 2>&1 && ( findstr /b /c:"TWILIO_UNTIL=" "%SECF%" >nul 2>&1 || powershell -NoProfile -Command "Add-Content -Encoding ASCII '%SECF%' ('TWILIO_UNTIL=' + (Get-Date).AddDays(45).ToString('yyyy-MM-dd'))" )
findstr /b /c:"TWILIO_SID=" "%SECF%" >nul 2>&1 || echo NOTE: Twilio is not set up - run Setup_Twilio.bat once ^(other SMS channels still work^).
call :stopquiet
rem V6.0: first tell every open 8093 tab on this PC - Chrome, normal Edge, any profile - that the app is restarting (they close / go quiet)
set "OLDTABS=0"
for /f "tokens=2 delims=:}" %%n in ('curl -s -m 3 -X POST http://localhost:%PORT%/api/v6/tabs/stop 2^>nul') do set "OLDTABS=%%n"
if not "%OLDTABS%"=="0" ( echo Closing %OLDTABS% old Surya Fish Adda tab^(s^) in other browser windows ... & timeout /t 4 /nobreak >nul )
echo Starting Surya Fish Adda on http://localhost:%PORT%/ ...
set "JSA=-XX:+AutoCreateSharedArchive -XX:SharedArchiveFile=target\fishadda.jsa"
start "SuryaFishAdda-Server" /min java -Xms256m -Xmx512m -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -XX:-UsePerfData %JSA% -jar target\SuryaFishAdda.jar

rem wait until the page answers (max ~90 s, checked every second), then open Edge (ONE fresh Edge window - the old one was closed above)
for /l %%i in (1,1,90) do (
  curl -s -o nul -w "%%{http_code}" http://localhost:%PORT%/ 2>nul | findstr "200" >nul && goto :up
  timeout /t 1 /nobreak >nul
)
echo The app did not answer in time - see "Run Anomolies\Errors.log" and logs\suryafishadda.log
pause
exit /b 1

:up
echo Surya Fish Adda !APPVER! is running.
if "%DBSTATE%"=="0" if not exist "%SCHEMA_STAMP%" (
  if not exist "%USERPROFILE%\SuryaFishAdda" mkdir "%USERPROFILE%\SuryaFishAdda"
  >"%SCHEMA_STAMP%" echo ok
)
%LAUNCH% http://localhost:%PORT%/ --open || ( where msedge >nul 2>&1 && ( start "" msedge "http://localhost:%PORT%/" ) || ( start "" "microsoft-edge:http://localhost:%PORT%/" ) )
echo.
rem V2.0: Ctrl+click on these links opens the PC's default browser (often Chrome); the ?open=edge marker hands the page over to ONE fresh Microsoft Edge window.
echo   Customers : http://localhost:%PORT%/?open=edge          (on phones: http://^<this PC's IP^>:%PORT%/)
echo   Admin     : http://localhost:%PORT%/?open=edge#/admin   (user: admin)
echo   Plain address to paste in any browser:  http://localhost:%PORT%/
echo.
rem V6.0: a quick, read-only look at the PC sound device (nothing is installed or changed)
for /f "delims=" %%S in ('powershell -NoProfile -Command "$d = @(Get-CimInstance Win32_SoundDevice -ErrorAction SilentlyContinue); if ($d.Count -eq 0) { 'Sound device: none found - games and voices stay silent. Fix: Windows Settings, Windows Update, Advanced options, Optional updates, Driver updates.' } elseif (@($d | Where-Object { $_.Status -ne 'OK' }).Count -gt 0) { 'Sound device: ' + $d[0].Name + ' reports a problem. Fix: Windows Update, Optional updates, Driver updates.' } else { 'Sound device: ' + $d[0].Name + ' - OK' }" 2^>nul') do echo   %%S
echo.
rem V6.0 sound enhancement: if the sound device has a problem (or you run  Run_All.bat sound ), offer a Windows Update sound-driver update.
rem Y -> Windows asks for administrator rights (press Yes) -> scripts\Sound_Driver_Update.ps1 runs in its OWN window; the app keeps running.
rem No answer in 8 seconds = N, so an unattended start is never held up.
set "SNDASK="
for /f "delims=" %%S in ('powershell -NoProfile -Command "if (@(Get-CimInstance Win32_SoundDevice -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'OK' }).Count -eq 0) { 'ask' }" 2^>nul') do set "SNDASK=1"
if /i "%~1"=="sound" set "SNDASK=1"
if defined SNDASK (
  choice /C YN /T 8 /D N /N /M "  Update the sound driver from Windows Update (needs admin rights - press Yes on the Windows question)? Y/N: "
  if not errorlevel 2 ( set "SFA_SND=%~dp0scripts\Sound_Driver_Update.ps1" & powershell -NoProfile -Command "try { Start-Process powershell -Verb RunAs -ArgumentList ('-NoProfile -ExecutionPolicy Bypass -NoExit -File ' + [char]34 + $env:SFA_SND + [char]34) -ErrorAction Stop } catch { exit 1 }" 2>nul || echo   Admin rights were not given - the sound driver was not changed. )
)
echo Surya Fish Adda !APPVER! - press any key in THIS window to STOP the app.
pause >nul
goto :stop

:stopquiet
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":%PORT% " ^| findstr LISTENING') do taskkill /F /PID %%p >nul 2>&1
exit /b 0

:stop
set "NOPAUSE=1"
call "%~dp0StopApplication.bat"
exit /b 0
