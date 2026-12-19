# Surya Fish Adda V1.3 - voice vault check (background, low priority, read-only; it never copies, renames, prunes or deletes any vault).
# The WebNine Vault ZIP  %USERPROFILE%\MS_Edge_VoiceModelsBackup_<version>.ZIP  is made and kept by the PDF_To_Voice_JSON_Translation project
# (Run_All.bat there). This app shares it: it checks that a good vault exists, so slow internet never means a long voice download.
# It also lists the offline Windows voices installed for the app's languages - the app uses them at once when a Natural voice is not ready.
# Output: %LOCALAPPDATA%\SuryaFishAdda\voice-vault.log (a few lines, newest at the end)
$ErrorActionPreference = 'SilentlyContinue'
try { (Get-Process -Id $PID).PriorityClass = 'BelowNormal' } catch { }
$dir = Join-Path $env:LOCALAPPDATA 'SuryaFishAdda'
if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
$log = Join-Path $dir 'voice-vault.log'
function Log($m) { Add-Content -Path $log -Value ('{0}  {1}' -f (Get-Date -Format 'dd/MM/yyyy HH:mm:ss'), $m) }
if ((Test-Path $log) -and (Get-Item $log).Length -gt 200KB) { Remove-Item $log -Force }

$zips = @()
foreach ($d in @($env:USERPROFILE, 'C:\Users\Public\WebNine\Vault')) {
  if (Test-Path $d) { $zips += @(Get-ChildItem -Path $d -Filter 'MS_Edge_VoiceModelsBackup*.ZIP' -File | Sort-Object LastWriteTime -Descending) }
}
if ($zips.Count -eq 0) {
  Log 'No voice vault ZIP yet. Run Run_All.bat of the PDF_To_Voice_JSON_Translation project once with its models downloaded; this app will then use it.'
} else {
  $z = $zips[0]
  try {
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $a = [System.IO.Compression.ZipFile]::OpenRead($z.FullName)
    $n = $a.Entries.Count
    $win = @($a.Entries | Where-Object { $_.FullName -like 'windows-offline-voices*' }).Count
    $edge = @($a.Entries | Where-Object { $_.FullName -like 'EdgeTranslateKitLanguagePack*' }).Count
    $a.Dispose()
    Log ('Vault OK: {0} ({1:N0} MB, {2} files: {3} Edge model files, {4} Windows voice files, newest of {5} vault ZIP(s)). Not touched.' -f $z.Name, ($z.Length / 1MB), $n, $edge, $win, $zips.Count)
  } catch { Log ('Vault ZIP unreadable (damaged?): ' + $z.FullName + ' - the PDF project will rebuild it; nothing was changed here.') }
}

$cultures = 'hi-IN','ta-IN','te-IN','kn-IN','ml-IN','ur-IN','ur-PK','en-IN','en-PH','es-ES','fr-FR','ar-SA','fa-IR'
$found = @()
foreach ($root in 'HKLM:\SOFTWARE\Microsoft\Speech_OneCore\Voices\Tokens', 'HKLM:\SOFTWARE\Microsoft\Speech\Voices\Tokens') {
  foreach ($t in @(Get-ChildItem $root)) {
    $name = [string](Get-ItemProperty $t.PSPath).'(default)'
    $lang = [string](Get-ItemProperty (Join-Path $t.PSPath 'Attributes')).Language
    if ($name -and $found -notcontains $name) { $found += $name }
  }
}
Log ('Offline Windows voices on this PC: ' + ($(if ($found.Count) { $found -join ', ' } else { 'none (Natural voices need the internet once)' })))
exit 0
