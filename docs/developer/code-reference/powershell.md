# PowerShell-Skript-Referenz

> Automatisch generiert aus `windows/serve.ps1` und `windows/autostart.ps1` durch `npm run docs:api`.

## `windows/serve.ps1`

```text
.SYNOPSIS
  Lokaler Loopback-HTTP-Server und Shared-State-Speicher fuer woche.

.DESCRIPTION
  Liefert die erlaubten statischen Frontend-Dateien (index.html, styles.css, Icons
  und explizit freigegebene ES-Module unter js/) auf 127.0.0.1 aus und stellt die
  lokale JSON-Synchronisierungs-API (/api/state, /api/backups) sowie /__health und
  /__shutdown mit strikter Origin-, Host- und Header-Pruefung bereit.

.PARAMETER NoBrowser
  Startet den Server ohne automatisch den Standardbrowser zu oeffnen.

.PARAMETER Port
  Bevorzugter Loopback-Port (Standard: 4173; weicht bei Belegung auf freie Ports aus).
```

**Definierte Funktionen (15):** `Test-PortInUse`, `Get-ExistingWocheServer`, `Stop-ExistingWocheServer`, `Get-JsonSerializer`, `Get-BytesETag`, `Get-StateSnapshot`, `Test-StateDocument`, `Save-Backup`, `Write-StateAtomically`, `Send-Json`, `Send-ApiError`, `Read-RequestHead`, `Read-RequestBody`, `Invoke-StateApi`, `Send-HttpResponse`

## `windows/autostart.ps1`

**Definierte Funktionen (1):** `Get-WocheShortcut`

