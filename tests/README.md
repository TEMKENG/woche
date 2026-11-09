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

ESLint (braucht Node.js): `npx eslint@9 -c tests/eslint.config.mjs app.js`

## xfail = belegter Befund

Tests mit `@pytest.mark.xfail(strict=True, raises=AssertionError, reason="Bxx: …")` beschreiben das **gewünschte** Verhalten. Im Moment schlagen sie fehl, und jeder belegt einen Befund aus [BERICHT.md](BERICHT.md). Ist ein Befund behoben, meldet pytest `XPASS` als Fehler. Dann die Markierung entfernen, damit der Test als normaler Regressionstest weiterläuft.
