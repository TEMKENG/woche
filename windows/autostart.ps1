param(
  [ValidateSet("install", "remove", "status")]
  [string]$Action = "install"
)

$ErrorActionPreference = "Stop"
$scriptDir = [System.IO.Path]::GetFullPath((Split-Path -Parent $MyInvocation.MyCommand.Path))
$root = [System.IO.Path]::GetFullPath((Split-Path -Parent $scriptDir))
$startupFolder = [System.Environment]::GetFolderPath("Startup")
$shortcutPath = Join-Path $startupFolder "woche.lnk"
$launcherPath = Join-Path $scriptDir "start-hidden.vbs"

function Get-WocheShortcut {
  $wscript = Join-Path $env:WINDIR "System32\wscript.exe"
  $shell = New-Object -ComObject WScript.Shell
  $shortcut = $shell.CreateShortcut($shortcutPath)
  $shortcut.TargetPath = $wscript
  $shortcut.Arguments = '"' + $launcherPath + '"'
  $shortcut.WorkingDirectory = $root
  $shortcut.WindowStyle = 7
  $shortcut.Description = "woche. - Wochen-Tracker beim Anmelden starten"
  $iconPath = Join-Path $root "woche.ico"
  if (Test-Path $iconPath) {
    $shortcut.IconLocation = "$iconPath,0"
  }
  return $shortcut
}

if ($Action -eq "install") {
  if (-not (Test-Path $launcherPath)) {
    throw "start-hidden.vbs wurde nicht gefunden."
  }

  $shortcut = Get-WocheShortcut
  $shortcut.Save()
  Write-Host ""
  Write-Host "  Autostart eingerichtet." -ForegroundColor Green
  Write-Host "  woche. startet ab der naechsten Windows-Anmeldung automatisch."
  Write-Host "  Verknuepfung: $shortcutPath"
  Write-Host ""
  exit 0
}

if ($Action -eq "remove") {
  if (Test-Path $shortcutPath) {
    Remove-Item -LiteralPath $shortcutPath -Force
    Write-Host ""
    Write-Host "  Autostart entfernt." -ForegroundColor Green
    Write-Host ""
  } else {
    Write-Host ""
    Write-Host "  Es war kein woche. Autostart eingerichtet." -ForegroundColor DarkGray
    Write-Host ""
  }
  exit 0
}

Write-Host ""
if (Test-Path $shortcutPath) {
  $shell = New-Object -ComObject WScript.Shell
  $shortcut = $shell.CreateShortcut($shortcutPath)
  Write-Host "  Autostart: aktiv" -ForegroundColor Green
  Write-Host "  Ziel:      $($shortcut.TargetPath)"
  Write-Host "  Aufruf:    $($shortcut.Arguments)"
  Write-Host "  Ordner:    $($shortcut.WorkingDirectory)"
} else {
  Write-Host "  Autostart: nicht eingerichtet" -ForegroundColor DarkGray
}
Write-Host ""
