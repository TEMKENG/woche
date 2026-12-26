# Entwicklungsumgebung einrichten

Zum Starten reichen die eingecheckten Browserdateien. Nach Änderungen an `src/` erzeugt `npm run build` die Ausgabedateien neu. Die App benötigt zur Laufzeit weder Node.js noch eine Internetverbindung für Zod oder die Icons.

---

## Voraussetzungen

| Werkzeug | Zweck |
|---|---|
| **Windows + PowerShell 5.1** (oder PowerShell 7) | Ausführen des lokalen Servers `windows/serve.ps1` |
| **Microsoft Edge** (oder **Google Chrome**) | Browser-Tests über Playwright (kein separater Browser-Download nötig) |
| **Node.js** (empfohlen v20+; CI nutzt v26) | Frontend-Build, API-Referenz, ESLint (`npm run lint`) und Secretlint (`npm run secret-scan`) |
| **Python 3.12+** | `pytest`, Playwright, `audit.py`, `readme_screenshots.py` |

---

## Abhängigkeiten installieren

```powershell
# 1. Node-Werkzeuge und reproduzierbarer Build
npm ci
npm run build
npm run build:check

# 2. Python-Testumgebung
python -m venv .venv
.venv\Scripts\pip install -r tests\requirements.txt
```

### Dokumentation lokal prüfen

Im Projektordner mit demselben Python-Interpreter installieren und starten:

```powershell
python -m pip install -r requirements-docs.txt
npm run docs:api
python -m mkdocs build --strict
python -m mkdocs serve
```

Die Vorschau läuft unter [localhost:8000](http://127.0.0.1:8000/). Mit `Strg+C` beenden. Ist der Port belegt, `python -m mkdocs serve -a 127.0.0.1:8001` verwenden. Markdown wird automatisch neu geladen; nach Codeänderungen die Referenz erneut erzeugen.

### Weitere Werkzeuge

Optional für lokale PowerShell-Prüfung (entspricht dem CI-Schritt):

```powershell
Install-Module PSScriptAnalyzer -Scope CurrentUser -Force
```

---

## Lokalen Entwicklungsserver starten

```powershell
# Standardstart auf http://127.0.0.1:4173/ (öffnet Browser)
.\windows\start.bat

# Ohne Browserfenster oder auf anderem Port
powershell -NoProfile -ExecutionPolicy Bypass -File .\windows\serve.ps1 -Port 4173 -NoBrowser
```

### Relevante Umgebungsvariablen

| Variable | Standard | Wirkung |
|---|---|---|
| `WOCHE_DATA_DIR` | `%LOCALAPPDATA%\woche` | Verlegt den Ordner für `state.json` und `backups/` (ideal für isolierte Tests) |
| `WOCHE_SHARED_STATE` | aktiv (`on`) | Mit `off` wird die Zustands-API `/api/state` abgeschaltet (reiner `localStorage`-Betrieb) |
| `WOCHE_BACKUP_INTERVAL_SECONDS` | `600` | Mindestabstand zwischen zwei automatischen Sicherungen in Sekunden |
| `WOCHE_BROWSER` | `msedge` | Browser-Kanal für Playwright-Tests (`msedge`, `chrome` oder `chromium`) |
| `WOCHE_TEST_PORT` | automatisch | Testserver-Port in `tests/conftest.py`; bei Bedarf explizit setzen (nicht `4341` oder `4351` wählen) |

---

## Verfügbare Befehle

```powershell
# JavaScript-Linting (alle Module unter js/)
npm run lint

# Secret-Scan über alle Textquellen (*.js, *.mjs, *.html, *.css, *.ps1, *.py, *.md, *.json, *.yml, *.yaml)
npm run secret-scan

# PowerShell-Statikanalyse
Invoke-ScriptAnalyzer -Path ./windows/serve.ps1 -Severity Error -EnableExit

# Gesamte Testsuite (rund 520+ Tests)
python -m pytest tests -q

# Einzelne Testdatei
python -m pytest tests/test_plan_impact.py -q

# Barrierefreiheit (axe) & 1-Jahres-Performance-Audit -> tests/reports/
cd tests
..\.venv\Scripts\python audit.py

# Screenshots aus der laufenden App neu erzeugen -> docs/user/assets/screenshots/
cd tests
..\.venv\Scripts\python readme_screenshots.py
```

---

**Weiterlesen:** [Architektur & Projektstruktur](architecture.md)
