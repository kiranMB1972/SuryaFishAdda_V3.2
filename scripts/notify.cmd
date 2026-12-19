@echo off
rem V5.1 "shell" channel template (Windows). The app calls:  notify.cmd <phone> sms "<text>"   - exit 0 = sent, anything else = failed.
rem Put ONE light command below (curl.exe is built into Windows 10/11), then DELETE the "exit /b 3" line.
rem Activate it by setting FISHADDA_NOTIFY_SCRIPT=C:\full\path\to\this\file in secrets.properties.
rem example:  curl.exe -s -m 15 -X POST "http://192.168.1.50:8080/message" -H "Content-Type: application/json" -d "{\"phoneNumbers\":[\"%~1\"],\"message\":\"%~3\"}" >nul && exit /b 0
exit /b 3
