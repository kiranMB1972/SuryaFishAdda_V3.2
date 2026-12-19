# V2.1 - lets Microsoft Edge use the microphone for THIS app without asking each time.
# Writes the Edge policy "AudioCaptureAllowedUrls" for the current Windows user (HKCU: no administrator rights needed).
# Called by Run_All.bat before Edge is opened. Safe to run again and again. It allows ONLY this app's address.
param([string]$Port = "8093")
$ErrorActionPreference = "SilentlyContinue"
$key = "HKCU:\Software\Policies\Microsoft\Edge\AudioCaptureAllowedUrls"
if (-not (Test-Path $key)) { New-Item -Path $key -Force | Out-Null }
$urls = @("http://localhost:$Port", "http://127.0.0.1:$Port")
$have = (Get-Item $key).Property | ForEach-Object { (Get-ItemProperty $key).$_ }
$next = [int]((Get-Item $key).Property | Where-Object { $_ -match '^\d+$' } | Measure-Object -Maximum).Maximum
foreach ($u in $urls) {
  if ($have -notcontains $u) { $next++; New-ItemProperty -Path $key -Name "$next" -Value $u -PropertyType String -Force | Out-Null }
}
Write-Host "Microphone allowed in Edge for http://localhost:$Port (no pop-up question)."

# V6.0 - lets the app SPEAK without a first tap (voice-pick: say "Kannada" and the welcome starts). Edge policy "AutoplayAllowlist"
# for the current Windows user, ONLY for this app's address (the supported way - no unsupported command-line flag, no yellow bar).
# Honest note: Edge decides whether its speech engine follows this list; if it still waits for a tap, "Tap to start" stays as before.
$key2 = "HKCU:\Software\Policies\Microsoft\Edge\AutoplayAllowlist"
if (-not (Test-Path $key2)) { New-Item -Path $key2 -Force | Out-Null }
$have2 = (Get-Item $key2).Property | ForEach-Object { (Get-ItemProperty $key2).$_ }
$next2 = [int]((Get-Item $key2).Property | Where-Object { $_ -match '^\d+$' } | Measure-Object -Maximum).Maximum
foreach ($u in $urls) {
  if ($have2 -notcontains $u) { $next2++; New-ItemProperty -Path $key2 -Name "$next2" -Value $u -PropertyType String -Force | Out-Null }
}
Write-Host "Sound without a first tap allowed in Edge for http://localhost:$Port."
