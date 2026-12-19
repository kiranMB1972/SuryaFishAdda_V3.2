@echo off
rem ==========================================================================================
rem  Surya Fish Adda - Build_all.bat  (the ONLY build script you run)
rem  Checks Java 21, then runs BuildAllJUNIT.bat (compile + all JUnit tests + package).
rem  The React pages are already built into src\main\resources\static - Node.js is NOT needed.
rem  Then checks the Aiven cloud database (UP / DOWN) and reports it.  Build_all.bat release = also make the client package.
rem  (Only after changing React code:  cd frontend  ^&^&  npm install  ^&^&  npm run build)
rem ==========================================================================================
setlocal
cd /d "%~dp0"
title Surya Fish Adda - Build
call :checkjava || exit /b 1
call "%~dp0BuildAllJUNIT.bat" || ( if not defined NOPAUSE pause & exit /b 1 )
rem V2.3: make Run_All.bat start faster: compiled Edge launcher + "this jar passed" stamp (the full JUnit run above covers the quick checks)
javac -d "target\launcher-v24" "services\edge-launcher\EdgeLauncher.java" >nul 2>&1
setlocal EnableDelayedExpansion
for %%F in ("target\SuryaFishAdda.jar") do >"target\.junit_ok" echo %%~tF %%~zF
endlocal
rem ---- V1.2: cloud database status (Aiven) - as important as the build for an online app ----
echo.
call "%~dp0Check_DB.bat"
set "DBSTATE=%errorlevel%"
rem V8.0: sound-first hardware report (speaker primary, microphone optional) - read-only, never stops the build
call "%~dp0Check_Audio.bat" & rem (DBSTATE above is already saved)
if "%DBSTATE%"=="0" echo [DB] Aiven cloud database is UP - online orders will work.
if "%DBSTATE%"=="1" echo [DB] WARNING: Aiven cloud database is DOWN - see "What to do" above before going live.
if "%DBSTATE%"=="2" echo [DB] Aiven is not configured - the app will run OFFLINE on its local database.
rem ---- V5.1: Twilio login - asked for ONCE (saved outside the project); the zip never carries it ----
findstr /b /c:"TWILIO_SID=" "%USERPROFILE%\SuryaFishAdda\secrets.properties" >nul 2>&1 && ( echo [SMS] Twilio login found - active as the last-resort SMS channel. ) || ( echo [SMS] Twilio is not set up yet. & if not defined NOPAUSE call "%~dp0Setup_Twilio.bat" )
if /i "%~1"=="release" call "%~dp0Make_Client_Release.bat"
if not defined NOPAUSE pause
exit /b 0

:checkjava
set "JMAJOR=0"
where java >nul 2>&1 || goto :nojava
for /f "tokens=3" %%v in ('java -version 2^>^&1 ^| findstr /i "version"') do set "JV=%%~v"
for /f "delims=." %%m in ("%JV%") do set "JMAJOR=%%m"
if %JMAJOR% LSS 21 goto :nojava
exit /b 0
:nojava
echo Java 21 is needed. Installing it with winget (Eclipse Temurin 21) ...
winget install -e --id EclipseAdoptium.Temurin.21.JDK --accept-source-agreements --accept-package-agreements
echo Close this window and double-click Build_all.bat again so Windows picks up Java.
pause
exit /b 1
