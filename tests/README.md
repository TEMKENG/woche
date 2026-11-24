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
..\.venv\Scripts\python -m pytest          # Testsuite (rund 390 Tests), ca. 12 Minuten
..\.venv\Scripts\python audit.py           # axe, Performance mit 1 Jahr Daten, Screenshots -> reports/
..\.venv\Scripts\python readme_screenshots.py  # README-Screenshots -> docs/assets/screenshots/
```

Läuft schon ein anderer Server auf 4321, mit `$env:WOCHE_TEST_PORT = "4377"` einen freien Port wählen (nicht 4341 oder 4351: `test_server.py` beendet Server auf diesen Ports).

**Synchronisierung und UI (Stand 2026-11-23, zweiter Teil):**
- `test_sync_merge.py`: Rechenkern `js/sync-merge.js`, zwei Tabs mit verschiedenen Feldern, neu Lesen vor dem Schreiben, kein Hin und Her, Grabsteine, Import zusammenführen/ersetzen.
- `test_dialog_concurrency.py`: veraltete Aufgabendialoge. Ändern oder löschen in Tab B, beide gleichzeitig, verschiedene Felder, dasselbe Feld, aktuelle Version laden, ausdrücklich wiederherstellen, Rückgängig über IDs.
- `test_shared_state.py`: `GET/PUT /api/state` (ETag, 412, 403/411/413/415/428, Validierung, Sicherungen) und **zwei echte Browser** (Edge und Chrome) gegen eine gemeinsame Datei. Jeder Test startet einen eigenen Server mit eigenem Datenordner.
- `test_focus_day_selector.py`: Fokus-Auswahl in der Tagesansicht.
- `test_category_search.py`: Zielkonfiguration der Kategorien, `#Gebe` → Glaube & Gebet und weitere Kategorien.
- `test_triage_collapse.py`: Weichenstellung ein- und ausklappen.
- `test_dialog_shortcut.py`: `Alt+Q` und `Esc`, Schutz ungespeicherter Eingaben.
- `test_plan_impact.py`: Sehendes Umplanen (`js/plan-impact.js`), Terminkollisionen, Frist-Dominoeffekt, Taste `M` und Verschieben-Dialog mit Rückgängig, Live-Auswirkung im Aufgabendialog, klickbares Wochen-Wetter, Tagesrahmen-Refresh, Mehr-Tab-Sync, Mitternachtswechsel und Performance.

Der Testserver startet mit `WOCHE_SHARED_STATE=off` und einem temporären `WOCHE_DATA_DIR`. Die echte Datei unter `%LOCALAPPDATA%\woche` berührt die Suite nie. `stored(page)` liefert das gemeinsame Dokument plus den gerätelokalen Teil (`woche.device.v1`).

**Neue Testdateien des ersten Teils:** `test_focus_today.py` (Fokus nur heute, Test mit zwei Tabs gegen das Hin und Her beim Speichern), `test_day_week_search.py` (Suche in Tag und Woche), `test_ideas.py` (Ideen-Inbox), `test_deadline.py` (Fristen mit Kipppunkt), dazu Erweiterungen in `test_overdue_details.py` (ganze Zeile der Weichenstellung klickbar).

Unter Last, etwa wenn viele Browser-Instanzen parallel laufen, können einzelne Playwright-Tests mit Timeout scheitern und beim erneuten Lauf grün sein. Bei einem einzelnen Fehlschlag zuerst die Datei allein wiederholen.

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
