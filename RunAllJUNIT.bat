@echo off
rem ==========================================================================================
rem  RunAllJUNIT.bat - called by Run_All.bat before the app starts. Runs the FAST JUnit checks
rem  (voice-order reader in all 8 languages, working hours, token date format, status rules) -
rem  a few seconds, works offline once Build_all.bat has run.
rem ==========================================================================================
cd /d "%~dp0"
echo [JUnit] Quick checks before start ...
call mvnw.cmd -q -B -o test -Dtest=VoiceOrderParserTest,BusinessRulesTest,RazorpaySignatureTest -Dsurefire.failIfNoSpecifiedTests=false
if errorlevel 1 (
  echo [JUnit] A quick check FAILED - run Build_all.bat to see the details.
  exit /b 1
)
echo [JUnit] Quick checks passed.
exit /b 0
