# Check_Audio.ps1 - V8.0 "sound first" hardware check, run by Build_all.bat and Run_All.bat (through Check_Audio.bat).
# Windows has the real answer about drivers - a web page cannot see them. This asks Windows (PowerShell) and prints one plain report:
#   Speaker      = what every visitor needs (they LISTEN)          -> the primary check
#   Microphone   = optional (only for speaking commands)           -> never a problem
# It only READS. It never changes a setting and never stops the build / the app: exit 0 = speaker OK, 1 = no speaker or audio service stopped, 2 = could not check.
$ErrorActionPreference = 'SilentlyContinue'
function Say($t) { Write-Host (' ' + $t) }
Write-Host '=============================================================='
Write-Host ' Surya Fish Adda - sound hardware (speaker first, microphone optional)'
Write-Host '=============================================================='
try {
  $svc = Get-Service -Name 'Audiosrv'
  $svcState = if ($svc) { [string]$svc.Status } else { 'not found' }
  $ends = @(Get-PnpDevice -Class AudioEndpoint -PresentOnly)
  # Windows marks speakers / headphones as {0.0.0.00000000} and microphones as {0.0.1.00000000}
  $spk = @($ends | Where-Object { $_.InstanceId -like '*{0.0.0.00000000}*' -and $_.Status -eq 'OK' })
  $mic = @($ends | Where-Object { $_.InstanceId -like '*{0.0.1.00000000}*' -and $_.Status -eq 'OK' })
  $badDrv = @(Get-CimInstance -ClassName Win32_SoundDevice | Where-Object { $_.Status -and $_.Status -ne 'OK' })
  $edge = (Get-ItemProperty 'HKCU:\Software\Microsoft\Edge\BLBeacon' -Name version).version
  Say ('Windows Audio service : ' + $svcState)
  if ($spk.Count -gt 0) { Say ('SPEAKER               : OK  (' + $spk.Count + ' active)  ' + (($spk | ForEach-Object { $_.FriendlyName }) -join ' | ')) }
  else { Say 'SPEAKER               : NONE FOUND - the app cannot be heard on this PC. Plug in / switch on speakers or headphones; everything stays visible as text.' }
  if ($mic.Count -gt 0) { Say ('Microphone (optional) : present (' + $mic.Count + ')  voice commands can be spoken') }
  else { Say 'Microphone (optional) : none - fine. Language, Order, Games work by tap / key; the app speaks to the visitor as usual.' }
  if ($badDrv.Count -gt 0) { Say ('Sound driver problem   : ' + (($badDrv | ForEach-Object { $_.Name + ' [' + $_.Status + ']' }) -join ' | ') + '  -> update the sound driver (Windows Update / maker site)') }
  else { Say 'Sound driver           : no problem reported' }
  if ($edge) { Say ('Microsoft Edge         : ' + $edge) } else { Say 'Microsoft Edge         : version not readable (the app needs Edge for its voices)' }
  Write-Host '=============================================================='
  if ($svcState -ne 'Running' -or $spk.Count -eq 0) { exit 1 }
  exit 0
} catch { Say 'Sound check could not run on this PC (the app still works).'; exit 2 }
