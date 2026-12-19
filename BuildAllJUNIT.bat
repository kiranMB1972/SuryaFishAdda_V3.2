@echo off
rem ==========================================================================================
rem  BuildAllJUNIT.bat - called by Build_all.bat. Compiles and runs EVERY JUnit test, then packages
rem  target\SuryaFishAdda.jar. Stops with a clear message if any test fails.
rem ==========================================================================================
cd /d "%~dp0"
echo [JUnit] Building and running all tests (first run downloads libraries once - needs internet) ...
call mvnw.cmd -q -B clean package
if errorlevel 1 (
  echo.
  echo [JUnit] FAILED - see the messages above and target\surefire-reports\ . Nothing was replaced.
  exit /b 1
)
echo [JUnit] All tests passed. target\SuryaFishAdda.jar is ready.
echo [JUnit] V3.0+: each test wrote a line "TEST PASS / FAIL ..." through the Spring logger (fishadda.junit) above.
exit /b 0
