# Testing & CI/CD

Qualitätssicherung in `woche.` kombiniert statische Prüfungen (ESLint, Secretlint, PSScriptAnalyzer) mit einer umfangreichen Browser-Testsuite (pytest + Playwright gegen den echten lokalen Server).

---

## Prüfwerkzeuge & Befehle

```powershell
# 1. JavaScript-Linting (Regeln in tests/eslint.config.mjs)
npm run lint

# 2. Secret-Scan über alle Textquellen (Konfiguration in .secretlintrc.json)
npm run secret-scan

# 3. PowerShell-Statikanalyse für serve.ps1
Invoke-ScriptAnalyzer -Path ./serve.ps1 -Severity Error -EnableExit

# 4. Schnelle lokale Prüfung der Server- und Modul-Whitelist
python -m pytest tests/test_server.py -q

# 5. Vollständige Browser- & Unit-Testsuite (~570 Tests, lokal ~16 Min)
python -m pytest tests -q

# 6. Einzelne Testdatei gezielt ausführen
python -m pytest tests/test_plan_impact.py -q
```

- **Browser-Auswahl:** Standard ist das installierte Microsoft Edge (`WOCHE_BROWSER=msedge`). Mit `$env:WOCHE_BROWSER = "chrome"` läuft die Suite in Chrome.
- **Testport:** Standardmäßig wird ein freier Loopback-Port gewählt. Mit `$env:WOCHE_TEST_PORT = "4377"` lässt sich ein bestimmter Port setzen (nicht `4341` oder `4351` – diese nutzt `test_server.py` für Shutdown-Tests).
- **Datenschutz im Testlauf:** `tests/conftest.py` startet `serve.ps1` standardmäßig mit `WOCHE_SHARED_STATE=off` und einem temporären `WOCHE_DATA_DIR`. Die echte `%LOCALAPPDATA%\woche\state.json` wird nie berührt.

---

## Aufbau der Testsuite (`tests/`)

Alle 28 Testdateien steuern die echte App im Browser; reine JS-Module werden über `window.*` per `page.evaluate` deterministisch unit-getestet:

| Bereich | Testdateien |
|---|---|
| **Planung & Assistenten** | `test_plan_impact.py` (Sehendes Umplanen), `test_deadline.py` (Kipppunkt), `test_gap_pilot.py` (Lückenlotse), `test_triage.py`, `test_triage_collapse.py`, `test_overdue_details.py` (Weichenstellung), `test_insights.py` (Wochen-Wetter), `test_quick_entry.py` (Schnellzeile) |
| **Kalender, Serien & Zeit** | `test_calendar.py`, `test_recurring.py`, `test_time_tracking.py`, `test_datetime.py`, `test_day_transition.py` (Mitternacht, DST, Zeitzonen via Playwright Fake-Clock) |
| **Handyzugriff, Serien und Notizen** | `tests/test_phone_and_notes.py` mit isolierten Browserprofilen und simuliertem IPC, `cargo test --manifest-path src-tauri/Cargo.toml --lib` für die native HTTP-Sitzung und den Speicher |
| **Fokus, Suche & Ideen** | `test_focus_today.py`, `test_focus_day_selector.py`, `test_focus_search.py`, `test_day_week_search.py`, `test_category_search.py`, `test_categories.py`, `test_ideas.py` |
| **Sync, Server & State** | `test_sync_merge.py` (Revisionen, Grabsteine, 2-Tab-Merge), `test_dialog_concurrency.py` (Stufe 0 Konflikte), `test_shared_state.py` (`GET/PUT /api/state`, ETag/412, Sicherungen, **Edge + Chrome parallel**), `test_server.py` (Security, Whitelist, Module unter `js/`), `test_state.py` |
| **UI, Flows & Shortcuts** | `test_flows.py`, `test_dialog_shortcut.py` (`Alt+Q` / `Esc` / Close-Guard), `test_design.py` (Layout, Kontraste, Responsivität) |

### Besondere Testmuster

- **Mehr-Tab- & Mehrbrowser-Tests:** Nutzen zwei `Page`-Objekte im selben `BrowserContext` (für `storage`-Events) bzw. zwei getrennte Browser (Edge & Chrome gegen einen temporären `WOCHE_DATA_DIR`-Server in `test_shared_state.py`).
- **Fake-Clock:** Zeitabhängige Tests (Mitternacht, Sommer-/Winterzeit, Timer-Split) nutzen `page.clock.install(...)` und `page.clock.fast_forward(...)`. Unter Fake-Clock darf nicht auf `requestAnimationFrame` gewartet werden – dafür existiert `wait_for_condition()` in `tests/conftest.py`.
- **`xfail(strict=True)`-Konvention:** Dokumentiert bekannte, noch offene Befunde aus [tests/BERICHT.md](https://github.com/TEMKENG/woche/blob/develop/tests/BERICHT.md). Wird ein Befund behoben, meldet pytest `XPASS` als Fehler – dann die `xfail`-Markierung entfernen, damit der Test als normaler Regressionstest weiterläuft.

---

## Audit & Screenshots erzeugen

```powershell
cd tests

# Barrierefreiheit (axe-core) + 1-Jahres-Performance-Audit -> tests/reports/
..\.venv\Scripts\python audit.py

# Alle 25 Screenshots aus der laufenden App neu erzeugen -> docs/user/assets/screenshots/
..\.venv\Scripts\python readme_screenshots.py
```

`tests/readme_screenshots.py` startet `serve.ps1` auf Port `4392` mit eingeschaltetem gemeinsamem Speicher in einem temporären Ordner, stellt die Fake-Clock fest auf Mittwoch, 18.11.2026, 10:15 (`Europe/Berlin`), lädt erfundene Beispieldaten (keine echten Nutzerdaten) und speichert alle Screenshots direkt nach `docs/user/assets/screenshots/`.

---

## CI/CD (GitHub Actions)

Der Workflow [`.github/workflows/quality.yml`](https://github.com/TEMKENG/woche/blob/develop/.github/workflows/quality.yml) läuft auf `windows-latest` (`timeout-minutes: 30`, `WOCHE_BROWSER: msedge`) bei Code-, Test- oder Konfigurationsänderungen in Pull Requests mit Ziel `main` sowie per `workflow_dispatch` (etwa vor einem Release):

1. `npm ci`
2. `npm run lint` (ESLint)
3. `npm run secret-scan` (Secretlint – ersetzt GitHub Secret Scanning im privaten Repo-Tarif)
4. `python -m pip install -r tests/requirements.txt`
5. `Invoke-ScriptAnalyzer -Path ./serve.ps1 -Severity Error -EnableExit`
6. `python -m pytest tests -q`

Für eine schnelle lokale Vorprüfung eignen sich `actionlint`, `npm run lint`, `npm run secret-scan` und `python -m pytest tests/test_server.py -q`. Der versionierte Hook `.githooks/pre-commit` führt genau diese Schritte vor jedem Commit aus (`actionlint` nur, wenn installiert; `python3` oder `python`). Einmal pro Klon aktivieren: `git config core.hooksPath .githooks`. `.gitattributes` hält den Hook auf LF, das Ausführungsrecht steht im Git-Index (`100755`), daher läuft er unter Linux, macOS und Git Bash gleich. Unter Linux startet die Suite den Server mit PowerShell 7 (`pwsh`), wenn `powershell.exe` darauf verweist; mit `WOCHE_BROWSER=chrome` oder `chromium` statt Edge. Die vollständige Suite bleibt im Quality-Workflow. `gh act workflow_dispatch -W .github/workflows/quality.yml` kann mit Docker zusätzlich verwendet werden, bildet den Windows-Runner aber nicht immer exakt ab.

Dependabot ([`.github/dependabot.yml`](https://github.com/TEMKENG/woche/blob/develop/.github/dependabot.yml)) hält GitHub Actions, npm- und pip-Abhängigkeiten automatisch aktuell.

---

**Weiterlesen:** [Erweitern & Entwicklungsworkflow](extending-and-workflow.md)
