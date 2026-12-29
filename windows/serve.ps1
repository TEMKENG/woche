<#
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
#>
param(
  [switch]$NoBrowser,
  [int]$Port = 4173
)

$ErrorActionPreference = "Stop"
$root = [System.IO.Path]::GetFullPath((Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)))
$url = "http://127.0.0.1:$Port/"

# The build of this server: a fingerprint of serve.ps1 itself. The script holds
# the file whitelist, so a server started from an older serve.ps1 may refuse
# modules the current app needs (a new js/*.js answers 404 and the whole app
# fails to start). /__health reports the build, so a new start can tell.
# Computed via .NET SHA256 instead of Get-FileHash: when powershell.exe (5.1)
# inherits PSModulePath from pwsh (7+), auto-loading Microsoft.PowerShell.Utility.psm1
# for Get-FileHash fails with CouldNotAutoloadMatchingModule.
$buildSha = [System.Security.Cryptography.SHA256]::Create()
try {
  $scriptBytes = [System.IO.File]::ReadAllBytes($MyInvocation.MyCommand.Path)
  $serverBuild = [System.BitConverter]::ToString($buildSha.ComputeHash($scriptBytes)).Replace("-", "").Substring(0, 16).ToLowerInvariant()
} finally {
  $buildSha.Dispose()
}

function Test-PortInUse {
  $client = [System.Net.Sockets.TcpClient]::new()
  try {
    $connect = $client.BeginConnect("127.0.0.1", $Port, $null, $null)
    return $connect.AsyncWaitHandle.WaitOne(300) -and $client.Connected
  } catch {
    return $false
  } finally {
    $client.Close()
  }
}

# Returns $null (no woche. on this port) or @{ Build = <build or $null for versions without one> }.
function Get-ExistingWocheServer {
  if (-not (Test-PortInUse)) { return $null }
  try {
    $response = Invoke-WebRequest -Uri "http://127.0.0.1:$Port/__health" -UseBasicParsing -TimeoutSec 1
    if ($response.StatusCode -eq 200 -and $response.Content -match '"app"\s*:\s*"woche"') {
      $build = $null
      if ($response.Content -match '"build"\s*:\s*"([0-9a-f]+)"') { $build = $Matches[1] }
      return @{ Build = $build }
    }
  } catch {
    # Older woche. versions do not have /__health yet.
  }

  try {
    $response = Invoke-WebRequest -Uri "http://127.0.0.1:$Port/" -UseBasicParsing -TimeoutSec 1
    if ($response.StatusCode -eq 200 -and $response.Content -match '<title>\s*woche\.') {
      return @{ Build = $null }
    }
  } catch { }
  return $null
}

# Asks a running woche. server to stop (same request as beenden.ps1) and waits
# until the port is free. Open tabs only lose the connection for a moment:
# they keep everything in localStorage and push again once the new server runs.
function Stop-ExistingWocheServer {
  try {
    Invoke-WebRequest -Uri "http://127.0.0.1:$Port/__shutdown" -Method Post -UseBasicParsing -TimeoutSec 2 `
      -Headers @{ "X-Woche-Shutdown" = "1"; "Origin" = "http://127.0.0.1:$Port" } | Out-Null
  } catch {
    # The server closes the socket as it shuts down; that may surface as an error.
  }
  for ($attempt = 0; $attempt -lt 40; $attempt++) {
    if (-not (Test-PortInUse)) { return $true }
    Start-Sleep -Milliseconds 250
  }
  return $false
}

# If woche. is already running (for example from Windows autostart), only
# bring the existing window/app to the foreground instead of creating a
# second server on another origin. A server from an older serve.ps1 is
# restarted first, so it cannot serve a mix of old whitelist and new app.
$restartedServer = $false
$existing = Get-ExistingWocheServer
if ($existing) {
  $outdated = $existing.Build -ne $serverBuild
  if ($outdated -and (Stop-ExistingWocheServer)) {
    $restartedServer = $true
    Write-Host "woche.: Ein aelterer Server lief noch und wurde neu gestartet." -ForegroundColor Yellow
  } else {
    if ($outdated) {
      Write-Host "woche.: Ein aelterer Server laeuft und liess sich nicht beenden. Bitte beenden.bat ausfuehren." -ForegroundColor Yellow
    }
    if (-not $NoBrowser) {
      try { Start-Process $url } catch { }
    }
    exit 0
  }
}

$listener = $null
$selectedPort = 0

# After a restart the old socket may need a moment to release the port. Wait
# for it rather than moving to the next port: another port is another origin,
# and browser-local settings are tied to the origin.
if ($restartedServer) {
  for ($attempt = 0; $attempt -lt 20 -and -not $listener; $attempt++) {
    try {
      $candidateListener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)
      $candidateListener.Start()
      $listener = $candidateListener
      $selectedPort = $Port
    } catch {
      Start-Sleep -Milliseconds 250
    }
  }
}

for ($candidate = $Port; -not $listener -and $candidate -lt ($Port + 20); $candidate++) {
  try {
    $candidateListener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $candidate)
    $candidateListener.Start()
    $listener = $candidateListener
    $selectedPort = $candidate
    break
  } catch {
    if ($candidateListener) {
      try { $candidateListener.Stop() } catch { }
    }
  }
}

if (-not $listener) {
  Write-Host "woche. konnte keinen freien Port finden." -ForegroundColor Red
  exit 1
}

$url = "http://127.0.0.1:$selectedPort/"
$expectedHost = "127.0.0.1:$selectedPort"
$expectedOrigin = "http://$expectedHost"

# --------------------------------------------------------------------------
# Shared local state (Stufe 2): one JSON file for every browser and profile on
# this computer, so the data no longer depend on the browser or the port.
# WOCHE_DATA_DIR moves it (tests use a temporary folder); WOCHE_SHARED_STATE=off
# switches the API off, then every browser keeps only its own localStorage.
# --------------------------------------------------------------------------
$sharedStateEnabled = $env:WOCHE_SHARED_STATE -ne "off"
$dataDir = if ($env:WOCHE_DATA_DIR) { $env:WOCHE_DATA_DIR } else { Join-Path $env:LOCALAPPDATA "woche" }
$stateFile = Join-Path $dataDir "state.json"
$backupDir = Join-Path $dataDir "backups"
$maxBodyBytes = 10MB
$maxBackups = 30
$backupIntervalSeconds = 600
if ($env:WOCHE_BACKUP_INTERVAL_SECONDS -match '^\d+$') { $backupIntervalSeconds = [int]$env:WOCHE_BACKUP_INTERVAL_SECONDS }
# The JSON serializer is loaded on first use of the API, so a plain start
# (and every test server with the API off) stays as fast as before.
$script:jsonSerializer = $null
function Get-JsonSerializer {
  if (-not $script:jsonSerializer) {
    Add-Type -AssemblyName System.Web.Extensions
    $serializer = New-Object System.Web.Script.Serialization.JavaScriptSerializer
    $serializer.MaxJsonLength = [int]::MaxValue
    $serializer.RecursionLimit = 256
    $script:jsonSerializer = $serializer
  }
  return $script:jsonSerializer
}

function Get-BytesETag {
  param([byte[]]$Bytes)
  $sha = [System.Security.Cryptography.SHA256]::Create()
  try {
    $hash = [System.BitConverter]::ToString($sha.ComputeHash($Bytes)).Replace("-", "").ToLowerInvariant()
  } finally {
    $sha.Dispose()
  }
  return '"' + $hash.Substring(0, 32) + '"'
}

function Get-StateSnapshot {
  if (-not [System.IO.File]::Exists($stateFile)) {
    return @{ Bytes = [System.Text.Encoding]::UTF8.GetBytes("null"); ETag = '"empty"'; Exists = $false }
  }
  $bytes = [System.IO.File]::ReadAllBytes($stateFile)
  return @{ Bytes = $bytes; ETag = (Get-BytesETag $bytes); Exists = $true }
}

function Test-StateDocument {
  param([byte[]]$Bytes)
  try {
    $parsed = (Get-JsonSerializer).DeserializeObject([System.Text.Encoding]::UTF8.GetString($Bytes))
  } catch {
    return "Kein gueltiges JSON."
  }
  if ($parsed -isnot [System.Collections.Generic.Dictionary[string, object]]) { return "Kein woche.-Datenobjekt." }
  if (-not $parsed.ContainsKey("tasks") -or $parsed["tasks"] -isnot [object[]]) { return "Keine gueltige Aufgabenliste." }
  foreach ($list in @("sessions", "ideas", "categoryDefinitions")) {
    if ($parsed.ContainsKey($list) -and $parsed[$list] -isnot [object[]]) { return "Ungueltige Liste: $list." }
  }
  if ($parsed.ContainsKey("version") -and "$($parsed["version"])" -ne "1") { return "Version wird nicht unterstuetzt." }
  return $null
}

function Save-Backup {
  param([switch]$Force, [string]$Label = "state")
  if (-not [System.IO.File]::Exists($stateFile)) { return }
  [System.IO.Directory]::CreateDirectory($backupDir) | Out-Null
  $existing = @(Get-ChildItem -LiteralPath $backupDir -Filter "state-*.json" | Sort-Object LastWriteTimeUtc -Descending)
  if (-not $Force -and $existing.Count -gt 0) {
    $age = ([DateTime]::UtcNow - $existing[0].LastWriteTimeUtc).TotalSeconds
    if ($age -lt $backupIntervalSeconds) { return }
  }
  $name = "$Label-" + [DateTime]::Now.ToString("yyyyMMdd-HHmmss-fff") + ".json"
  [System.IO.File]::Copy($stateFile, (Join-Path $backupDir $name), $true)
  $all = @(Get-ChildItem -LiteralPath $backupDir -Filter "*.json" | Sort-Object LastWriteTimeUtc -Descending)
  if ($all.Count -gt $maxBackups) {
    $all | Select-Object -Skip $maxBackups | ForEach-Object { Remove-Item -LiteralPath $_.FullName -Force }
  }
}

function Write-StateAtomically {
  param([byte[]]$Bytes)
  [System.IO.Directory]::CreateDirectory($dataDir) | Out-Null
  $temp = "$stateFile.tmp"
  [System.IO.File]::WriteAllBytes($temp, $Bytes)
  if ([System.IO.File]::Exists($stateFile)) {
    [System.IO.File]::Replace($temp, $stateFile, [NullString]::Value)
  } else {
    [System.IO.File]::Move($temp, $stateFile)
  }
}

function Send-Json {
  param([System.IO.Stream]$Stream, [string]$Method, [int]$StatusCode, [string]$StatusText, [string]$Text, [hashtable]$Headers = @{})
  Send-HttpResponse -Stream $Stream -Method $Method -StatusCode $StatusCode -StatusText $StatusText -ContentType "application/json; charset=utf-8" -Body ([System.Text.Encoding]::UTF8.GetBytes($Text)) -Headers $Headers
}

function Send-ApiError {
  param([System.IO.Stream]$Stream, [string]$Method, [int]$StatusCode, [string]$StatusText, [string]$Message)
  Send-Json -Stream $Stream -Method $Method -StatusCode $StatusCode -StatusText $StatusText -Text ((Get-JsonSerializer).Serialize(@{ error = $Message }))
}

# Reads the request line and headers byte by byte (bounded), so a request
# body that follows can be read exactly by its Content-Length.
function Read-RequestHead {
  param([System.IO.Stream]$Stream)
  $buffer = New-Object System.Collections.Generic.List[byte]
  $one = New-Object byte[] 1
  while ($buffer.Count -lt 16384) {
    $read = $Stream.Read($one, 0, 1)
    if ($read -le 0) { return $null }
    $buffer.Add($one[0])
    $count = $buffer.Count
    if ($count -ge 4 -and $buffer[$count - 1] -eq 10 -and $buffer[$count - 2] -eq 13 -and $buffer[$count - 3] -eq 10 -and $buffer[$count - 4] -eq 13) {
      return [System.Text.Encoding]::ASCII.GetString($buffer.ToArray())
    }
  }
  return $null
}

function Read-RequestBody {
  param([System.IO.Stream]$Stream, [int]$Length)
  $body = New-Object byte[] $Length
  $offset = 0
  while ($offset -lt $Length) {
    $read = $Stream.Read($body, $offset, $Length - $offset)
    if ($read -le 0) { throw "Request body ended early" }
    $offset += $read
  }
  return ,$body
}

function Invoke-StateApi {
  param([System.IO.Stream]$Stream, [string]$Method, [string]$Path, [hashtable]$Headers, [byte[]]$Body)

  if (-not $sharedStateEnabled) {
    Send-ApiError $Stream $Method 404 "Not Found" "Gemeinsamer Speicher ist ausgeschaltet."
    return
  }
  # Only the app itself: same origin, own header. A foreign page cannot send
  # the header without a CORS preflight, which this server never answers.
  $origin = $Headers["origin"]
  $fetchSite = $Headers["sec-fetch-site"]
  $isWrite = $Method -eq "PUT"
  if ($Headers["x-woche-client"] -cne "1" -or ($origin -and $origin -cne $expectedOrigin) -or ($isWrite -and $origin -cne $expectedOrigin) -or ($fetchSite -and $fetchSite -cne "same-origin")) {
    Send-ApiError $Stream $Method 403 "Forbidden" "Nur die App selbst darf den gemeinsamen Speicher nutzen."
    return
  }

  if ($Path -eq "/api/state" -and ($Method -eq "GET" -or $Method -eq "HEAD")) {
    $snapshot = Get-StateSnapshot
    if ($Headers["if-none-match"] -ceq $snapshot.ETag) {
      Send-HttpResponse -Stream $Stream -Method $Method -StatusCode 304 -StatusText "Not Modified" -ContentType "application/json; charset=utf-8" -Body (New-Object byte[] 0) -Headers @{ "ETag" = $snapshot.ETag }
      return
    }
    Send-HttpResponse -Stream $Stream -Method $Method -StatusCode 200 -StatusText "OK" -ContentType "application/json; charset=utf-8" -Body $snapshot.Bytes -Headers @{ "ETag" = $snapshot.ETag }
    return
  }

  if ($Path -eq "/api/state" -and $Method -eq "PUT") {
    $contentType = "$($Headers["content-type"])"
    if (-not $contentType.ToLowerInvariant().StartsWith("application/json")) {
      Send-ApiError $Stream $Method 415 "Unsupported Media Type" "Erwartet wird application/json."
      return
    }
    $lengthText = $Headers["content-length"]
    if ($lengthText -notmatch '^\d{1,9}$') {
      Send-ApiError $Stream $Method 411 "Length Required" "Content-Length fehlt."
      return
    }
    $length = [int]$lengthText
    if ($length -gt $maxBodyBytes) {
      Send-ApiError $Stream $Method 413 "Payload Too Large" "Der Datenbestand ist groesser als 10 MB."
      return
    }
    $ifMatch = $Headers["if-match"]
    if (-not $ifMatch) {
      Send-ApiError $Stream $Method 428 "Precondition Required" "If-Match fehlt."
      return
    }
    $body = $Body
    if ($body.Length -ne $length) {
      Send-ApiError $Stream $Method 400 "Bad Request" "Unvollstaendiger Request-Body."
      return
    }
    $snapshot = Get-StateSnapshot
    if ($ifMatch -cne $snapshot.ETag) {
      # Someone else wrote first: the client merges this version and tries again.
      Send-HttpResponse -Stream $Stream -Method $Method -StatusCode 412 -StatusText "Precondition Failed" -ContentType "application/json; charset=utf-8" -Body $snapshot.Bytes -Headers @{ "ETag" = $snapshot.ETag }
      return
    }
    $problem = Test-StateDocument $body
    if ($problem) {
      Send-ApiError $Stream $Method 400 "Bad Request" $problem
      return
    }
    if ($snapshot.Exists) {
      if (Test-StateDocument $snapshot.Bytes) { Save-Backup -Force -Label "corrupt" } else { Save-Backup }
    }
    Write-StateAtomically $body
    $etag = Get-BytesETag $body
    Send-Json -Stream $Stream -Method $Method -StatusCode 200 -StatusText "OK" -Text '{"ok":true}' -Headers @{ "ETag" = $etag }
    return
  }

  if ($Path -eq "/api/backups" -and $Method -eq "GET") {
    # Plain .NET types only: the serializer chokes on PowerShell wrapper objects.
    $items = New-Object System.Collections.Generic.List[object]
    if ([System.IO.Directory]::Exists($backupDir)) {
      foreach ($file in @(Get-ChildItem -LiteralPath $backupDir -Filter "*.json" | Sort-Object LastWriteTimeUtc -Descending)) {
        $entry = New-Object "System.Collections.Generic.Dictionary[string,object]"
        $entry["name"] = [string]$file.Name
        $entry["size"] = [long]$file.Length
        $entry["savedAt"] = [string]$file.LastWriteTimeUtc.ToString("o")
        $items.Add($entry)
      }
    }
    $listing = New-Object "System.Collections.Generic.Dictionary[string,object]"
    $listing["backups"] = $items.ToArray()
    $listing["file"] = [string]$stateFile
    Send-Json -Stream $Stream -Method $Method -StatusCode 200 -StatusText "OK" -Text ((Get-JsonSerializer).Serialize($listing))
    return
  }

  if ($Path -match '^/api/backups/((state|corrupt)-\d{8}-\d{6}-\d{3}\.json)$' -and $Method -eq "GET") {
    $file = Join-Path $backupDir $Matches[1]
    if (-not [System.IO.File]::Exists($file)) {
      Send-ApiError $Stream $Method 404 "Not Found" "Diese Sicherung gibt es nicht."
      return
    }
    Send-HttpResponse -Stream $Stream -Method $Method -StatusCode 200 -StatusText "OK" -ContentType "application/json; charset=utf-8" -Body ([System.IO.File]::ReadAllBytes($file))
    return
  }

  Send-ApiError $Stream $Method 404 "Not Found" "Unbekannter Endpunkt."
}

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "text/javascript; charset=utf-8"
  ".mjs"  = "text/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".webp" = "image/webp"
  ".ico"  = "image/x-icon"
  ".woff" = "font/woff"
  ".woff2" = "font/woff2"
}

function Send-HttpResponse {
  param(
    [System.IO.Stream]$Stream,
    [string]$Method,
    [int]$StatusCode,
    [string]$StatusText,
    [string]$ContentType,
    [byte[]]$Body,
    [hashtable]$Headers = @{}
  )

  $extra = ""
  foreach ($key in $Headers.Keys) { $extra += "${key}: $($Headers[$key])`r`n" }
  $header = "HTTP/1.1 $StatusCode $StatusText`r`n" +
    $extra +
    "Content-Type: $ContentType`r`n" +
    "Content-Length: $($Body.Length)`r`n" +
    "Cache-Control: no-store, no-cache, must-revalidate`r`n" +
    "X-Content-Type-Options: nosniff`r`n" +
    "X-Frame-Options: DENY`r`n" +
    "Referrer-Policy: no-referrer`r`n" +
    "Permissions-Policy: camera=(), geolocation=(), microphone=()`r`n" +
    "Content-Security-Policy: default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'`r`n" +
    "Connection: close`r`n`r`n"

  $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
  $Stream.Write($headerBytes, 0, $headerBytes.Length)
  if ($Method -ne "HEAD") {
    $Stream.Write($Body, 0, $Body.Length)
  }
  $Stream.Flush()
}

Write-Host ""
Write-Host "  woche. laeuft unter $url" -ForegroundColor Green
if ($sharedStateEnabled) {
  Write-Host "  Daten (gemeinsam fuer alle Browser): $stateFile" -ForegroundColor DarkGray
}
if ($selectedPort -ne $Port) {
  Write-Host "  Hinweis: Port $Port war belegt. Die App laeuft auf einem anderen Port;" -ForegroundColor Yellow
  Write-Host "  dort beginnt der Browser mit einem getrennten lokalen Speicher." -ForegroundColor Yellow
}
Write-Host "  Zum Beenden Ctrl+C druecken (Browser-Tab danach schliessen)." -ForegroundColor DarkGray
Write-Host ""

if (-not $NoBrowser) {
  try { Start-Process $url } catch { }
}

$shutdownRequested = $false

try {
  while (-not $shutdownRequested) {
    # Pending() plus a short, interruptible sleep means Ctrl+C is handled
    # immediately instead of waiting inside a blocking AcceptTcpClient().
    if (-not $listener.Pending()) {
      Start-Sleep -Milliseconds 100
      continue
    }

    $client = $listener.AcceptTcpClient()
    $client.ReceiveTimeout = 5000
    $stream = $null

    try {
      $stream = $client.GetStream()
      $head = Read-RequestHead -Stream $stream
      if (-not $head) { continue }
      $headLines = $head.Split(@("`r`n"), [System.StringSplitOptions]::None)
      $requestLine = $headLines[0]

      if ([string]::IsNullOrWhiteSpace($requestLine)) {
        continue
      }

      $headers = @{}
      foreach ($line in ($headLines | Select-Object -Skip 1)) {
        if ($line -eq "") { continue }
        $separator = $line.IndexOf(":")
        if ($separator -gt 0) {
          $name = $line.Substring(0, $separator).Trim().ToLowerInvariant()
          $value = $line.Substring($separator + 1).Trim()
          $headers[$name] = $value
        }
      }

      $parts = $requestLine.Split(" ")
      if ($parts.Count -lt 2) { continue }

      $method = $parts[0].ToUpperInvariant()
      $target = $parts[1]
      # Read a bounded body before answering, so an early "no" does not reset
      # the connection while the client is still sending.
      $requestBody = New-Object byte[] 0
      $bodyLength = $headers["content-length"]
      if ($bodyLength -match '^\d{1,9}$' -and [int]$bodyLength -gt 0 -and [int]$bodyLength -le $maxBodyBytes) {
        $requestBody = Read-RequestBody -Stream $stream -Length ([int]$bodyLength)
      }
      if ($headers["host"] -cne $expectedHost) {
        $body = [System.Text.Encoding]::UTF8.GetBytes("Misdirected request")
        Send-HttpResponse -Stream $stream -Method $method -StatusCode 421 -StatusText "Misdirected Request" -ContentType "text/plain; charset=utf-8" -Body $body
        continue
      }

      $pathOnly = ($target -split "\?")[0]
      if ($pathOnly -eq "/" -or $pathOnly -eq "") {
        $pathOnly = "/index.html"
      }

      if ($pathOnly -eq "/__health") {
        $body = [System.Text.Encoding]::UTF8.GetBytes('{"app":"woche","ok":true,"build":"' + $serverBuild + '"}')
        Send-HttpResponse -Stream $stream -Method $method -StatusCode 200 -StatusText "OK" -ContentType "application/json; charset=utf-8" -Body $body
        continue
      }

      if ($pathOnly -eq "/__shutdown") {
        $shutdownHeader = $headers["x-woche-shutdown"]
        $origin = $headers["origin"]
        $fetchSite = $headers["sec-fetch-site"]
        if ($method -ne "POST" -or $shutdownHeader -cne "1" -or $origin -cne $expectedOrigin -or ($fetchSite -and $fetchSite -cne "same-origin")) {
          $body = [System.Text.Encoding]::UTF8.GetBytes("Forbidden")
          Send-HttpResponse -Stream $stream -Method $method -StatusCode 403 -StatusText "Forbidden" -ContentType "text/plain; charset=utf-8" -Body $body
          continue
        }

        $body = [System.Text.Encoding]::UTF8.GetBytes('{"ok":true}')
        Send-HttpResponse -Stream $stream -Method $method -StatusCode 200 -StatusText "OK" -ContentType "application/json; charset=utf-8" -Body $body
        $shutdownRequested = $true
        continue
      }

      if ($pathOnly -eq "/api" -or $pathOnly.StartsWith("/api/")) {
        Invoke-StateApi -Stream $stream -Method $method -Path $pathOnly -Headers $headers -Body $requestBody
        continue
      }

      if ($method -ne "GET" -and $method -ne "HEAD") {
        $body = [System.Text.Encoding]::UTF8.GetBytes("Method not allowed")
        Send-HttpResponse -Stream $stream -Method $method -StatusCode 405 -StatusText "Method Not Allowed" -ContentType "text/plain; charset=utf-8" -Body $body
        continue
      }

      $decodedPath = [System.Uri]::UnescapeDataString($pathOnly)
      $relativePath = $decodedPath.TrimStart("/").Replace("/", [System.IO.Path]::DirectorySeparatorChar)
      # Application code lives in js/; only these files are served from there.
      $allowedModules = @("app.js", "validation.js", "rich-editor.js", "icons.js", "date-utils.js", "schema-registry.js", "state-model.js", "utils.js", "insights.js", "time-entries.js", "quick-entry.js", "day-clock.js", "leftover-triage.js", "recurrence.js", "calendar.js", "free-time.js", "availability.js", "day-band.js", "ics-bridge.js", "focus-resonance.js", "week-plan.js", "focus-policy.js", "ideas.js", "goals.js", "goal-runway.js", "goal-dashboard.js", "goal-dashboard-view.js", "deadline.js", "sync-merge.js", "shared-store.js", "category-search.js", "plan-impact.js", "bow-wave.js", "rhythm-memory.js", "leporello.js", "boot-check.js", "release-check.js")
      $allowedStaticFiles = @("index.html", "styles.css", "favicon.svg", "woche.ico") + @($allowedModules | ForEach-Object { Join-Path "js" $_ })
      if ($relativePath -notin $allowedStaticFiles) {
        $body = [System.Text.Encoding]::UTF8.GetBytes("Not found")
        Send-HttpResponse -Stream $stream -Method $method -StatusCode 404 -StatusText "Not Found" -ContentType "text/plain; charset=utf-8" -Body $body
        continue
      }

      $fullPath = [System.IO.Path]::GetFullPath((Join-Path $root $relativePath))
      $rootPrefix = $root.TrimEnd([System.IO.Path]::DirectorySeparatorChar) + [System.IO.Path]::DirectorySeparatorChar

      if (-not $fullPath.StartsWith($rootPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
        $body = [System.Text.Encoding]::UTF8.GetBytes("Forbidden")
        Send-HttpResponse -Stream $stream -Method $method -StatusCode 403 -StatusText "Forbidden" -ContentType "text/plain; charset=utf-8" -Body $body
        continue
      }

      if ([System.IO.Directory]::Exists($fullPath)) {
        $fullPath = Join-Path $fullPath "index.html"
      }

      if (-not [System.IO.File]::Exists($fullPath)) {
        $body = [System.Text.Encoding]::UTF8.GetBytes("Not found")
        Send-HttpResponse -Stream $stream -Method $method -StatusCode 404 -StatusText "Not Found" -ContentType "text/plain; charset=utf-8" -Body $body
        continue
      }

      $extension = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
      $contentType = $mimeTypes[$extension]
      if (-not $contentType) { $contentType = "application/octet-stream" }
      $body = [System.IO.File]::ReadAllBytes($fullPath)
      Send-HttpResponse -Stream $stream -Method $method -StatusCode 200 -StatusText "OK" -ContentType $contentType -Body $body
    } catch {
      # A browser may close a request early; move on to the next one.
    } finally {
      if ($stream) { $stream.Dispose() }
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
  Write-Host "woche. Server beendet." -ForegroundColor Green
}
