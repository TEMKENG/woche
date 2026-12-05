# Entwicklungsumgebung einrichten

`woche.` hat **keinen Build-Schritt**, **kein TypeScript**, **keine Datenbank** und **keine Laufzeit-Abhängigkeiten**. Ausgeliefert werden direkt die Quelldateien (`index.html`, `styles.css`, `js/*.js`). Werkzeuge werden ausschließlich für Linting, Secret-Scanning und automatisierte Tests benötigt.

---

## Voraussetzungen

| Werkzeug | Zweck |
|---|---|
| **Windows + PowerShell 5.1** (oder PowerShell 7) | Ausführen des lokalen Servers `serve.ps1` |
| **Microsoft Edge** (oder **Google Chrome**) | Browser-Tests über Playwright (kein separater Browser-Download nötig) |
| **Node.js** (empfohlen v20+; CI nutzt v26) | ESLint (`npm run lint`) und Secretlint (`npm run secret-scan`) |
| **Python 3.12+** | `pytest`, Playwright, `audit.py`, `readme_screenshots.py` |

---

## Abhängigkeiten installieren

```powershell
# 1. Node-Werkzeuge (ESLint + Secretlint)
npm ci

# 2. Python-Testumgebung
python -m venv .venv
.venv\Scripts\pip install -r tests\requirements.txt
```

Optional für lokale PowerShell-Prüfung (entspricht dem CI-Schritt):

```powershell
Install-Module PSScriptAnalyzer -Scope CurrentUser -Force
```

---

## Lokalen Entwicklungsserver starten

```powershell
# Standardstart auf http://127.0.0.1:4173/ (öffnet Browser)
.\start.bat

# Ohne Browserfenster oder auf anderem Port
powershell -NoProfile -ExecutionPolicy Bypass -File .\serve.ps1 -Port 4173 -NoBrowser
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
Invoke-ScriptAnalyzer -Path ./serve.ps1 -Severity Error -EnableExit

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
