@echo off
rem ==========================================================================================
rem  Check_DB.bat - Aiven cloud database UP / DOWN status (called by Build_all.bat and Run_All.bat).
rem  Exit code: 0 = UP, 1 = DOWN, 2 = not configured (app runs OFFLINE on its local database), 3 = jar not built yet.
rem  V7.2: if AIVEN_JDBC_URL holds only the host name and no port is known, the port is asked for ONCE here
rem        (it is not a secret), saved as the Windows variable AIVEN_PORT, and the check runs again. Nothing else is stored.
rem ==========================================================================================
setlocal
cd /d "%~dp0"
set "JAR=target\SuryaFishAdda.jar"
if exist "%~dp0SuryaFishAdda.jar" set "JAR=%~dp0SuryaFishAdda.jar"
set "JAVA=java"
if exist "%~dp0runtime\bin\java.exe" set "JAVA=%~dp0runtime\bin\java.exe"
if not exist "%JAR%" ( echo [DB] Status check skipped - build the application first. & exit /b 3 )
"%JAVA%" -cp "%JAR%" -Dloader.main=com.webnine.suryafishadda.tools.DbCheck org.springframework.boot.loader.launch.PropertiesLauncher
set "RC=%errorlevel%"
if not "%RC%"=="4" goto :done
if defined NOPAUSE ( echo [DB] The Aiven port is missing - set the Windows variable AIVEN_PORT. & set "RC=1" & goto :done )
echo.
set "APORT="
set /p "APORT=Aiven PORT number (example: the 5 digits shown on the Aiven Overview page), Enter to skip: "
if not defined APORT ( echo [DB] Skipped - the app will not reach the cloud database until AIVEN_PORT is set. & set "RC=1" & goto :done )
echo(%APORT%| findstr /r /x "[0-9][0-9]*" >nul || ( echo [DB] That is not a number - nothing was saved. & set "RC=1" & goto :done )
setx AIVEN_PORT "%APORT%" >nul
set "AIVEN_PORT=%APORT%"
echo [DB] Port saved as the Windows variable AIVEN_PORT. Checking again ...
"%JAVA%" -cp "%JAR%" -Dloader.main=com.webnine.suryafishadda.tools.DbCheck org.springframework.boot.loader.launch.PropertiesLauncher
set "RC=%errorlevel%"
if "%RC%"=="4" set "RC=1"
:done
endlocal & set "AIVEN_PORT=%AIVEN_PORT%" & exit /b %RC%
