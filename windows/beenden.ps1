param(
  [int]$Port = 4173
)

$ErrorActionPreference = "SilentlyContinue"
$baseUrl = "http://127.0.0.1:$Port"
$stopped = $false

try {
  # The server only accepts a shutdown from its own origin (see serve.ps1).
  $response = Invoke-WebRequest -Uri "$baseUrl/__shutdown" -Method Post -Headers @{ "X-Woche-Shutdown" = "1"; "Origin" = $baseUrl } -UseBasicParsing -TimeoutSec 2
  if ($response.StatusCode -eq 200) { $stopped = $true }
} catch {
  # The server closes the socket as it shuts down, so this may throw even on success.
}

Start-Sleep -Milliseconds 350

if (-not $stopped) {
  try {
    $client = [System.Net.Sockets.TcpClient]::new()
    $connect = $client.BeginConnect("127.0.0.1", $Port, $null, $null)
    $connected = $connect.AsyncWaitHandle.WaitOne(350)
    if (-not $connected) {
      $stopped = $true
    }
    $client.Close()
  } catch {
    $stopped = $true
  }
}

Write-Host ""
if ($stopped) {
  Write-Host "  woche. wurde beendet." -ForegroundColor Green
  Write-Host "  Deine Daten bleiben gespeichert. Du kannst den Browser-Tab schliessen."
} else {
  Write-Host "  woche. war nicht erreichbar oder laeuft auf einem anderen Port." -ForegroundColor Yellow
  Write-Host "  Nutze in der App das Menue '...' > 'App beenden'."
}
Write-Host ""
