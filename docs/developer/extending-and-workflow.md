# Erweitern & Entwicklungsworkflow

Diese Anleitung zeigt anhand realer Muster aus der Codebasis, wie du `woche.` sauber erweiterst und Änderungen über Pull Requests einbringst.

---

## Die Anwendung erweitern

### 1. Ein neues reines Fachmodul hinzufügen (Beispiel: `js/plan-impact.js`)

1. **Modul anlegen:** Erstelle `js/<mein-modul>.js` ohne DOM-, `localStorage`- oder `window`-Zugriffe (alle Abhängigkeiten wie `todayKey`, `tasks`, `nowMinutes` als Parameter übergeben).
2. **In `serve.ps1` freischalten:** Trage `"<mein-modul>.js"` in `$allowedModules` ein – sonst liefert der Server `404`.
3. **In `tests/test_server.py` registrieren:** Ergänze `"<mein-modul>"` in `BROWSER_MODULES`, damit `test_browser_modules_are_served` die Auslieferung prüft.
4. **Controller:** Import in `src/app/00-kopf.js` ergänzen, bei Bedarf in `src/app/32-init.js` für Browser-Tests freigeben. Danach `npm run build` ausführen.
5. **ESLint & CI:** `npm run lint`, `tests/eslint.config.mjs` (`js/**/*.js`) und `.github/workflows/quality.yml` (`js/**`) erfassen das neue Modul automatisch.

### 2. Ein neues Aufgabenfeld einführen (Beispiel: `task.deadline`)

1. **Validierung:** Basisschema in `src/validation.js` prüfen. Feld in `normalizeState()` (`js/state-model.js`) validieren und seinen Schlüssel in `TASK_FIELDS` aufnehmen (unbekannte Felder bleiben über `passThrough()` zwar erhalten, aber ungeprüft).
2. **Merge:** `js/sync-merge.js` stempelt und mergt neue skalare Top-Level-Felder auf `tasks`, `sessions` oder `ideas` **automatisch** feldweise. *(Wichtig: Flache skalare Felder bevorzugen; verschachtelte Objekte werden als Ganzes verglichen.)*
3. **Aufgabendialog-Konfliktschutz:** Wird das Feld im `#taskDialog` bearbeitet, trage es in `DIALOG_FIELDS` (und ggf. `OCCURRENCE_DIALOG_FIELDS`) sowie in `dialogRecordValues()`, `dialogFormValues()` und `FIELD_LABELS` in `src/app/` ein.
4. **Export / Import & Migration:** Prüfen, dass ältere Exporte ohne das Feld mit sicherem Standardwert (`null` / `0`) laden. `state.version` bleibt `1`.

### 3. Kategorien erweitern

Eigene Kategorien werden in der Anwendung über **Kategorien verwalten** angelegt. Ihre stabilen `cat-*`-IDs und Namens-/Archivierungsdaten liegen in der synchronisierten v1-Collection `categoryDefinitions`; Aufgaben und Serien behalten ihre Kategorie-Schlüssel. `CATEGORIES` ist der daraus abgeleitete Live-Katalog, kein statisches Erweiterungsverzeichnis.

Nur für eine neue mitgelieferte Standardkategorie: `DEFAULT_CATEGORIES` in `js/state-model.js` ergänzen, ein passendes `<symbol id="i-cat-<schlüssel>">` in `index.html` hinterlegen und bei Bedarf `DICTIONARY` in `js/quick-entry.js` sowie die Kategorietests erweitern. Details: [Datenmodell](data-model.md#kategorien-default_categories-categories-categorydefinitions).

### 4. Zustandsänderungen, Fokus & UX-Konventionen

- Nach jeder Zustandsänderung `saveState()` und `renderAll()` aufrufen – **nie** beim Rendern speichern.
- Destruktive oder verschiebende Aktionen mit **Toast + ID-basiertem Rückgängig** versehen (vor dem Zurücksetzen prüfen, ob die Aufgabe noch unverändert ist – keine alten Objekte blind zurückschreiben).
- Neue `<dialog>`-Fenster in `closeDialogNow()` (`src/app/22-fenster-schliessen-tastatur.js`) registrieren, damit `Esc` und `Alt+Q` konsistent funktionieren.
- Den Fokus beim Öffnen eines Dialogs **synchron** direkt nach `showModal()` setzen (kein verzögertes `setTimeout`, um Fokus-Rennen zu vermeiden).
- Bestehende Designsystem-Tokens (`src/styles/01-basis-und-tokens.css`: `--bg`, `--surface`, `--ink`, `--lime`, `--sand`, `--danger`, `--focus-ring`) für Hell- und Dunkelmodus sowie `prefers-reduced-motion` nutzen.

---

## Git- & Pull-Request-Workflow

### Branch-Konventionen

Basis für alle Entwicklungsarbeiten ist `develop` (Releases wandern von `develop` nach `main`):

| Präfix | Verwendung | Beispiel |
|---|---|---|
| `feat/` | Neue Funktionen | `feat/visual-reschedule-impact` |
| `fix/` | Fehlerbehebungen | `fix/task-dialog-concurrency` |
| `refactor/` | Struktur- oder Code-Bereinigung ohne Funktionsänderung | `refactor/organize-javascript-files` |
| `docs/` | Dokumentationsänderungen | `docs/separate-user-developer-documentation` |

### Checkliste vor jedem Pull Request

1. **Tests & Qualität lokal grün:**
   - `npm run lint` (0 Fehler)
   - `npm run secret-scan` (0 Funde)
   - `Invoke-ScriptAnalyzer -Path ./serve.ps1 -Severity Error -EnableExit` (falls `serve.ps1` geändert)
   - relevante `pytest`-Dateien (bei Kernänderungen die gesamte Suite)
2. **Dokumentation nachziehen:**
   - Benutzerrelevante Änderungen → `docs/user/`
   - Technische Änderungen → `docs/developer/`
   - UI-Änderungen → Screenshots über `tests/readme_screenshots.py` neu erzeugen (`docs/user/assets/screenshots/`)
   - Wesentliche Änderungen → unter `## [Unreleased]` in [CHANGELOG.md](https://github.com/TEMKENG/woche/blob/develop/CHANGELOG.md) nach Keep-a-Changelog-Abschnitten (*Added*, *Changed*, *Fixed*, *Improved*, *Security*, *Documentation*). Verweise mit PR-Nummer und Commit (`` [`abc1234`] ``), **nie mit Branch-Namen**: Branches werden nach dem Merge gelöscht. Siehe [Versionen und Tage](#versionen-und-tage-changelog).
3. **Pull Request gegen `develop` erstellen:**
   - Klarer Titel mit Conventional-Commit-Präfix (`feat:`, `fix:`, `docs:`, `refactor:`)
   - Beschreibung: Problem, Lösung, geänderte Komponenten, Testergebnisse, ggf. Screenshots und Risiken/Migrationen
   - Auf grünen CI-Workflow (`Quality checks`) warten und erst nach Review mergen.

---

## Versionen und Tage (CHANGELOG)

`woche.` bekommt **eine Version pro Tag**, an dem Änderungen in `develop` übernommen werden. Steht die App auf `X.Y.Z`, bringt der nächste Übernahmetag sie auf `X.Y.(Z+1)`. `Y` oder `X` werden nur bewusst erhöht.

**Ablauf am Ende eines Tages mit Merges in `develop`:**

```bash
git switch develop && git pull
npm run changelog:day -- --dry-run   # Vorschau: Version, Datum, übernommene Commits
npm run changelog:day                # schreibt CHANGELOG.md, package.json, src-tauri/Cargo.toml
git commit -am "chore(release): vX.Y.Z" && git push
```

- `changelog:day` macht aus `## [Unreleased]` den Abschnitt `## [X.Y.Z] – JJJJ-MM-TT`.
- Darunter trägt es die Merge-Commits des Tages aus `git log --first-parent develop` ein (Europe/Berlin).
- Für jeden Verweis `` [`sha`] `` ergänzt es den Link auf den Commit.
- Ist Unreleased leer, passiert nichts.
- Optionen:
  - `--date JJJJ-MM-TT` für einen vergessenen Tag,
  - `--minor` / `--major` für einen bewussten größeren Schritt,
  - `--links-only`, um nur fehlende Links zu ergänzen.
- Bitte mit **Merge-Commits** mergen (wie bisher), nicht mit Squash. Dann bleiben die verlinkten Commits der Branches in der Historie erhalten.
- Der wöchentliche Release (`.github/workflows/release.yml`) veröffentlicht die Version aus `package.json` und erhöht sie nicht noch einmal. Ist sie schon als Tag `vX.Y.Z` veröffentlicht, entfällt der Release.

---

**Weiterlesen:** [Technische Einschränkungen & offene Befunde](technical-limitations.md)
