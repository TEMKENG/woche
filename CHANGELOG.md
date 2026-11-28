# Changelog

Alle wesentlichen Änderungen an `woche.` stehen in dieser Datei. Die Gliederung folgt [Keep a Changelog](https://keepachangelog.com/de/1.1.0/) mit den Abschnitten *Added*, *Changed*, *Fixed*, *Improved*, *Security* und *Documentation*.

## Versionen und Tage

- **Eine Version pro Übernahmetag.** Jeder Abschnitt heißt `## [X.Y.Z] – JJJJ-MM-TT`. Das Datum ist der Tag, an dem die Änderungen in `develop` übernommen wurden (Merge-Datum bzw. bei direkten Commits das Commit-Datum, Europe/Berlin), nicht der Tag, an dem sie geschrieben wurden.
- **Jeder Übernahmetag erhöht die letzte Stelle um 1:** Steht die App auf `X.Y.Z`, bringen die Änderungen des nächsten Tages sie auf `X.Y.(Z+1)`. Ein Tag ohne Übernahme bekommt keine Version. `Y` oder `X` werden nur bewusst erhöht.
- **Die Version steht in `package.json`** (einzige Quelle; `src-tauri/tauri.conf.json` liest sie, `Cargo.toml` wird mitgezogen). Der wöchentliche Release veröffentlicht diese Version und erhöht sie nicht noch einmal.
- **Verweise auf Commits, nicht auf Branches.** Branches werden nach dem Merge gelöscht, Commits bleiben. Jeder Eintrag nennt die PR-Nummer und einen Commit, unter jeder Überschrift stehen die Merge-Commits des Tages.
- **Ablauf:** Neue Einträge kommen unter **Unreleased**. Am Ende eines Tages mit Übernahmen schließt `npm run changelog:day` den Tag ab: Es erhöht die Version, macht aus Unreleased den Abschnitt des Tages und trägt die Merge-Commits aus `git log --first-parent develop` ein. Details in [docs/developer/extending-and-workflow.md](docs/developer/extending-and-workflow.md).

> **Rückwirkend vergeben (bis 0.1.0).** `woche.` hatte bis 2026-11-25 keine Versionsnummer, mit #37 kam `0.1.0`. Die Versionen `0.0.1` bis `0.0.5` wurden am 2026-11-28 nachträglich nach der Regel oben vergeben, ein Tag je Übernahmetag. Dabei sind Einträge, die bisher unter dem Datum ihres Commits standen, unter den Tag ihrer Übernahme gewandert: Weichenstellung, Tageswechsel und die README-Überarbeitung kamen erst am 2026-11-23 mit #13 in `develop`. Git-Tags gibt es für diese Versionen nicht.
>
> **Herkunft der historischen Einträge (bis 2026-11-23).** Sie wurden am 2026-11-23 nachträglich aus der Git-History von `develop` rekonstruiert, aus Commit-Betreffen, Commit-Texten, geänderten Dateien und Pull Requests. Wo nur der Betreff vorlag, steht hier nur das, was sich aus dem Diff belegen lässt. **Abgeleitet** markiert eine Einordnung, die nicht wörtlich in der History steht. Die Git-History selbst wurde nicht verändert.

---

## [Unreleased]

### Added
- **Ziele-System (`Idee → Ziel → Aufgaben`, `js/goals.js`)**:
  - Bestehende Ideen aus der Ideen-Inbox lassen sich idempotent in längerfristige Ziele umwandeln (`In Ziel umwandeln`), ohne neue Top-Level-Collection (`kind: "goal"`, `goalStatus`, `targetDate`, `convertedAt` in `state.ideas`; `task.goalId` auf Aufgaben).
  - Neue Ansicht **Ziele** (`6`) mit Statusfiltern (`Aktiv`, `Pausiert`, `Erreicht`, `Archiviert`), Suche, deterministischer Fortschrittsanzeige aus verknüpften Aufgaben, direkter Aufgabenerstellung aus Zielen, Ziel-Auswahl im Aufgabendialog (inkl. Konfliktschutz in `DIALOG_FIELDS`) und dezenten Ziel-Chips auf Aufgabenkarten.
  - Sicheres Löschen eines Ziels entfernt niemals zugeordnete Aufgaben (löst nur `goalId`, inkl. Rückgängig und Sync-Merge-Schutz in `sync-merge.js`).
- **Mehrwochen-Bugwellen-Simulator & Wellenbrecher (Runde 4, `js/bow-wave.js`)**:
  - Ausgewählte Innovation der 5-Subagent-Runde 4 (Platz 1, 4,65/5): deterministischer 21-Tage-Vorwärts-Überlauf-Fluss über den bestehenden `PlanningContext` (Zero-Schema, ab Tag 1 nutzbar).
  - Zeigt bei echter Stau-Welle im `#forecastPanel` der aktuellen Woche bis zu zwei konfliktfreie Wellenbrecher-Aufgaben zum 1-Klick-Vorziehen mit Rückgängig.
- **MkDocs-Material-Dokumentationswebsite & generierte Code-Referenz**:
  - Neue `mkdocs.yml`, `requirements-docs.txt`, `docs/index.md`, `docs/user/goals.md`, `docs/decisions/index.md` und automatischer API-/Dateireferenz-Generator (`scripts/generate-api-docs.mjs`, `npm run docs:api`) für JavaScript, Rust, PowerShell und Python (`docs/developer/code-reference/`).
  - Ergänzte Rustdoc-`///`-Kommentare in `src-tauri/src/lib.rs`, PowerShell Comment-Based Help in `serve.ps1` und JSDoc in neuen Modulen.
- **Wiederkehr-Gedächtnis** (#40, [`41f7fd1`], ausgewählt in Multi-Agent-Runde 3, siehe [docs/feature-ideas.md](docs/feature-ideas.md)): `woche.` erkennt aus erledigten Einzelaufgaben, was sich unbemerkt wiederholt, und schlägt es rechtzeitig wieder vor.
  - **Rhythmen** (ab 3 Erledigungen, stabiler Abstand von 7 bis 400 Tagen), **jährliche Rhythmen** und das **Echo vom letzten Jahr** für Lebensbereiche wie Finanzen, Behörden und Familie.
  - **Wochenansicht:** Band „Steht wieder an.“ unter dem Wochen-Wetter mit höchstens 3 Vorschlägen, Erklärzeile („meist alle 6 Wochen · 4× erledigt · ~50 Min“), Zykluslinie und den Aktionen *Einplanen*, *Als Serie anlegen*, *Später*, *Nicht mehr vorschlagen*, jeweils mit Rückgängig.
  - **Tagesansicht:** nur eine ruhige Zeile, wenn heute etwas fällig ist.
  - Dauer aus der wirklich gebuchten Zeit. Unterdrückt, was schon geplant oder als Serie angelegt ist.
  - **Reines Modul `js/rhythm-memory.js`** (Union-Find über einen invertierten Token-Index, Median/MAD, deterministisch, keine KI und keine Netzwerkaufrufe).
  - **Keine Änderung am gemeinsamen Datenmodell.** Ablehnungen liegen gerätelokal unter `woche.rhythm.v1`. 18 neue Tests (`tests/test_rhythm_memory.py`).

### Changed
- **Changelog nach Version und Übernahmetag:** Jeder Tag, an dem Änderungen in `develop` übernommen werden, bekommt eine eigene Version (`X.Y.Z` → `X.Y.(Z+1)`). Die Überschrift nennt Version und Datum, darunter stehen die Merge-Commits des Tages. Einträge verweisen auf Commits statt auf Branches, weil Branches nach dem Merge gelöscht werden. Die Historie bekam rückwirkend `0.0.1` bis `0.0.5`. Einträge, die unter dem Commit-Datum statt unter dem Übernahmetag standen, sind umgezogen (Weichenstellung, Tageswechsel und die README-Überarbeitung kamen erst am 2026-11-23 nach `develop`).
- **`npm run changelog:day`** (`scripts/changelog-day.mjs`) schließt einen Tag ab: Es erhöht die Version in `package.json` und `Cargo.toml`, macht aus Unreleased den Abschnitt des Tages, trägt die Merge-Commits aus `git log --first-parent develop` ein und ergänzt fehlende Commit-Links. `scripts/bump-version.mjs` stellt seine Funktionen dafür bereit, die Kommandozeile bleibt gleich.
- **Wöchentlicher Release erhöht die Version nicht mehr selbst.** `.github/workflows/release.yml` veröffentlicht die Version aus `package.json`, die der Tagesabschluss gesetzt hat. Gibt es den Tag `vX.Y.Z` schon, entfällt der Release. `bump` (`none` als Vorgabe, sonst `patch`/`minor`/`major`) gibt es nur noch für manuelle Ausnahmen.
- **Tests:** `tests/test_changelog_day.py`.

### Improved
- **Hochwertigere, konsistentere Oberfläche** (#41, [`158d38a`]), aus der laufenden App gemessen in 4 Breiten (1440/1024/820/390 px), jeweils hell und dunkel. Regeln: [docs/developer/design-system.md](docs/developer/design-system.md).
  - **Fokus-„Stoppen“ im Dark Mode lesbar:** Kontrast 1,06:1 → 15,09:1. Neue Tokens `--paper-fixed` / `--on-paper-fixed` für Flächen, die in beiden Themes hell bleiben.
  - **Kein horizontaler Überlauf mehr zwischen 621 und 1010 px** (vorher 68 px bei 820 px in jeder Ansicht). Die Ansichtsnavigation zeigt dort nur Icons, mit `title` samt Tastenkürzel. Die Beschriftung bleibt für Screenreader erhalten.
  - **44-px-Trefferflächen bei Touch-Bedienung** für Abhaken, Verschieben, Duplizieren, Tag-Hinzufügen, Tagesaktionen und „Wieder öffnen“. Das Layout bleibt unverändert, die Trefferfläche ist im Browser per `elementFromPoint` nachgemessen.
  - **Eine Kopfgrammatik:** Kalender und Ideen haben denselben Abstand und dieselbe Display-Überschrift wie Tag, Woche und Rückblick.
  - **Kalender:** Feste Termine sind getönte Papierstreifen in Kategoriefarbe statt schwarzer Balken. Die Legende passt dazu, Konfliktmarken nutzen `--danger`.
  - **Toast:** Die Aktion („Rückgängig“, „Jetzt exportieren“) war ein ungestylter Browser-Knopf (weiß auf weiß) und ist jetzt ein Limetten-Knopf. Der Toast nimmt auf dem Handy die volle Breite statt der halben.
  - **Rückblick:** Lange Listen blenden unten weich aus, statt mitten in der Zeile abgeschnitten zu werden.
  - **Tagesansicht:** Eine leere Spalte „Erledigt“ belegt nicht mehr die halbe Breite.
  - **Aufgabendialog am Handy:** Die Aktionsleiste („Änderungen speichern“) bleibt unten sichtbar.
  - **Dialog-Hintergrund:** Papierschleier mit 2 px statt 5 px Unschärfe über die ganze Seite. Das ist günstiger beim Rendern.
  - **Zahlen** in Kennzahlen und Zählern mit Tabellenziffern.
- **Spürbar schneller bei großen Datenbeständen** (#39, [`83d4907`]), gemessen mit einem Jahr Historie (2317 Aufgaben, 2186 Buchungen). Details und Rohdaten: [docs/developer/performance-report.md](docs/developer/performance-report.md).
  - **Nur die sichtbare Ansicht wird gezeichnet.** `renderAll()` in der Tagesansicht dauert 5,9 statt 30,6 ms (−81 %), Kalender, Rückblick und Ideen sind etwa 80 % schneller, die Woche 27 %. Eine Ansicht wird beim Einblenden nur nachgezeichnet, wenn sich seit ihrem letzten Zeichnen etwas geändert hat (Render-Generation).
  - **Planungskontext** 7,6 → 3,0 ms: `completedEntries` einmal statt zweimal, arithmetisches `isISODate`.
  - **Speichern** 42,8 → 30,7 ms: Gleichheits-Schnellpfad in `stampChanges`, Baseline aus dem geschriebenen Text.
  - **Abgleich mit dem gemeinsamen Speicher** bei unveränderter Datei 52 → 3 ms pro Poll (alle 4 s). Es gibt keinen wiederkehrenden Long Task mehr.
  - **Start ohne doppelten Render** (Ladezeit −8 %, First Contentful Paint −7 %).
  - `tests/performance_benchmark.py` misst zusätzlich den Ansichtswechsel, den Poll-Vergleich und `stampChanges` und kann mit echter Uhr laufen (`--clock real`).
  - Keine Formel und keine Geschäftsregel wurde geändert.

### Fixed
- **`tests/audit.py`** (#41, [`158d38a`]) rief `weekTasks()` auf, das nicht exportiert ist, und brach deshalb ab. Es nutzt jetzt eine Aufgabe der angezeigten Woche. axe-core meldet mit demselben Skript vorher wie nachher 0 Verstöße. Der eingecheckte `axe.json` war veraltet.
- **Fokus-Suche der Tagesansicht** (#39, [`83d4907`]) wurde nur beim Zeichnen der Wochenansicht aktualisiert. Sie wird jetzt mit dem Tag gezeichnet (aufgedeckt durch das Rendern nur der aktiven Ansicht).
- **Veralteter lokaler Server** (#42, [`ede1276`]):
  - **Was passiert ist:** Ein per Autostart laufender Server behält die Datei-Whitelist seines `serve.ps1`. Nach einem Update mit neuem Modul unter `js/` antwortete er dafür `404`, die App startete nicht und zeigte nur die statischen Platzhalter („KW 46“). `start.bat` öffnete in diesem Fall bloß den Browser.
  - **Erkennung:** `/__health` meldet jetzt den `build` (Fingerabdruck von `serve.ps1`). Ein neuer Start beendet einen Server mit anderem oder fehlendem Build und übernimmt denselben Port. Ein Server desselben Builds wird wie bisher weiterverwendet.
- **`beenden.bat` hat den Server nicht beendet.** (#42, [`ede1276`]) `beenden.ps1` schickte keinen `Origin`-Header, den `/__shutdown` verlangt (403). Es meldete dann „nicht erreichbar“.
- **Hinweis statt stiller Seite:** (#42, [`ede1276`]) `js/boot-check.js` (klassisches Skript vor `app.js`) zeigt „woche. konnte nicht starten.“ samt Abhilfe, wenn ein Modul nicht lädt, `app.js` beim Start abbricht oder nach 8 s nichts passiert ist. Es fasst keine Daten an.
- **Tests:** (#42, [`ede1276`]) `tests/test_server_restart.py` (veralteter Server wird ersetzt, aktueller wiederverwendet, `beenden.ps1` beendet, Hinweis bei fehlendem Modul, kein Hinweis beim normalen Start).
- **Tauri-Speicher: Datenintegrität** (#38, [`22be663`]):
  - **macOS/Linux nutzen jetzt den Rust-Speicher.** `sharedSyncPossible()` (`js/app.js`) ließ nur `http:`/`https:` zu. Tauri läuft auf macOS und Linux unter `tauri://localhost`, dort lagen die Daten bisher nur im WebView-`localStorage`, ohne `state.json` und ohne Backups. Erkannt wird jetzt die Tauri-IPC-Brücke selbst.
  - **Atomares Ersetzen von `state.json` unter Windows.** `replace_file` (`src-tauri/src/storage.rs`) löschte die Datei vor dem Umbenennen. Bei einem Absturz oder einem gleichzeitigen Leser in diesem Moment fehlte `state.json`, und der nächste Schreiber hätte mit ETag `"empty"` überschrieben. `std::fs::rename` ersetzt auf allen Plattformen in einem Schritt.
  - **Eigener Temp-Dateiname.** Rust nutzt `state.json.<pid>.tauri.tmp` statt `state.json.tmp`, den auch `serve.ps1` verwendet. Laufen beide gleichzeitig, zerstören sie sich die halb geschriebene Datei nicht mehr. Fehlgeschlagene Schreibvorgänge räumen ihre Temp-Datei auf.
  - **CI:** Neuer Job `rust-storage` führt `cargo test --lib storage` aus (bisher liefen die Rust-Tests nie automatisch). Neuer Test `overwrite_replaces_in_place_and_leaves_no_temp_file`.

---

## [0.1.0] – 2026-11-25

Übernommen in `develop`: [`758302e`] (#37). Mit diesem Stand bekam `woche.` erstmals eine Versionsnummer (`0.1.0` in `package.json`).

### Added
- **Installierbare Desktop- & Android-App (Tauri v2) + wöchentliches Multi-Plattform-Release** (#37, [`01101e5`]):
  - **Tauri-v2-Backend (`src-tauri/`):** Verpackt das unveränderte Vanilla-Frontend (`index.html`, `styles.css`, `js/`) als schlanke native App für Windows (`.exe` NSIS mit Sprachauswahl DE/EN/FR, eigenem `woche.`-Branding, direktem Windows-Autostart via `nsis/hooks.nsh` & ohne Admin-Rechte sowie `.msi` für `de-DE`/`en-US`/`fr-FR` mit Autostart-Fragment `wix/autostart.wxs`), macOS (Universal `.dmg`), Linux (`.AppImage` & `.deb`) sowie Android (`.apk`).
  - **Zentrale Versionsverwaltung (Single Source of Truth):** `package.json` ist die alleinige Versionsquelle; `src-tauri/tauri.conf.json` liest direkt `"../package.json"` und `scripts/prepare-frontend.mjs` synchronisiert `src-tauri/Cargo.toml` vor jedem Build automatisch.
  - **100 % datenkompatibler Rust-Speicher (`src-tauri/src/storage.rs`):** Atomare Schreibvorgänge, SHA-256-ETags, Konflikterkennung (`412`-Semantik) und 30 rotierende Backups direkt im gewohnten `%LOCALAPPDATA%\woche\state.json` (Windows), `~/Library/Application Support/woche` (macOS), `~/.local/share/woche` (Linux) bzw. App-Datenordner (Android) — inkl. Rust-Unit-Tests.
  - **Nahtlose Frontend-Brücke & Desktop-Auto-Updater:** `js/shared-store.js` nutzt automatisch Tauri-IPC, wenn die App nativ läuft, und bleibt im Browser unverändert kompatibel zu `serve.ps1`. `js/app.js` unterstützt natives Beenden (`quit_app`) sowie stille Update-Prüfungen über GitHub Releases mit Toast-Hinweis. `index.html` und `styles.css` ergänzen `viewport-fit=cover` und `safe-area-inset-*` für Android.
  - **Wöchentlicher Release-Workflow (`.github/workflows/release.yml`):** Prüft jeden Sonntag um 19:00 UTC (20:00 MEZ) auf neue Commits in `main`, erhöht die Version automatisch (`scripts/bump-version.mjs`), baut alle Desktop-Installer + Android-`.apk` und veröffentlicht ein GitHub Release.
  - **Dokumentation:** Aktualisierte Benutzeranleitung in `docs/user/getting-started.md` und `README.md` sowie neue Entwickler- & Release-Anleitung unter `docs/developer/desktop-mobile-release.md`.

---

## [0.0.5] – 2026-11-24

Übernommen in `develop`: [`89df951`] (#34, enthielt den Stapel #26 bis #33), [`62a2de9`] (#35), [`b59b891`] (#36).

### Added
- **Sehendes Umplanen & Echtzeit-Auswirkungs-Kompass** (#35, [`9217178`]), die Innovation aus der zweiten Multi-Agent-Analyse (siehe `docs/feature-ideas.md`): `woche.` bewertet ab sofort *vor* dem Ablegen oder Speichern deterministisch in unter 1 ms (ohne Monte-Carlo, ohne KI, ohne Schema-Änderung), wie sich ein Verschieben oder Einplanen auswirkt: feste Terminkollisionen (inkl. Serien und Serien-Doppelungen am selben Tag), reale freie Lücken im Tagesrahmen, gelernte Tageskapazität und **Frist-Dominoeffekte** auf *andere* offene Fristaufgaben – samt frühestem konfliktfreien Alternativtag.
  - **Kompakter Verschieben-Dialog (`M` oder Verschieben-Knopf):** In Tag und Woche erreichbar über Taste `M` (bei fokussierter Aufgabe oder Fokusaufgabe) oder den kompakten Verschieben-Knopf. Zeigt die 7 Tage der Woche (mit Wochenwechsel und Datumswahl), je Tag Status (`passt`, `knapp`, `voll`, `Konflikt`, `nach Frist`, `vorbei`) und 3-px-Pegel, dazu eine Live-Auswirkungszeile mit 1-Klick-Alternativtag (*„Besser: Fr, 20. Nov …“*). Unterstützt Pfeiltasten, `Enter`, `Esc`, `Alt+Q` und schließt die bisherige Tastatur-/Touch-Lücke beim Verschieben.
  - **Live-Feedback beim Drag & Drop & Kapazitäts-Pegellinien:** Tagesspalten im Wochenboard tragen eine 3-px-Kapazitäts-Haarlinie; beim Ziehen zeigen alle 7 Spalten ihren Live-Status und schraffieren Tage nach einer Frist. In der Tagesansicht lassen sich offene Aufgaben direkt auf den 7-Tage-Streifen (`#dayStrip`) ziehen (mit Live-Auswirkungszeile darunter). Jedes Verschieben (auch von einzelnen Serienterminen) bietet jetzt ein ID-basiertes **Rückgängig**.
  - **Live-Auswirkungszeile im Aufgabendialog:** Ändern von Tag, Uhrzeit, Dauer, Kategorie oder Frist zeigt sofort eine ruhige Auswirkungszeile samt 1-Klick-Alternativtag.
  - **Klickbares Wochen-Wetter & Konflikthinweis in der Weichenstellung:** Die 7 Balken im Wochen-Wetter springen per Klick direkt zur jeweiligen Spalte im Board. In der Weichenstellung warnt ein leiser Hinweis, wenn ein liegen gebliebener fester Termin am vorgeschlagenen Tag mit einem bestehenden Termin kollidiert.
  - Neues reines Modul `js/plan-impact.js` (freigeschaltet in `serve.ps1`). Zero-Schema-Change: 100 % kompatibel mit `sync-merge.js`, `shared-store.js`, Export/Import und Mitternachtswechsel. 14 neue Tests in `tests/test_plan_impact.py` (inkl. Mehr-Tab-Sync, Mitternacht und Performance).
- **Fenster per Tastatur schließen: `Alt+Q`** (#32, [`8fd688b`]). Gewünscht war `Strg+Q`, das ist aber nicht konfliktfrei: Firefox unter Linux beendet damit den ganzen Browser, und eine Seite kann das nicht verhindern. Unter macOS beendet `Cmd+Q` Programme, und Firefox unter Windows beendet mit `Strg+Umschalt+Q`, einen Finger daneben. `Alt+Q` hat unter Windows keine Browser- oder Systembelegung und kollidiert nicht mit `AltGr+Q` (`@`), das bewusst nicht reagiert.
  - Schließt das oberste offene Fenster: Aufgabendialog, Ideen-Dialog, Import-Vorschau, Sicherungen. Ohne offenes Fenster schließt es das Datenmenü, sonst tut es nichts.
  - `Esc` schließt wie bisher.
  - **Ungespeicherte Eingaben** gehen weder mit `Esc` noch mit `Alt+Q` still verloren. Der erste Druck zeigt im Dialog „Ungespeicherte Änderungen“ mit *Weiter bearbeiten* und *Verwerfen und schließen*. Ein zweiter Druck verwirft. Eine solche Schutzlogik gab es vorher nicht, `Esc` verwarf Eingaben bisher kommentarlos. Schließen speichert, löscht oder ändert nie etwas.
  - Dokumentiert in der Tastenleiste jeder Ansicht und am Schließen-Knopf der Dialoge (`title`, `aria-keyshortcuts`). Nach dem Schließen mit `Esc` bleibt kein Bearbeitungszustand zurück.
- **Weichenstellung ein- und ausklappbar** (#31, [`10ea69a`]): Ein Knopf *Einklappen* / *Ausklappen* mit Pfeil im Kopf der Weichenstellung. Eingeklappt bleibt nur der Kopf mit der Anzahl stehen, Liste, Erklärung und *Alle nach Vorschlag verteilen* verschwinden. Ausgeklappt ist alles wie bisher, alle Aktionen funktionieren unverändert. Der Knopf ist ein echter Button mit `aria-expanded` und `aria-controls` und mit `Enter` und Leertaste bedienbar, der Fokus bleibt auf ihm. Der Zustand gilt je Browser (`woche.triage.collapsed.v1`, wie die zuletzt gewählte Ansicht) und überdauert Ansichtswechsel und Neuladen. Neue liegen gebliebene Aufgaben ändern ihn nicht, die Anzahl zählt mit.
- **Kategoriensuche über die Bezeichnung** (#30, [`40e6487`]): `#` im Suchfeld steht für eine Kategorie, gefunden über die **sichtbare Bezeichnung** und den Schlüssel. `#Gebe` findet *Glaube & Gebet*, `#Behörden`, `#behoerde` und `#behorde` finden *Behörden & Papiere*, `#Kinder` *Familie & Kinder*, `#ausfl` *Reisen & Ausflüge*.
  - Groß- und Kleinschreibung egal. Wortanfänge und Teilwörter zählen. Umlaute werden in beiden Schreibweisen verstanden (`ö` = `oe` = `o`), `ß` = `ss`, Zeichen wie `&` trennen Wörter. Treffer am Wortanfang gehen vor, Treffer mitten im Wort zählen nur, wenn nichts passend beginnt (ab drei Buchstaben).
  - Die Fokus-Suche in Tag und Woche filtert dann nach Kategorie, nicht nach Text. Eine Arbeitsaufgabe „Gebetsraum-Plan“ erscheint bei `#Gebe` also nicht. `#kategorie` und normale Wörter lassen sich kombinieren (`#gebe bibel`). Die passenden Kategorien erscheinen als Chips über den Treffern. Ein Klick macht den Filter eindeutig (`#beh` → `#verwaltung`).
  - Dieselbe Regel gilt in der Ideen-Suche und in der Schnellzeile (`#gebet` → *Glaube & Gebet*, wenn eindeutig).
  - Neues reines Modul `category-search.js`. Ein allgemeiner Mechanismus für alle Kategorien, kein Sonderfall.
- **Kategorien:** Die Kategorieliste entspricht bereits Zeichen für Zeichen der vorgegebenen Zielkonfiguration (15 Kategorien, gleiche Schlüssel, Bezeichnungen und Farben). Das prüft ein Test. Gegenüber dem ursprünglichen Stand mit 12 Kategorien sind *Reisen & Ausflüge*, *Glaube & Gebet* und *Behörden & Papiere* neu (#12). *Familie* heißt seitdem *Familie & Kinder*. Weitere Kategorien wurden nicht erfunden, weil die Zielkonfiguration verbindlich ist. Es ging keine Kategorie verloren, und bestehende Aufgaben behalten ihre Kategorie.
- **Fokus-Auswahl auch in der Tagesansicht** (#29, [`4942902`]): Das Fokus-Panel der Tagesansicht hat jetzt dasselbe Auswahlfeld wie die Woche, dieselbe Komponente (`fillFocusSelect`) und denselben Änderungs-Handler. Es listet **nur Aufgaben des angezeigten Kalendertages**: offene Aufgaben und den konkreten Termin jeder Serie an diesem Tag. Erledigte fehlen. Wechselst du den Tag, wechselt die Liste mit. An einem anderen Tag als heute stehen die Aufgaben da, sind aber gesperrt („nur heute startbar“), und ein Hinweis erklärt die Fokusregel. Ein laufender Timer erscheint als eigene Gruppe.
- **Gemeinsamer lokaler Datenspeicher** (#28, [`a25053a`], Stufe 2 aus `docs/synchronization-analysis.md`): Alle Browser und Profile auf diesem Computer arbeiten mit **einer** Datei, `%LOCALAPPDATA%\woche\state.json`. Kein Cloud-Dienst, keine Kosten, die Daten verlassen den Rechner nicht.
  - `serve.ps1` bietet `GET /api/state` und `PUT /api/state` mit **ETag/If-Match**. Wer mit einem veralteten Stand schreibt, bekommt `412` samt aktuellem Stand zurück. Die App führt dann mit `sync-merge.js` zusammen und schreibt erneut.
  - **Sicherheit:** nur `127.0.0.1`, Host-Prüfung (421), Origin-Prüfung, eigener Header `X-Woche-Client` (eine fremde Seite bräuchte dafür einen CORS-Preflight, den der Server nie beantwortet), `Sec-Fetch-Site`, nur `application/json` (415), `Content-Length` Pflicht (411) und höchstens 10 MB (413), `If-Match` Pflicht (428), Validierung als woche.-Dokument (400).
  - **Atomisches Schreiben** über `state.json.tmp` und `File.Replace`. **Sicherungen** unter `backups/` höchstens alle zehn Minuten vor dem Überschreiben, die letzten 30 bleiben. Eine beschädigte Datei wird immer gesichert, bevor sie ersetzt wird. **Wiederherstellen** im Datenmenü unter *Sicherungen der gemeinsamen Datei*, über die bekannte Import-Vorschau (zusammenführen oder ersetzen). Lesend: `GET /api/backups`, `GET /api/backups/<name>`.
  - Die App holt die Datei beim Start, alle 4 Sekunden bei sichtbarem Tab und beim Zurückkehren in das Fenster, schreibt Änderungen nach 0,4 Sekunden und zeigt im Datenmenü den Status (*aktiv*, *nur dieser Browser*, *nicht erreichbar*). `localStorage` bleibt Offline-Zwischenspeicher. Ist die Datei nicht erreichbar, arbeitet die App wie bisher und reicht Änderungen nach.
  - Ein neuer Browser mit der unberührten Beispielwoche übernimmt die gemeinsamen Daten, die Beispielwoche wird nicht hineingemischt. Laufender Timer und Fokus bleiben je Browser.
  - Neues Modul `shared-store.js`. `WOCHE_DATA_DIR` verlegt den Datenordner, `WOCHE_SHARED_STATE=off` schaltet die API ab. Die Testsuite nutzt beides und berührt die echte Datei nie.
  - Löst nebenbei das Port-Problem B12 für die Daten: Sie hängen nicht mehr am Origin.
- **Revisionen und Merge** (#26, [`9cff5e9`], Stufe 1 aus `docs/synchronization-analysis.md`):
  - Jede Aufgabe, Zeitbuchung und Idee trägt einen kleinen Revisionsblock `meta` mit Revisionszähler, Änderungszeitpunkt und **Zeitstempel je Feld**. Serien führen zusätzlich einen Zeitstempel **je Termin** (`meta.occ`). Gestempelt wird automatisch: `saveState` vergleicht mit dem zuletzt synchronisierten Stand und stempelt nur, was sich geändert hat.
  - Löschungen hinterlassen **Grabsteine** (`tombstones`, 90 Tage). Ein Grabstein schlägt jede ältere oder veraltete Kopie. Nur eine ausdrückliche Wiederherstellung (*Rückgängig* nach Loslassen oder Löschen, *Wiederherstellen*) bringt einen Datensatz zurück.
  - **Feldbasierter Merge** in einem neuen reinen Modul `sync-merge.js`: Ändern zwei Tabs verschiedene Felder, bleiben beide Änderungen erhalten. Ändern beide dasselbe Feld, gilt der neuere Stand, und der Tab, dessen Änderung verworfen wurde, zeigt einen Hinweis. Wurde ein Datensatz woanders gelöscht und hier danach geändert, gewinnt die Löschung, und der Hinweis bietet *Wiederherstellen* an.
  - `saveState` liest vor dem Schreiben neu und führt zusammen (behebt T7). Das `storage`-Ereignis **führt zusammen statt zu ersetzen**. Ein Schutz verhindert, dass zwei Tabs sich gegenseitig endlos antworten.
  - **Import mit Wahl**: *Zusammenführen* (behält die eigenen Daten, übernimmt Neueres aus der Datei) oder wie bisher *Alle Daten ersetzen*. Ersetzen wirkt jetzt auch gegen andere offene Tabs.
  - **Unbekannte Felder bleiben erhalten**: `normalizeState` reicht Felder einer neueren Version an Aufgaben, Buchungen, Ideen und auf oberster Ebene durch, statt sie zu verwerfen.
  - **Gerätelokaler Zustand getrennt**: Laufender Timer und gewählter Fokus liegen unter dem neuen Schlüssel `woche.device.v1`, nicht mehr im gemeinsamen Dokument. Tabs desselben Browsers teilen sie weiterhin. Bestehende Daten werden beim ersten Speichern übernommen.
  - Migration: Daten ohne Zeitstempel gelten als „älter als jede echte Änderung“ (Stempel 0), damit beim Umstieg keine Scheinkonflikte entstehen.

### Changed
- **JavaScript-Dateien in `js/`** (#33, [`7f2fdef`]): Die 18 Browser-Module liegen jetzt in `js/` statt im Projektstamm. Eine `src/`-Konvention gab es nicht, und `src/` legt einen Build-Schritt nahe, den `woche.` bewusst nicht hat. Deshalb `js/`. Im Stamm bleiben `index.html`, `styles.css`, Icons, `serve.ps1` und die Start-Skripte. Tests (`tests/`) und Werkzeug-Konfiguration (`package.json`, `tests/eslint.config.mjs`) bleiben, wo sie sind.
  - Angepasst: `index.html` (`js/app.js`), die Whitelist in `serve.ps1` (Module nur noch unter `js/`), `npm run lint` (`eslint … js`), `tests/eslint.config.mjs` (`js/**/*.js`), die Pfadfilter in `.github/workflows/quality.yml` (`js/**`), die Modul-Importe in den Tests und README (Projektstruktur, Architekturdiagramm).
  - Die relativen Importe zwischen den Modulen (`./…js`) bleiben gültig, weil alle Module zusammen umgezogen sind. Keine Zeile Geschäftslogik geändert. Git erkennt alle Dateien als Umbenennung.
  - Neue Tests prüfen: Jedes Modul wird unter `js/` ausgeliefert, unter dem alten Pfad gibt es `404`, und im Stamm liegt kein `.js` mehr.
  - CI-Zeitlimit von 15 auf 30 Minuten angehoben, weil die Suite mit den neuen Mehr-Tab- und Mehrbrowser-Tests lokal etwa 16 Minuten braucht.

### Fixed
- **Tagesrahmen-Änderung aktualisiert Kipppunkte & Fokusring in `styles.css`** (#35, [`9217178`]): Beim Ändern des Tagesrahmens im Lückenlotsen wird jetzt der gesamte Planungskontext (inkl. *Fristen im Blick*) sofort neu berechnet. Zudem korrigiert `styles.css` den Fokusring auf `.focus-category-chip` und `.triage-toggle` (`box-shadow: var(--focus-ring)` statt ungültigem `outline`).
- **Gemeinsamer Planungskontext in `renderAll()`** (#35, [`9217178`]): `buildCalibration`, `dailyCapacity`, 21-Tage-Lücken und Kipppunkte werden pro Render einmal statt mehrfach berechnet.
- **Veraltete Aufgabendialoge überschreiben keine neueren Daten mehr** (#27, [`1f446de`], Stufe 0, Befunde T1–T4 und B16 aus `docs/synchronization-analysis.md`):
  - Der Dialog merkt sich beim Öffnen, was er zeigt. Beim Speichern vergleicht er das mit dem aktuellen Stand, den andere Tabs inzwischen geändert haben können. Dafür nutzt er dieselbe Normalisierung wie der Merge in `sync-merge.js`.
  - **Nur woanders geändert:** Diese Felder bleiben erhalten, gespeichert wird nur, was im Dialog geändert wurde. Ein Hinweis sagt das.
  - **Dasselbe Feld hier und dort geändert:** Nichts wird gespeichert, bis du je Feld entscheidest (*Deine Eingabe* oder *Anderer Tab*). Alternativ *Aktuelle Version laden*.
  - **Woanders gelöscht:** Die Aufgabe wird **nie** von selbst neu angelegt, auch nicht mit neuer ID. Der Dialog erklärt das und bietet *Verwerfen* oder ausdrücklich *Wiederherstellen und speichern* (mit ihren Zeitbuchungen).
  - Schon während der Dialog offen ist, erscheint ein Hinweis, sobald die Aufgabe woanders geändert oder gelöscht wird. *Löschen* und *Erledigt* im Dialog melden eine bereits gelöschte Aufgabe, statt stumm abzubrechen.
  - **Rückgängig arbeitet über IDs:** *Erledigt*, *Auf heute legen*, *Termin überspringen* und *Serie beenden* nehmen nur zurück, was noch so ist, wie sie es hinterlassen haben. Sie setzen keine alten Objekte mehr ein.
  - Die Meldung „Daten aus einem anderen Tab übernommen“ verdrängt keinen Hinweis mehr, der noch *Rückgängig* anbietet.
  - Der bisher als `xfail` dokumentierte Test B16 (`test_edit_after_delete_in_other_tab`) läuft jetzt grün. Neue Tests in `tests/test_dialog_concurrency.py` decken ändern, löschen, beide gleichzeitig, verschiedene Felder, dasselbe Feld, aktuelle Version laden und ausdrückliches Wiederherstellen ab.
- **Aktionsleiste im Aufgabendialog** (#27, [`1f446de`]): Der Knopf „Änderungen speichern“ ragte schon vorher etwa 50 px über den Dialogrand (bekannte Einschränkung im README). Sobald der Fokus im Dialog wanderte, etwa auf die neuen Konfliktfelder, rutschte der ganze Inhalt seitlich weg. Die Leiste bricht jetzt um. Lange Werte in den Konfliktfeldern brechen ebenfalls um.
- **CI-Fehlschläge der PRs #29–#34 behoben.** Drei Ursachen, jede im verursachenden Branch behoben und nach oben gemergt:
  - Das CI-Zeitlimit von 15 Minuten war für die gewachsene Suite zu knapp. Es liegt jetzt schon ab #26 bei 30 Minuten.
  - `serve.ps1` lud den JSON-Serializer beim Start. Auf kalten Runnern antwortete der Testserver dadurch nicht innerhalb von 15 Sekunden. Der Serializer wird jetzt erst bei der ersten API-Anfrage geladen (#28), und die Fixture wartet bis zu 60 Sekunden.
  - Nach dem Schließen eines Dialogs verschiebt der Browser den Fokus erst beim nächsten Rendern. Eine schnelle Taste danach landete im verborgenen Feld. Der Fokus wird jetzt sofort aus dem Dialog genommen (#32).
  - Das `close`-Ereignis von `<dialog>` kommt asynchron. Nach `Esc` und sofortigem Wiederöffnen setzte der Aufräum-Handler den neuen Dialog zurück (#32). Ein Regressionstest ist ergänzt.

### Documentation
- **Trennung von User Documentation und Developer Documentation** (#36, [`83b6344`]):
  - **Root-`README.md`** auf einen kompakten Projekt-Einstieg mit Kurzübersicht, einem repräsentativen Screenshot und zwei getrennten Dokumentationszugängen (`docs/user/README.md` und `docs/developer/README.md`) verschlankt.
  - **Benutzerdokumentation (`docs/user/`):** Neu strukturiert in `README.md`, `getting-started.md`, `user-guide.md`, `planning-and-calendar.md`, `focus-mode.md`, `ideas-inbox.md`, `time-tracking.md`, `data-backup-and-restore.md`, `keyboard-shortcuts.md` und `faq.md` – vollständig frei von technischem Implementierungsjargon, inkl. aller 25 aktuellen Screenshots unter `docs/user/assets/screenshots/` (per `git mv` verschoben; `tests/readme_screenshots.py` auf den neuen Zielpfad angepasst).
  - **Entwicklerdokumentation (`docs/developer/`):** Neu strukturiert in `README.md` (mit verbindlichen Dokumentationsregeln und Link auf `CHANGELOG.md`), `development-setup.md`, `architecture.md`, `data-model.md`, `persistence-and-synchronization.md`, `api-reference.md`, `testing-and-ci.md`, `extending-and-workflow.md` und `technical-limitations.md`.
  - `tests/README.md` auf einen kompakten Verweis auf `docs/developer/testing-and-ci.md` gekürzt, um doppelte Pflege zu vermeiden. Alle historischen Dokumente (`CHANGELOG.md`, `docs/feature-ideas.md`, `docs/synchronization-analysis.md`, `docs/lueckenlotse-team-entscheidung.md`, `tests/BERICHT.md`) bleiben vollständig erhalten.
- **Dokumentation des neuen Stands** (#34, [`a2fc1ed`]): README mit gemeinsamem Speicher, Konfliktbehandlung, Kategorienübersicht (Schlüssel, Bezeichnung, Farben), Kategoriensuche, Fokus-Auswahl im Tag, einklappbarer Weichenstellung, Tastenkürzeln (`Alt+Q`, warum nicht `Strg+Q`), Projektstruktur mit `js/`, Architekturdiagramm mit den neuen Modulen und der Datei, Datenmodell (`meta`, `tombstones`, `woche.device.v1`), Server-Endpunkten der API, Abschnitt „Synchronisierung: Revisionen, Merge und gemeinsame Datei“, Benutzerhandbuch und aktualisierten Einschränkungen. `docs/synchronization-analysis.md` hat einen Abschnitt **Umsetzungsstand** mit den bewussten Abweichungen (fehlende Zeitstempel = 0, konvergenter Merge statt Web Lock). `tests/README.md` nennt die neuen Testdateien.
- **Screenshots neu erzeugt** aus der laufenden App (`tests/readme_screenshots.py`, Server mit gemeinsamem Speicher in einem Testordner). Neu sind `fokus-auswahl-tag.png`, `kategorie-suche.png`, `konflikt-dialog.png` (zwei echte Tabs), `dialog-schliessen.png`, `weichenstellung-eingeklappt.png` und `datenmenue.png`. Alle übrigen sind mit dem neuen Stand neu aufgenommen.
- **Changelog:** Die Einträge von #19 bis #24 stehen jetzt unter ihrem Datum. Sie kamen am 2026-11-23 mit #25 nach `develop`.

---

## [0.0.4] – 2026-11-23

Übernommen in `develop`: [`d2998a8`] (#13), [`e385247`] (#14, enthielt den Stapel #7 bis #12), [`920ced8`] (#15), [`066371e`] (#16), [`1080f03`] (#17), [`d02466a`] (#18), [`812a6cc`] (#25, enthielt den Stapel #19 bis #24).

Die Einzel-PRs #7 bis #12 wurden zuvor jeweils in ihren Basis-Branch gemergt. #18 und #25 wurden direkt in `develop` gemergt. #25 enthielt den ganzen Stapel #19 bis #24, deren eigene PRs danach noch offen standen.

### Added
- **Fristen mit Kipppunkt** (#23, [`3af0351`]), die Innovation aus der Multi-Agent-Analyse (siehe `docs/feature-ideas.md`): Eine Einzelaufgabe kann optional **spätestens fertig** am Tag X sein. Dialog-Feld *Spätestens fertig*, in der Schnellzeile `bis fr` / `bis 30.11.`. Der Planungstag bleibt davon getrennt. `woche.` rechnet rückwärts aus, an welchem Tag ein Start spätestens noch reicht (**Kipppunkt**). Grundlage ist nur die Zeit, die ein Tag wirklich hat: freie Lücken zwischen festen Terminen, gedeckelt durch die gelernte Tageskapazität, abzüglich bereits geplanter flexibler Arbeit. Realistische Dauer heißt Schätzung × persönlicher Zeitfaktor − erfasste Zeit. Mehrere Fristen teilen sich dieselbe Zeit.
  - Die Tagesansicht von heute zeigt **Fristen im Blick**: Aufgaben, deren Kipppunkt heute oder morgen ist, für die die Zeit schon nicht mehr reicht oder deren Frist vorbei ist. Dazu *Heute anfangen* oder *Fokus wählen*.
  - In der Tagesliste steht eine leise Zeile („Frist Fr · spätestens morgen anfangen“), im Dialog die Erklärung mit Bedarf und freier Zeit.
  - Die Weichenstellung schlägt keinen Tag nach der Frist vor und nennt eine abgelaufene Frist.
  - Nichts wird automatisch verschoben. Prognose, Lückenlotse und Kalender rechnen unverändert. Serien haben keine Frist. Horizont 21 Tage, Berechnung einmal pro Rendern.
  - Neues reines Modul `deadline.js`. Neues optionales Aufgabenfeld `deadline` (ISO-Datum oder `null`). Ältere Exporte ohne das Feld bleiben gültig. Ein älterer Build verwirft das Feld beim Laden.
- **Ideen-Inbox / Ideenparkplatz** (#22, [`3685082`]): ein eigener Bereich (Reiter **Ideen**, Taste `5`) für Gedanken, die noch keine geplante Aufgabe sind. Eine Idee braucht nur einen Titel. Notiz und Kategorie sind optional, Datum, Dauer, Priorität und Uhrzeit gibt es nicht.
  - **Schnell erfassen:** von überall mit `I` (kleiner Dialog, `Enter` parkt, die aktuelle Ansicht bleibt) oder im Feld oben in der Ideen-Ansicht. `#kategorie` funktioniert wie in der Schnellzeile, alles andere bleibt Text („morgen“ oder „1h“ werden in einer Idee nicht als Termin gelesen).
  - **Verwalten:** ansehen und bearbeiten (Klick auf die Zeile), durchsuchen (Titel, Notiz, Kategorie, Umlaute egal), archivieren, zurückholen, löschen, jeweils mit *Rückgängig*.
  - **Zur Aufgabe:** öffnet den normalen Aufgabendialog mit Titel, Notiz und Kategorie der Idee. Tag, Uhrzeit und Priorität wählst du dort. Erst beim Speichern wird die Idee archiviert und merkt sich „→ Aufgabe am …“. Abbrechen lässt sie geparkt.
  - **Getrennt von Aufgaben:** Ideen liegen in einer eigenen Liste `state.ideas`. Sie erscheinen nicht im Fokus, blockieren keine Kalenderzeit und zählen weder zur Wochenlast, zur Prognose, zur Weichenstellung noch zum Lückenlotsen.
  - Neues reines Modul `ideas.js`. `normalizeState` erhält die Ideen (validiert in `state-model.js`). Export und Import enthalten sie, die Import-Vorschau zählt sie. Ältere Exporte ohne Ideen importieren weiter mit leerer Inbox.
- **Suche in Tages- und Wochenansicht** (#21, [`db30144`]): Das Fokus-Panel der Tagesansicht hat jetzt dasselbe Suchfeld wie die Woche. In der Tagesansicht durchsucht es den angezeigten Tag, in der Wochenansicht die angezeigte Woche. Der Suchbegriff bleibt beim Wechsel zwischen Tag und Woche stehen und lässt sich mit × oder `Esc` löschen. `/` setzt den Cursor in das sichtbare Feld. Findet die Tagessuche nichts, bietet sie **In der ganzen Woche suchen** an. Beide Panels nutzen eine gemeinsame Implementierung, keine zweite Suche.
- **Lückenlotse** (#10, [`99c1c98`]): Die Tagesansicht berechnet die echten freien Lücken zwischen festen Terminen innerhalb eines Tagesrahmens und schlägt bis zu drei flexible Aufgaben vor, die realistisch in die nächste Lücke passen. Neues Modul `free-time.js`. Die Entscheidung des Teams dazu steht in `docs/lueckenlotse-team-entscheidung.md`.
- **Kalender** Tag/Woche/Monat mit festen Terminen (#9, [`96de8a6`]): Jede Aufgabe ist entweder *flexibel* oder hat eine *feste Uhrzeit*, unabhängig von der Priorität. Überschneidungen werden markiert. Freie Stellen anklicken oder Karten auf eine Uhrzeit ziehen plant einen Termin. Neues Modul `calendar.js`.
- **Wiederkehrende Aufgaben** (#8, [`7501a65`]): täglich, an Wochentagen, wöchentlich, zweiwöchentlich, monatlich oder individuell, mit Start- und Enddatum. Einzelne Termine lassen sich ändern, verschieben und überspringen. Neues Modul `recurrence.js`.
- **Suche im Fokusmodus** (#7, [`a9cd08a`]): filtert die offenen Aufgaben der Woche nach Titel, Kategorie, Notiz, Wochentag und Priorität.
- **Neue Kategorien** *Reisen & Ausflüge*, *Glaube & Gebet* und *Behörden & Papiere*, mit Symbolen für alle Kategorien (#12, [`d44e728`]).
- **Weichenstellung** (#13, [`2ab966e`], geschrieben am 2026-11-18): Offene Aufgaben der letzten 13 Tage bekommen in der Tagesansicht genau eine Entscheidung: *Heute*, *Vorschlag*, *Erledigt* oder *Loslassen*. Dazu kommen realistische Tageslast, deterministische Vorschläge, „Alle nach Vorschlag verteilen“ und ein Wanderer-Zähler (`deferrals`). Neues Modul `leftover-triage.js`.

### Changed
- **Export-Format:** Exporte enthalten zusätzlich `ideas`. Ein Build vor der Ideen-Inbox liest solche Exporte weiter, verwirft die Ideen aber beim Import.
- **Fokusmodus nur für heute** (#20, [`a6d00a1`]): Auswählen und starten lassen sich nur noch offene Aufgaben, die für den heutigen Kalendertag geplant sind, einschließlich heutiger Serientermine und auf heute verschobener Termine. Zukünftige und überfällige Aufgaben sind auch über Suche, Lückenlotse, Play-Knopf oder direkte Aufrufe nicht startbar. Die Regel liegt als reines Modul in `focus-policy.js`, die Prüfung sitzt zusätzlich in `startTimer` und `activateFocusTask`. Ein Hinweis bietet *Auf heute legen* an (mit Rückgängig). Ein laufender Timer von gestern läuft weiter. Die Tagesansicht zeigt immer den Fokus von heute, auch wenn ein anderer Tag angezeigt wird. Play-Knöpfe gibt es nur noch an heutigen Aufgaben. Die Fokus-Suche findet weiter die ganze Woche, Treffer anderer Tage öffnen aber die Details statt den Fokus zu setzen.
- Abhängigkeiten aktualisiert: `actions/checkout` 7 (#15, [`920ced8`]), Playwright ≥ 1.65.2 (#16, [`066371e`]), Secretlint 14.0.1 (#17, [`1080f03`]).

### Fixed
- **Speichern beim Rendern** (#20, [`a6d00a1`]): `renderFocus()` wählte und speicherte einen neuen Fokus, wenn der gespeicherte nicht in der angezeigten Woche lag. Zwei Tabs mit verschiedenen Wochen schrieben sich dadurch gegenseitig endlos den kompletten Bestand zurück (gemessen: 169 Schreibvorgänge in gut einer Sekunde). Schon das Blättern änderte den gespeicherten Fokus. Der Fokus wird jetzt nur noch abgeleitet.
- **Weichenstellung:** Die ganze Zeile einer liegen gebliebenen Aufgabe öffnet den vollständigen Aufgabendialog, nicht nur der Titel. Buttons in der Zeile (*Heute*, *Vorschlag*, *Erledigt*, *Loslassen*, *Kleiner machen*) behalten ihre eigene Aktion, markierter Text öffnet nichts. Die Zeile hat einen Hover- und Fokuszustand, und der Öffnen-Button liest Tag, Dauer und Kategorie für Screenreader mit (#19, [`0bdd27b`]).
- Liegen gebliebene Aufgaben lassen sich aus der Weichenstellung im vollständigen Aufgabendialog öffnen, bearbeiten und neu planen (#11, [`8684e0c`]).
- **Automatischer Tageswechsel** nach Mitternacht (#13, [`25ece22`], geschrieben am 2026-11-18): Tages- und Wochenansicht blieben vorher auf dem alten Tag. Neues Modul `day-clock.js` mit einem Timeout auf die nächste lokale Mitternacht plus Prüfung bei `visibilitychange`, `focus` und `pageshow`.
- Das Wanderer-Abzeichen bleibt auf schmalen Wochenkarten kompakt („4×“) (#13, [`aa90afa`]).

### Improved
- Zeitabhängige Tests unter Playwrights Fake-Clock sind auf dem Windows-Runner jetzt deterministisch: Timer-Toleranz, Polling aus Python und der native Drag-Test als nicht-strikter `xfail` ([`de8bbb6`], [`dc268f7`], [`a107d63`], [`d16569d`]). Die Fixes wurden per Merge durch den ganzen Stapel gereicht.
- `recurrence.js`, `calendar.js` und `free-time.js` werden mit den Lint-Regeln für Browser-Module geprüft ([`999ab7f`], [`d438152`], [`4f9f0fe`]).

### Documentation
- **Abschließende Dokumentation** (#25, [`4ab3c32`]): Die README beschreibt den fertigen Stand: fünf Ansichten, Ideen-Inbox, Fristen mit Kipppunkt, Fokus nur heute, Suche in Tag und Woche. Neu ist der Abschnitt **Wie alles zusammenhängt** (Idee → Aufgabe → Fokus → Zeiterfassung → Zeitfaktor, Kapazität, Lückenlotse, Kipppunkt, Weichenstellung). Aktualisiert wurden Benutzerhandbuch (Rückblick ist Taste `4`, nicht `3`), Architekturdiagramm, Datenmodell, Einschränkungen (mehrere Tabs, Kipppunkt) und Erweiterungen (Verweis auf `docs/feature-ideas.md`). `tests/README.md` nennt die neuen Testdateien.
- **Screenshots neu erzeugt** mit `tests/readme_screenshots.py` aus der laufenden App, mit erfundenen Daten: Ideen, Fristen, feste Termine. Neu sind `ideen.png`, `idee-parken.png`, `kipppunkte.png`, `fokus-suche.png`, `lueckenlotse.png`, `kalender-woche.png`, `day-full.png` und `mobile-ideen.png`. Entfernt wurden veraltete Bilder ohne Verweis: `kalender-monat`, `liegen-geblieben-*`, `tag-gesamt`, `wiederholung-dialog` und der alte Ordner `screenshots/`.
- **`docs/synchronization-analysis.md`** (#24, [`e4edf5b`]): Analyse, wie `woche.` sich mit mehreren Tabs, Browsern, Profilen und Geräten verhält. Sie zeigt, wo die Daten liegen, wo Änderungen verloren gehen können (offener Dialog, Löschen in einem anderen Tab, Speichern beim Rendern), welche Optionen es gibt (von gehärteten Tabs bis zum eigenen Backend, mit Aufwand, Kosten, Komplexität und Zuverlässigkeit), wie Konflikte zu behandeln sind, und gibt eine Empfehlung in Stufen. Es wurde keine Synchronisierungsinfrastruktur gebaut.
- **`docs/feature-ideas.md`** (#24, [`e4edf5b`]): alle Ideen der fünf Subagents (Produkt, UX, Architektur, Innovation, Review) mit Bewertungsmatrix, Status (implementiert, empfohlen, zurückgestellt, verworfen) und Begründung. Dazu der konsolidierte Vorschlag für „Fristen mit Kipppunkt“. Die Datei dient als Produktideen-Backlog.
- `CHANGELOG.md` eingeführt, mit der rekonstruierten Historie seit dem ersten Commit (#18, [`d02466a`]).
- README grundlegend überarbeitet: Überblick, Szenarien, Benutzerhandbuch, Architektur und Datenmodell. Erste README-Screenshots unter `docs/assets/screenshots/` sowie das Skript `tests/readme_screenshots.py`, das sie aus der laufenden App erzeugt (#13, [`51b8bf6`], geschrieben am 2026-11-19).
- Screenshots der neuen Planungsfunktionen für das Review ([`6210f58`]).

---

## [0.0.3] – 2026-11-18

Übernommen in `develop`: [`ad76a59`] (Schnellzeile und Zeiterfassung, direkt gemergt), [`39ceba2`] (#4), [`ae53fc8`] (#5), [`4c0c08d`] (#6).

### Added
- **Schnellzeile** ([`3135c18`]): legt eine Aufgabe in einem Satz an (`Steuer morgen 1,5h #finanzen !`) und erkennt Tag, Dauer, Uhrzeit, Kategorie und Priorität. Ein lernender Kategorievorschlag nutzt ein Wörterbuch und frühere Titel. Neues Modul `quick-entry.js`.
- **Zeiterfassung ohne Timer** ([`3135c18`]): Zeit lässt sich manuell nachtragen, mit Arbeitsdatum und Notiz, und korrigieren. Neues Modul `time-entries.js`. *Abgeleitet:* Seit diesem Commit sind Buchungen (`sessions`) die Quelle für `task.spent`.

### Changed
- Abhängigkeiten aktualisiert: `actions/setup-python` 5 → 7 (#4, [`39ceba2`]), Playwright ≥ 1.65.1 (#5, [`ae53fc8`]), `minimatch` und `eslint` (#6, [`4c0c08d`]).

---

## [0.0.2] – 2026-11-16

Übernommen in `develop` (direkte Commits): [`39c347b`], [`9266134`].

### Added
- **Wochen-Wetter / Prognose** ([`39c347b`]): persönlicher Zeitfaktor aus Schätzung gegen gemessene Dauer, insgesamt und je Kategorie, Tageskapazität aus den letzten Wochen und eine Monte-Carlo-Wahrscheinlichkeit, dass der Wochenplan aufgeht. Neues Modul `insights.js`.
- **Darstellung Hell/Dunkel** („Wochenblatt“ / „Nachtausgabe“), wählbar über das Menü ([`9266134`]).

### Changed
- **Redesign** der Wochenplanung ([`9266134`]): neues Layout und Stylesheet, gestalterische Tests in `tests/test_design.py`.

---

## [0.0.1] – 2026-11-09

Übernommen in `develop` (direkte Commits): [`816aa02`] bis [`a3cc755`]. PR #3 wurde auf GitHub erst am 2026-11-16 als gemergt markiert (Fast-Forward), seine Commits lagen aber schon seit dem 2026-11-09 auf `develop`.

### Added
- **Ausgangsstand** ([`816aa02`]): lokaler Wochen-Tracker mit Aufgaben, Kategorien, Fokus-Timer, Rückblick, Drag & Drop, JSON-Export/-Import und Beispielwoche. Persistenz in `localStorage`, Auslieferung durch den PowerShell-Server `serve.ps1`, Testsuite mit pytest und Playwright.
- **Import-Vorschau** und wöchentliche Backup-Erinnerung (#3, [`67bfa8c`]).
- **Qualitäts-Workflow** in GitHub Actions (ESLint, Secretlint, PSScriptAnalyzer, pytest) und Dependabot (#3, [`cea43d4`]; zusammengeführt aus dem nicht gemergten #1).

### Changed
- `app.js` in ES-Module aufgeteilt (`date-utils.js`, `state-model.js`, `utils.js` u. a.) ([`a3cc755`]).

### Security
- Lokaler Server gehärtet (#3, [`395960b`]; zusammengeführt aus dem nicht gemergten #2): Prüfung des `Host`-Headers (421 bei fremdem Host), Datei-Whitelist, Sicherheits-Header (CSP, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`) und ein Shutdown-Endpunkt nur per `POST` mit passendem Origin, eigenem Header und `Sec-Fetch-Site: same-origin`.

### Fixed
- Überholte `xfail`-Markierung des nativen Drag-Tests entfernt ([`b529d95`]).

<!-- Commit-Links (von `npm run changelog:day` gepflegt) -->
[`01101e5`]: https://github.com/TEMKENG/woche/commit/01101e5
[`066371e`]: https://github.com/TEMKENG/woche/commit/066371e
[`0bdd27b`]: https://github.com/TEMKENG/woche/commit/0bdd27b
[`1080f03`]: https://github.com/TEMKENG/woche/commit/1080f03
[`10ea69a`]: https://github.com/TEMKENG/woche/commit/10ea69a
[`1f446de`]: https://github.com/TEMKENG/woche/commit/1f446de
[`25ece22`]: https://github.com/TEMKENG/woche/commit/25ece22
[`2ab966e`]: https://github.com/TEMKENG/woche/commit/2ab966e
[`3135c18`]: https://github.com/TEMKENG/woche/commit/3135c18
[`3685082`]: https://github.com/TEMKENG/woche/commit/3685082
[`395960b`]: https://github.com/TEMKENG/woche/commit/395960b
[`39c347b`]: https://github.com/TEMKENG/woche/commit/39c347b
[`39ceba2`]: https://github.com/TEMKENG/woche/commit/39ceba2
[`3af0351`]: https://github.com/TEMKENG/woche/commit/3af0351
[`40e6487`]: https://github.com/TEMKENG/woche/commit/40e6487
[`4942902`]: https://github.com/TEMKENG/woche/commit/4942902
[`4ab3c32`]: https://github.com/TEMKENG/woche/commit/4ab3c32
[`4c0c08d`]: https://github.com/TEMKENG/woche/commit/4c0c08d
[`4f9f0fe`]: https://github.com/TEMKENG/woche/commit/4f9f0fe
[`51b8bf6`]: https://github.com/TEMKENG/woche/commit/51b8bf6
[`6210f58`]: https://github.com/TEMKENG/woche/commit/6210f58
[`62a2de9`]: https://github.com/TEMKENG/woche/commit/62a2de9
[`67bfa8c`]: https://github.com/TEMKENG/woche/commit/67bfa8c
[`7501a65`]: https://github.com/TEMKENG/woche/commit/7501a65
[`758302e`]: https://github.com/TEMKENG/woche/commit/758302e
[`7f2fdef`]: https://github.com/TEMKENG/woche/commit/7f2fdef
[`812a6cc`]: https://github.com/TEMKENG/woche/commit/812a6cc
[`816aa02`]: https://github.com/TEMKENG/woche/commit/816aa02
[`83b6344`]: https://github.com/TEMKENG/woche/commit/83b6344
[`8684e0c`]: https://github.com/TEMKENG/woche/commit/8684e0c
[`89df951`]: https://github.com/TEMKENG/woche/commit/89df951
[`8fd688b`]: https://github.com/TEMKENG/woche/commit/8fd688b
[`920ced8`]: https://github.com/TEMKENG/woche/commit/920ced8
[`9217178`]: https://github.com/TEMKENG/woche/commit/9217178
[`9266134`]: https://github.com/TEMKENG/woche/commit/9266134
[`96de8a6`]: https://github.com/TEMKENG/woche/commit/96de8a6
[`999ab7f`]: https://github.com/TEMKENG/woche/commit/999ab7f
[`99c1c98`]: https://github.com/TEMKENG/woche/commit/99c1c98
[`9cff5e9`]: https://github.com/TEMKENG/woche/commit/9cff5e9
[`a107d63`]: https://github.com/TEMKENG/woche/commit/a107d63
[`a25053a`]: https://github.com/TEMKENG/woche/commit/a25053a
[`a2fc1ed`]: https://github.com/TEMKENG/woche/commit/a2fc1ed
[`a3cc755`]: https://github.com/TEMKENG/woche/commit/a3cc755
[`a6d00a1`]: https://github.com/TEMKENG/woche/commit/a6d00a1
[`a9cd08a`]: https://github.com/TEMKENG/woche/commit/a9cd08a
[`aa90afa`]: https://github.com/TEMKENG/woche/commit/aa90afa
[`ad76a59`]: https://github.com/TEMKENG/woche/commit/ad76a59
[`ae53fc8`]: https://github.com/TEMKENG/woche/commit/ae53fc8
[`b529d95`]: https://github.com/TEMKENG/woche/commit/b529d95
[`b59b891`]: https://github.com/TEMKENG/woche/commit/b59b891
[`cea43d4`]: https://github.com/TEMKENG/woche/commit/cea43d4
[`d02466a`]: https://github.com/TEMKENG/woche/commit/d02466a
[`d16569d`]: https://github.com/TEMKENG/woche/commit/d16569d
[`d2998a8`]: https://github.com/TEMKENG/woche/commit/d2998a8
[`d438152`]: https://github.com/TEMKENG/woche/commit/d438152
[`d44e728`]: https://github.com/TEMKENG/woche/commit/d44e728
[`db30144`]: https://github.com/TEMKENG/woche/commit/db30144
[`dc268f7`]: https://github.com/TEMKENG/woche/commit/dc268f7
[`de8bbb6`]: https://github.com/TEMKENG/woche/commit/de8bbb6
[`e385247`]: https://github.com/TEMKENG/woche/commit/e385247
[`e4edf5b`]: https://github.com/TEMKENG/woche/commit/e4edf5b
[`22be663`]: https://github.com/TEMKENG/woche/commit/22be663
[`ede1276`]: https://github.com/TEMKENG/woche/commit/ede1276
[`83d4907`]: https://github.com/TEMKENG/woche/commit/83d4907
[`41f7fd1`]: https://github.com/TEMKENG/woche/commit/41f7fd1
[`158d38a`]: https://github.com/TEMKENG/woche/commit/158d38a
