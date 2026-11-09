# Tests für woche.

Die Tests ändern keinen App-Code. Sie starten `serve.ps1` auf Port 4321 und steuern die App mit Playwright im installierten Edge.

## Einrichten

```powershell
python -m venv .venv
.venv\Scripts\pip install -r tests\requirements.txt
```

Der Browser muss nicht heruntergeladen werden. Die Tests nutzen das installierte Edge. Mit `$env:WOCHE_BROWSER = "chrome"` läuft Chrome.

## Ausführen

```powershell
cd tests
..\.venv\Scripts\python -m pytest          # Testsuite, ca. 2 Minuten
..\.venv\Scripts\python audit.py           # axe, Performance mit 1 Jahr Daten, Screenshots -> reports/
```

JavaScript lint und Secret Scan benötigen Node.js. Im Projektstamm einmalig `npm ci`, danach:

```powershell
npm run lint
npm run secret-scan
```

`npm run secret-scan` prüft Textquellen lokal und im CI. GitHub Secret Scanning ist für dieses private Repository laut GitHub-Tarif derzeit nicht verfügbar.

Der GitHub-Actions-Workflow führt auf Pull Requests ESLint, Secret Scan, PSScriptAnalyzer sowie die Python-/Playwright-Suite auf Windows aus. Er läuft nicht bei reinen Report- oder Screenshot-Änderungen.

## xfail = belegter Befund

Tests mit `@pytest.mark.xfail(strict=True, raises=AssertionError, reason="Bxx: …")` beschreiben das **gewünschte** Verhalten. Im Moment schlagen sie fehl, und jeder belegt einen Befund aus [BERICHT.md](BERICHT.md). Ist ein Befund behoben, meldet pytest `XPASS` als Fehler. Dann die Markierung entfernen, damit der Test als normaler Regressionstest weiterläuft.

Der native Playwright-Pointer-Drag ist separat als `xfail` dokumentiert, weil die Automatisierung im Edge keine nativen HTML5-Drag-Events auslöst. Ein zusätzlicher Test dispatcht die Drag-Events und prüft die Handler; das ersetzt keinen manuellen Maus-/Touch-Test.
