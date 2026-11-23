param(
  [switch]$NoBrowser,
  [int]$Port = 4173
)

$ErrorActionPreference = "Stop"
$root = [System.IO.Path]::GetFullPath((Split-Path -Parent $MyInvocation.MyCommand.Path))
$url = "http://127.0.0.1:$Port/"

function Test-ExistingWocheServer {
  try {
    $response = Invoke-WebRequest -Uri "http://127.0.0.1:$Port/__health" -UseBasicParsing -TimeoutSec 1
    if ($response.StatusCode -eq 200 -and $response.Content -match '"app"\s*:\s*"woche"') {
      return $true
    }
  } catch {
    # Older woche. versions do not have /__health yet.
  }

  try {
    $response = Invoke-WebRequest -Uri "http://127.0.0.1:$Port/" -UseBasicParsing -TimeoutSec 1
    return $response.StatusCode -eq 200 -and $response.Content -match '<title>\s*woche\.'
  } catch {
    return $false
  }
}

# If woche. is already running (for example from Windows autostart), only
# bring the existing window/app to the foreground instead of creating a
# second server on another origin.
if (Test-ExistingWocheServer) {
  if (-not $NoBrowser) {
    try { Start-Process $url } catch { }
  }
  exit 0
}

$listener = $null
$selectedPort = 0

for ($candidate = $Port; $candidate -lt ($Port + 20); $candidate++) {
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
    [byte[]]$Body
  )

  $header = "HTTP/1.1 $StatusCode $StatusText`r`n" +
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
    $reader = $null

    try {
      $stream = $client.GetStream()
      $reader = [System.IO.StreamReader]::new($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
      $requestLine = $reader.ReadLine()

      if ([string]::IsNullOrWhiteSpace($requestLine)) {
        continue
      }

      $headers = @{}
      while ($true) {
        $line = $reader.ReadLine()
        if ($null -eq $line -or $line -eq "") { break }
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
        $body = [System.Text.Encoding]::UTF8.GetBytes('{"app":"woche","ok":true}')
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

      if ($method -ne "GET" -and $method -ne "HEAD") {
        $body = [System.Text.Encoding]::UTF8.GetBytes("Method not allowed")
        Send-HttpResponse -Stream $stream -Method $method -StatusCode 405 -StatusText "Method Not Allowed" -ContentType "text/plain; charset=utf-8" -Body $body
        continue
      }

      $decodedPath = [System.Uri]::UnescapeDataString($pathOnly)
      $relativePath = $decodedPath.TrimStart("/").Replace("/", [System.IO.Path]::DirectorySeparatorChar)
      $allowedStaticFiles = @("index.html", "app.js", "date-utils.js", "state-model.js", "utils.js", "insights.js", "time-entries.js", "quick-entry.js", "day-clock.js", "leftover-triage.js", "recurrence.js", "calendar.js", "free-time.js", "focus-policy.js", "ideas.js", "deadline.js", "sync-merge.js", "styles.css", "favicon.svg", "woche.ico")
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
      if ($reader) { $reader.Dispose() }
      if ($stream) { $stream.Dispose() }
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
  Write-Host "woche. Server beendet." -ForegroundColor Green
}
