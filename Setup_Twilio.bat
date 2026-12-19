@echo off
rem Setup_Twilio.bat (V5.0) - saves your Twilio login OUTSIDE the project, in %USERPROFILE%\SuryaFishAdda\secrets.properties
rem Nothing is stored in this folder or in any zip. The token is typed hidden. Run it once, then restart with Run_All.bat.
setlocal
set "DIR=%USERPROFILE%\SuryaFishAdda"
if not exist "%DIR%" mkdir "%DIR%"
set "F=%DIR%\secrets.properties"
echo.
echo  Twilio setup. Find the values at console.twilio.com (Account SID, Auth Token, your Twilio number).
echo  If the token was ever pasted in a chat or e-mail, ROTATE it in the Twilio console first and use the new one.
echo.
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
 "$f='%F%';" ^
 "$sid=Read-Host 'Account SID (starts with AC)';" ^
 "$tok=Read-Host 'Auth Token (hidden)' -AsSecureString;" ^
 "$from=Read-Host 'Twilio phone number, like +1415XXXXXXX';" ^
 "$t=[Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($tok));" ^
 "if($sid -notmatch '^AC[0-9a-fA-F]{32}$'){Write-Host 'That does not look like an Account SID - nothing saved.';exit 1};" ^
 "if($t.Length -lt 20){Write-Host 'The token looks too short - nothing saved.';exit 1};" ^
 "if($from -notmatch '^\+[0-9]{8,15}$'){Write-Host 'The number must look like +14155550123 - nothing saved.';exit 1};" ^
 "$keep=@(); if(Test-Path $f){$keep=Get-Content $f | Where-Object {$_ -notmatch '^(TWILIO_SID|TWILIO_TOKEN|TWILIO_FROM|TWILIO_UNTIL)='}};" ^
 "$keep + @('TWILIO_SID='+$sid,'TWILIO_TOKEN='+$t,'TWILIO_FROM='+$from,'TWILIO_UNTIL='+(Get-Date).AddDays(45).ToString('yyyy-MM-dd')) | Set-Content -Encoding ASCII $f;" ^
 "Write-Host 'Saved to' $f"
if errorlevel 1 ( echo. & echo Not saved. & pause & exit /b 1 )
echo.
echo  Done. Restart the app with Run_All.bat.
echo  Remember: a TRIAL Twilio account sends only to numbers you verified in the Twilio console.
echo  For customers, upgrade the account or add an Indian SMS provider (MSG91 / Fast2SMS, DLT registered) - see HELPME.md.
echo.
pause
