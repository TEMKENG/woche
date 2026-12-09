<#
  Richtet den festen Android-Signaturschlüssel für woche. ein.

  - Erzeugt einmalig einen Keystore AUSSERHALB des Repos
    (Standard: %USERPROFILE%\.woche-signing\woche-android.keystore).
  - Fragt das Passwort ab (wird nirgends gespeichert oder ausgegeben).
  - Setzt die vier GitHub-Secrets, die .github/workflows/release.yml liest.

  Ab dem nächsten Release sind alle APKs mit demselben Schlüssel signiert und
  lassen sich über die installierte App installieren (Daten bleiben erhalten).
  Keystore und Passwort sicher sichern: Ohne sie lässt sich keine installierte
  App mehr aktualisieren.

  Aufruf (im Repo-Ordner):  powershell -ExecutionPolicy Bypass -File scripts\android-keystore-einrichten.ps1
#>
param(
  [string]$KeystorePath = (Join-Path $env:USERPROFILE ".woche-signing\woche-android.keystore"),
  [string]$Alias = "woche",
  [string]$Repo = "TEMKENG/woche"
)

$ErrorActionPreference = "Stop"

foreach ($tool in @("keytool", "gh")) {
  if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
    throw "$tool wurde nicht gefunden. Bitte installieren (keytool kommt mit dem JDK)."
  }
}

gh auth status *> $null
if ($LASTEXITCODE -ne 0) { throw "GitHub CLI ist nicht angemeldet. Bitte zuerst 'gh auth login' ausführen." }

function ConvertFrom-Secure([Security.SecureString]$secure) {
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}

$exists = Test-Path $KeystorePath
if ($exists) {
  Write-Host "Vorhandener Keystore wird verwendet: $KeystorePath"
  $password = ConvertFrom-Secure (Read-Host "Keystore-Passwort" -AsSecureString)
} else {
  Write-Host "Neuer Keystore wird angelegt: $KeystorePath"
  $password = ConvertFrom-Secure (Read-Host "Neues Keystore-Passwort (mind. 8 Zeichen)" -AsSecureString)
  $repeat = ConvertFrom-Secure (Read-Host "Passwort wiederholen" -AsSecureString)
  if ($password -ne $repeat) { throw "Die Passwörter stimmen nicht überein." }
  if ($password.Length -lt 8) { throw "Das Passwort muss mindestens 8 Zeichen haben." }
  New-Item -ItemType Directory -Force (Split-Path $KeystorePath) | Out-Null
}

$env:WOCHE_KS_PASS = $password
try {
  if (-not $exists) {
    # PKCS12: Schlüssel- und Keystore-Passwort sind identisch.
    keytool -genkeypair -keystore $KeystorePath -storetype PKCS12 -alias $Alias `
      -keyalg RSA -keysize 4096 -validity 10000 `
      -storepass:env WOCHE_KS_PASS -keypass:env WOCHE_KS_PASS `
      -dname "CN=woche, O=TEMKENG, C=DE"
    if ($LASTEXITCODE -ne 0) { throw "keytool konnte den Keystore nicht anlegen." }
  }

  # Prüfen, ob Passwort und Alias passen.
  keytool -list -keystore $KeystorePath -storepass:env WOCHE_KS_PASS -alias $Alias *> $null
  if ($LASTEXITCODE -ne 0) { throw "Passwort oder Alias passen nicht zum Keystore." }

  $base64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($KeystorePath))
  $secrets = [ordered]@{
    ANDROID_KEYSTORE_BASE64   = $base64
    ANDROID_KEYSTORE_PASSWORD = $password
    ANDROID_KEY_ALIAS         = $Alias
    ANDROID_KEY_PASSWORD      = $password
  }
  foreach ($name in $secrets.Keys) {
    # Über stdin übergeben, damit der Wert nicht in der Befehlszeile steht.
    $secrets[$name] | gh secret set $name --repo $Repo
    if ($LASTEXITCODE -ne 0) { throw "Secret $name konnte nicht gesetzt werden." }
  }
} finally {
  Remove-Item Env:WOCHE_KS_PASS -ErrorAction SilentlyContinue
  $password = $null
}

Write-Host ""
Write-Host "Fertig. Die vier ANDROID_*-Secrets sind in $Repo gesetzt."
Write-Host "Keystore sichern (z. B. Passwortmanager + Backup): $KeystorePath"
Write-Host "Geräte mit älterer APK einmal neu installieren (vorher Daten exportieren); danach laufen Updates ohne Neuinstallation."
