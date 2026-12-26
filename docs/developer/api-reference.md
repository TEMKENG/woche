# Lokale Server-API (`windows/serve.ps1`)

`windows/serve.ps1` ist ein minimaler, single-threaded HTTP/1.1-Server in Windows PowerShell 5.1+ (`.NET TcpListener`), der ausschließlich an `127.0.0.1` (Standardport `4173`, Ausweichbereich `4173..4192`) bindet.

---

## Endpunkte

| Methode & Pfad | Zweck & Verhalten |
|---|---|
| `GET /`, `GET /<asset>`, `HEAD …` | Liefert ausschließlich freigegebene Dateien aus der statischen Whitelist (`index.html`, `styles.css`, `favicon.svg`, `woche.ico`, `js/<modul>.js`). Alles andere liefert `404`. |
| `GET /__health` | Lebenszeichen (`200`, `{"app":"woche","ok":true,"build":"<16 hex>"}`), damit ein zweiter Start über `windows/start.bat` den laufenden Server erkennt. `build` ist der Fingerabdruck (SHA-256, 16 Zeichen) des `windows/serve.ps1`, mit dem der Server gestartet wurde. Weicht er vom `windows/serve.ps1` auf der Platte ab oder fehlt er (ältere Version), beendet der neue Start den alten Server über `/__shutdown` und übernimmt denselben Port. |
| `POST /__shutdown` | Beendet den lokalen Server sauber. Erfordert `Origin: http://127.0.0.1:<Port>`, `X-Woche-Shutdown: 1` und `Sec-Fetch-Site: same-origin` (sonst `403`). |
| `GET /api/state` | Liefert die gemeinsame Datei `%LOCALAPPDATA%\woche\state.json` samt starkem SHA-256-`ETag`. Unterstützt `If-None-Match` → `304 Not Modified`. Existiert keine Datei, antwortet der Server mit `200`, Body `null` und `ETag: "empty"`. |
| `PUT /api/state` | Schreibt `state.json` atomisch (`state.json.tmp` → `File.Replace`) und legt zuvor max. alle 10 Minuten ein Backup an. Liefert `200` mit neuem `ETag` oder `412 Precondition Failed` samt aktuellem Stand und aktuellem `ETag`. |
| `GET /api/backups` | Listet vorhandene Sicherungen unter `%LOCALAPPDATA%\woche\backups\` (Name, Zeitpunkt, Größe). |
| `GET /api/backups/<name>` | Liefert den JSON-Inhalt einer einzelnen Sicherungsdatei (strikte Dateinamen-Prüfung gegen Path Traversal). |

Ist `WOCHE_SHARED_STATE=off` gesetzt, liefern alle `/api/*`-Routen `404`.

---

## Validierung & Fehlercodes von `/api/state`

| Statuscode | Ursache |
|---|---|
| `200 OK` | Gelesen oder atomisch gespeichert (inkl. `ETag`) |
| `304 Not Modified` | `If-None-Match` entspricht dem aktuellen `ETag` |
| `400 Bad Request` | Kein gültiges JSON oder ungültiges `woche.`-Dokument (`tasks` fehlt / kein Array, `sessions`/`ideas` ungültig, `version !== 1`) |
| `403 Forbidden` | Fehlender oder ungültiger `X-Woche-Client`-Header, fremder `Origin` oder fremdes `Sec-Fetch-Site` |
| `404 Not Found` | Nicht auf Whitelist, Datei nicht vorhanden oder `WOCHE_SHARED_STATE=off` |
| `405 Method Not Allowed` | Nicht erlaubte HTTP-Methode |
| `411 Length Required` | `Content-Length` fehlt bei `PUT` |
| `412 Precondition Failed` | `If-Match` veraltet; Antwort-Body enthält den aktuellen Stand der Datei + aktuellen `ETag` |
| `413 Payload Too Large` | Request-Body größer als **10 MB** (`$maxBodyBytes`) |
| `415 Unsupported Media Type` | `Content-Type` ist nicht `application/json` |
| `421 Misdirected Request` | Fremder `Host`-Header (z. B. `localhost` oder externe Domain → Schutz gegen DNS-Rebinding) |
| `428 Precondition Required` | `If-Match`-Header fehlt bei `PUT /api/state` |

---

## Sicherheitsmodell

- **Loopback-only & Host-Prüfung:** Bindet ausschließlich an `127.0.0.1` und prüft den `Host`-Header exakt gegen `127.0.0.1:<selectedPort>` (sonst `421`).
- **CSRF- & Cross-Origin-Schutz:** Alle `/api`-Aufrufe verlangen `X-Woche-Client: 1` (fremde Webseiten müssten dafür einen CORS-Preflight senden, den der Server immer ablehnt) sowie passenden `Origin` (bei `PUT` Pflicht) und `Sec-Fetch-Site: same-origin`.
- **Sicherheitsheader auf Antworten:** `Content-Security-Policy` (`default-src 'self'`, `script-src 'self'`, `connect-src 'self'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`.
- **Datei-Whitelist & Path-Traversal-Schutz:** Statische Auslieferung erlaubt nur explizit gelistete Dateien (`$allowedModules` in `windows/serve.ps1`, Zeile 462) und prüft den kanonischen Pfad gegen `$rootPrefix`.
- **Lazy-Loading des JSON-Serializers:** `System.Web.Extensions` (`JavaScriptSerializer`) wird erst beim ersten `/api`-Aufruf geladen, damit der Serverstart auf kalten CI-Runnern schnell bleibt.
- **Schutzgrenze:** Das Modell schützt vor fremden Webseiten im Browser, nicht vor anderen Programmen unter demselben Windows-Benutzerkonto (diese könnten `%LOCALAPPDATA%\woche\state.json` ohnehin direkt im Dateisystem lesen).

---

**Weiterlesen:** [Testing & CI/CD](testing-and-ci.md)
