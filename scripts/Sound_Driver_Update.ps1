# V6.0 - sound enhancement (called by Run_All.bat ONLY after you answer Y and press "Yes" on the Windows admin question).
# Looks for a newer SOUND driver on Windows Update - Microsoft-signed drivers only, nothing downloaded from any other website -
# installs it, and writes the result to "Run Anomolies\Updates.log". Your other drivers and programs are not touched.
param([string]$Log = "")
if (-not $Log) { $Log = Join-Path (Split-Path $PSScriptRoot -Parent) "Run Anomolies\Updates.log" }
$ErrorActionPreference = "Stop"
function Say($m) { Write-Host $m; if ($Log) { Add-Content -Encoding UTF8 -Path $Log -Value ((Get-Date).ToString("yyyy-MM-dd HH:mm:ss") + " [UPDATE] sound-driver: " + $m) } }
try {
  $isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
  if (-not $isAdmin) { Say "not run: administrator rights were not given"; exit 1 }
  Say "searching Windows Update for a newer sound driver ..."
  $session = New-Object -ComObject Microsoft.Update.Session
  $search = $session.CreateUpdateSearcher()
  $result = $search.Search("IsInstalled=0 and Type='Driver'")
  $sound = New-Object -ComObject Microsoft.Update.UpdateColl
  foreach ($u in $result.Updates) {
    $isSound = ($u.DriverClass -match 'MEDIA|AudioEndpoint') -or ($u.Title -match 'Audio|Sound|Realtek|Conexant|IDT|Cirrus|SoundWire|Intel.*SST|Smart Sound')
    if ($isSound) { [void]$sound.Add($u); Say ("found: " + $u.Title) }
  }
  if ($sound.Count -eq 0) { Say "no newer sound driver on Windows Update - the installed one is the latest offered for this PC"; exit 0 }
  $dl = $session.CreateUpdateDownloader(); $dl.Updates = $sound; [void]$dl.Download()
  $inst = $session.CreateUpdateInstaller(); $inst.Updates = $sound; $r = $inst.Install()
  Say ("installed, result code " + $r.ResultCode + $(if ($r.RebootRequired) { " - please restart the PC once" } else { "" }))
} catch {
  Say ("could not update: " + $_.Exception.Message)
  exit 2
}
