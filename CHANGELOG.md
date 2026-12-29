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

- **Schema-Registry & Vorwärtskompatibilität (`js/schema-registry.js`):** Zentrale deklarative Felddefinitionen für Aufgaben, Ideen/Ziele und Zeitbuchungen (inkl. Dialogfelder, Konflikt-Labels und unverändertem Durchreichen unbekannter Felder).
- **Verfügbarkeits-Schicht (`js/availability.js`):** Tagesrahmen pro Wochentag und Abwesenheits-Zeiträume (z. B. Urlaub) direkt im Lückenlotsen.
- **Tagesband mit Passform-Echo (`js/day-band.js`):** Proportionales Tagesband im Lückenlotsen; Klick auf eine freie Lücke hebt passende Aufgaben hervor.
- **ICS-Termin-Brücke (`js/ics-bridge.js`):** Lokaler Read-only-Import von `.ics`-Dateien (inkl. `DURATION`, Ganztages-Events und `DAILY`/`WEEKLY`-`RRULE`) als Lücken-Blocker.
- **Energie- & Fokus-Resonanz (`js/focus-resonance.js`):** Deterministische Ableitung starker Fokusfenster aus eigenen Zeitbuchungen mit ruhigem Hinweis auf passenden Vorschlägen.

### Changed

- Controller-Module `23-ziele-system.js` (`23a`/`23b`/`23c`) und `01-zustand-speicher-kern.js` (`01a`/`01b`) für tokenoptimiertes, paralleles Arbeiten aufgeteilt (max. Teilgröße 27,1 KB statt 45,6 KB) und Symbolindex `src/INDEX.md` um `js/`-Exporte und `index.html`-Anker erweitert.

### Documentation

- Agenten-Restrukturierungsbericht mit Vorher/Nachher-Szenarien (`docs/developer/agent-restrukturierung-bericht.md`) sowie fünf neue Feature-Detailseiten unter `docs/features/` angelegt und Feature-Katalog aktualisiert.
- Dokumentationsgenerator von MkDocs Material auf Zensical (`zensical.toml`) umgestellt; lokale Offline-Mermaid-Diagramme und das Wochenblatt-/Nachtausgabe-Theme bleiben erhalten.

---

## [0.1.3] – 2026-12-27

Lokale Desktop-Version für Windows mit Ziel-Hierarchie, Tiptap-Editor und neuen Planungsassistenten.

### Added

- **Ziele mit Unterzielen (Hierarchie):** Ziele lassen sich beliebig tief verschachteln, per Drag & Drop oder Menü verschieben, ein-/ausklappen und wieder herauslösen; Fortschritt, Zielcockpit und Ziel-Flugbahn eines Oberziels fassen alle Unterziele zusammen.
- **Wochenfahrplan („Woche durchplanen“):** Schlägt eine realistische Verteilung flexibler Wochenaufgaben auf freie Tage vor – einzeln oder gesammelt übernehmbar, mit Rückgängig (`js/week-plan.js`).
- **Tagesdrehbuch („Feierabend realistisch“):** Rechnet offene Tagesaufgaben im Lückenlotsen chronologisch in freie Lücken ein und nennt den realistischen Feierabend sowie Aufgaben, die heute nicht mehr passen.
- **Wiedereinstiegs-Zettel (`task.nextStep`):** Merkt optional nach dem Stoppen des Timers den nächsten Schritt und zeigt ihn im Fokusbereich, Lückenlotsen und in der Weichenstellung.
- **Temporärer Handyzugriff:** Die Desktop-App gibt offene Aufgaben bei Bedarf per QR-Code für 60 Minuten im eigenen WLAN frei; Änderungen vom Handy landen direkt im gemeinsamen Speicher.
- **Wochen-Leporello** ([`868d7c9`]): Einzelne oder vergangene Tage lassen sich im Wochenboard per Falz-Button oder `F` (`Shift+F` öffnet alle) gerätelokal auf 44 px falten; offene Spalten bieten Notiz-Vorschau, `±15m`-Schätzungs-Stepper und direkten Fokus-Start (`js/leporello.js`).
- **200 lokale Icons:** Die Icon-Auswahl bietet 200 Offline-Symbole mit Suche nach den 15 Standardkategorien.
- **Prioritäten, Serien & Skill:** Prioritätszeichen, verknüpfte Serien mit nächstem Termin, der Skill `cloud-geraet` sowie die Abhängigkeits-Updates aus #73 bis #75.

### Changed

- **Tiptap Rich-Text-Editor:** Notizfelder nutzen Tiptap mit Live-Markdown-Formatierung (`#`, `-`, `[ ]`, `**fett**`, `_kursiv_`, `~~durchgestrichen~~`), korrigierter Checklisten-Darstellung und Syntax-Platzhalter.
- **Aufgeräumte Windows-Skripte:** Alle Windows-Start-, Beenden- und Autostart-Skripte liegen gebündelt im Ordner `windows/` mit angepassten Verweisen und aktualisierter Autostart-Verknüpfung.

### Fixed

- **Qualitätsprüfung:** Die Tests erkennen offene Aufgaben nach dem Neuladen korrekt; Importprüfungen decken den vollständigen Datenersatz ab, und der Lückenlotse wird unabhängig von der Ladezeit geprüft.
- **Ziel-Hierarchie & UI:** Drag & Drop in der Zielliste, Einklappen von Unterzielen, Aggregation im Zielcockpit und Ausrichtung von Tiptap-Checklisten behoben.

### Documentation

- `docs/feature-ideas.md` ist als kompakter Agenten-Katalog entschlackt (ohne Machbarkeitsspalte in der Innovationsmatrix), `docs/features/` enthält ausführliche Benutzerseiten mit Screenshots, und `lueckenlotse-team-entscheidung.md` sowie `synchronization-analysis.md` sind integriert und entfernt.
- Die MkDocs-Dokumentation übernimmt die Farben der App („Wochenblatt“ / „Nachtausgabe“), rendert Mermaid-Diagramme offline im lokalen Browser und dokumentiert alle aktuellen Funktionen.
- Veralteter `performance-report.md` und zugehörige Benchmark-Skripte/Rohdaten entfernt.

---

## [0.1.2] – 2026-12-14

Übernommen in `develop`: [`ba29d97`].

### Documentation

- **Handbücher und API-Referenz:** Stornieren, Icons, Zod und der lokale Doku-Start sind beschrieben. GitHub Pages erzeugt die Referenz beim Build neu und prüft interne Sprungziele.

### Improved

- **Datenprüfung:** Zod prüft lokal gespeicherte Daten und Importe nach gemeinsamen Regeln, damit ungültige Einträge erkannt und ältere Sicherungen weiterhin gelesen werden.

### Added

- **Icons:** 80 offline verfügbare Symbole für Aufgaben, Ziele und Ideen. Neue Aufgaben übernehmen das Symbol ihrer Vorlage als unabhängige Kopie.

- **Aufgaben stornieren:** Einzelaufgaben und Serientermine bleiben sichtbar und reaktivierbar, geben Folgeaufgaben frei und zählen separat im Rückblick. Ältere Clients zeigen stornierte Einzelaufgaben offen und überspringen stornierte Termine.

- **Hinweis auf neue Versionen in der App:** Ist der Desktop-Updater nicht aktiv (Android, unsignierte Builds), fragt `woche.` beim Start die neueste GitHub-Version ab und zeigt bei Bedarf einen Hinweis mit **„Herunterladen“**, der die Release-Seite öffnet (`js/release-check.js`, `tauri-plugin-opener` mit Freigabe nur für `github.com/TEMKENG/woche`, CSP erlaubt `api.github.com`). Im Browser und offline passiert nichts. Geräte mit 0.1.1 oder älter bekommen den Hinweis noch nicht.
- **Android-Update direkt aus der App:** Auf Android lädt **„Update laden“** im Versionshinweis die neue `.apk` direkt aus dem Release, statt nur die Release-Seite zu öffnen. Android fragt dann einmal „Aktualisieren?“, die App wird drüberinstalliert und die Daten bleiben erhalten. Voraussetzung ist ein fester Android-Keystore in den GitHub-Secrets, den `scripts/android-keystore-einrichten.ps1` einmalig anlegt und hinterlegt; ohne ihn warnt der Release-Workflow jetzt sichtbar, weil die APK dann mit einem Einmal-Schlüssel signiert wird und sich nicht drüberinstallieren lässt.

### Changed

- **Kleinere Quelldateien für schnellere und günstigere Agentenarbeit:** Der Controller `js/app.js` (408 KB) und `styles.css` (215 KB) liegen jetzt in 35 bzw. 32 thematischen Teilen unter `src/app/` und `src/styles/`; `npm run build` verkettet sie unverändert zu den bisherigen Dateien, Pre-Commit-Hook und Quality-Workflow prüfen die Übereinstimmung. Das Laufzeitverhalten ist byteidentisch.

### Documentation

- Sieben herstellerunabhängige Checklisten unter `skills/` führen vom Aufgaben-Router direkt zu den relevanten Dateien und Prüfungen.

- **Kompakte Agentenregeln:** `AGENTS.md` und `agent.md` mit Aufgaben-Router, Symbolindex `src/INDEX.md`, gezielter Testauswahl (`npm run test:affected`) und drei Skills unter `.claude/skills/` (Änderung, Tagesabschluss, Cloud/Gerät); Detailverträge in `docs/developer/vertraege.md`, Sitzungsprotokoll aus `agent.md` entfernt.

---

## [0.1.1] – 2026-12-09

Übernommen in `develop`: [`c53db0a`] (#60), [`bf73900`] (#61).

### Added
- **Zielcockpit für Ziele und Ideen** (#61, [`771d2af`], [`ab9e568`]): Optionales Dashboard mit Lagebild (Fortschrittsringe, Aufgabenverteilung, Kennzahlen, Erkenntnisse, „Als Nächstes möglich“), Verlaufskurve und Wochenrhythmus, interaktivem Abhängigkeitsgraphen, Aufgabenboard und filterbarer Historie. Historische Aussagen stammen ausschließlich aus gespeicherten Zeitpunkten, Zeitbuchungen und Änderungsstempeln; fehlende Daten werden als Lücke benannt, nie ergänzt.
- **Abhängigkeiten zwischen Aufgaben** (#61, [`771d2af`]): Aufgaben können festhalten, auf welchen anderen sie aufbauen (optionales Feld `dependsOn`, synchronisiert wie andere Felder, Kreise werden verhindert, Rückgängig möglich).
- **Eigene Kategorien & Titelkopie** (#59, [`d19071d`]): Kategorien anlegen, umbenennen, archivieren und wiederherstellen, ohne bestehende Zuordnungen zu verlieren; sämtliche Aufgabentitel eines Ziels oder einer Idee auf einmal kopieren.
- **Ziel-Flugbahn & Sehendes Vorrats-Einplanen** (#58, [`b330f60`]): Zeitgewichteter Ziel-Fortschritt, EDF-Kapazitätsprüfung gegen freie Restzeit und Vorrats-Dialog (`#poolDialog` / Taste `U`) zum konfliktfreien Einplanen ungeplanter Ziel- und Ideenaufgaben sowie Zurücklegen über den Verschiebe-Dialog.
- **Pflicht-Zeiterfassung beim Abschließen** (#58, [`b330f60`]): Abschließen einer Aufgabe erfragt oder bestätigt zuerst die tatsächlich aufgewendete Arbeitszeit (`#completeTaskDialog`), auch ohne zuvor gestarteten Timer, ohne Doppelbuchung bereits erfasster Zeiten und mit Abbruch- sowie Rückgängig-Schutz.
- **Optionale Aufgabenplanung in Zielen & Ideen** (#58, [`b330f60`]): Aufgaben innerhalb von Zielen und Ideen lassen sich wahlweise sofort einplanen, ungeplant (`day: null`) parken und später bei erhaltener Verknüpfung sichtbar bearbeiten, erledigen oder einplanen.
- **Ziele aus Ideen** (#48, [`a8e9640`]): Ziele mit Status, verknüpften Aufgaben und automatisch abgeleitetem Fortschritt.
- **21-Tage-Prognose** (#48, [`e4a850c`]): Erkennt Überlastungswellen und schlägt konfliktfreie Aufgaben zum Vorziehen vor; Änderungen lassen sich rückgängig machen.
- **Wiederkehr-Erinnerungen** (#40, [`41f7fd1`]): Einzelaufgaben werden anhand ihres bisherigen Rhythmus rechtzeitig erneut vorgeschlagen.

### Changed
- **Ziele und Ideen als Atlas** (#61, [`ab9e568`]): Kompakter, sortier- und filterbarer Index mit Fortschrittsringen und Statusgruppen links, das gewählte Ziel bzw. die gewählte Idee mit Aufgabenmosaik, Aufgabenfilter und gruppierten Listen rechts. Bleibt auch bei hunderten Zielen oder Ideen übersichtlich; auf schmalen Bildschirmen wechseln Index und Detail. Die isometrische Kopfgrafik der Ziele entfällt zugunsten von Kennzahlen.
- **Versionierung nach Übernahmetag** (#43, [`fa95128`]): Tagesabschlüsse pflegen Version und Changelog; Releases verwenden die Paketversion.
- **Abhängigkeiten aktualisiert** (#48, [`6b89949`]; #58, [`b330f60`]): actions/checkout 7, secretlint 14.1.0 und axe-playwright-python ≥ 0.1.9; Dev-Abhängigkeiten cross-spawn 7.1.2 (#49) und minimatch 11.0.10 (#50); Dependabot-Updates für `android-actions/setup-android` v4, `eslint` ^10.16.0, `@tauri-apps/cli` ^2.13.0 und `playwright` ≥ 1.65.3 übernommen.
- **Remote-Qualitätsprüfungen begrenzt** (#48, [`4904f72`]): automatisch nur für relevante PRs nach `main`, vor Releases manuell auslösbar.
- **CI-Tests stabilisiert** (#48, [`4904f72`]): vermeiden Portkonflikte; lokale Schnellprüfung, vollständige Suite im Quality-Workflow.

### Improved
- **Klarere Aufgabenplanung und Zielübersicht** (#59, [`d19071d`]): Neue Ziel-/Ideenaufgaben bleiben standardmäßig ungeplant; erläuterte Planungsauswahl verhindert versehentliche Tagesbelegung. Gruppierte Aufgabenlisten halten auch große Ziele übersichtlich, und überarbeitete Dunkelmodus-Kontraste verbessern die Lesbarkeit in Ansichten und Dialogen.
- **Bedienoberfläche & Ziele-Kopf** (#58, [`b330f60`]): Besserer Dark-Mode-Kontrast auf Lime-Schaltflächen (`--on-accent`), sofort sichtbare Fokusringe ohne Übergangsflimmern, überlaufssichere Dialoge, bereinigter Brand-Link sowie eine zeigerreaktive isometrische Linien-Grafik in der Ziele-Ansicht (`prefers-reduced-motion`-konform).
- **Bedienoberfläche** (#41, [`158d38a`]): besserer Kontrast, weniger Überlauf und größere Touch-Flächen.
- **Leistung** (#39, [`83d4907`]): Große Planungen zeichnen nur die sichtbare Ansicht. Details im [Performance-Bericht](docs/developer/performance-report.md).

### Fixed
- **Markierter Text im Dunkelmodus lesbar** (#61, [`ab9e568`]): Textauswahl nutzt in beiden Themes ein eigenes Farbpaar mit ausreichendem Kontrast, auch in Eingabefeldern.
- **Rückgängig über offenen Dialogen** (#61, [`ab9e568`]): Die Rückgängig-Meldung bleibt auch über geöffneten Dialogen (z. B. dem Zielcockpit) sichtbar und bedienbar.
- **Titelkopie folgt Filter und Gruppen** (#61, [`1a5ebb0`]): „Aufgabentitel kopieren“ übernimmt nur die gerade sichtbaren Aufgaben, also bei aktivem Aufgabenfilter nur die Treffer. Jede Gruppe (Eingeplant, Noch ohne Tag, Erledigt) hat zusätzlich eine eigene Schaltfläche „Kopieren“.
- **Erledigte Aufgaben im Rückblick anklickbar** (#61, [`1a5ebb0`]): Ein Klick auf eine erledigte Aufgabe öffnet sie wieder im Aufgabendialog, etwa um die Beschreibung nachzulesen.
- **Pre-Commit-Hook unter Linux** (#61, [`dd7bb2f`], [`bb2ab7e`]): Versionierter Hook `.githooks/pre-commit` mit LF-Zeilenenden und Ausführungsrecht, abgesichert durch `.gitattributes`; Aktivierung per `git config core.hooksPath .githooks`. `serve.ps1` liefert JS-Module jetzt auch unter Linux-PowerShell aus.
- **Stabile Aufgabengruppen** (#59, [`d19071d`]): Ein- und ausgeklappte Zielgruppen behalten ihre Darstellung auch bei unmittelbar folgenden Aktualisierungen.
- **Import ungeplanter Aufgaben & Ziffernkürzel `6`** (#58, [`b330f60`]): `prepareImport` akzeptiert ungeplante Aufgaben (`day: null`) mit gültiger Ziel- oder Ideen-Verknüpfung; Taste `6` wechselt direkt in die Ziele-Ansicht.
- **PowerShell-Serverstart unter PowerShell-7-Umgebung:** `serve.ps1` berechnet seinen Build-Fingerprint direkt über `.NET` statt `Get-FileHash`, sodass der Start aus `pwsh`-Elternprozessen (wie GitHub Actions) nicht mehr an fremden `PSModulePath`-Einträgen scheitert; `wait_health` bricht bei vorzeitigem Prozessende sofort ab.
- **Fokus-Suche** (#39, [`83d4907`]): Die Tagesansicht aktualisiert die Treffer beim Tageswechsel.
- **Start nach Updates** (#42, [`ede1276`]): Veraltete lokale Server werden ersetzt; bei Ladefehlern zeigt `woche.` eine Abhilfe.
- **Tauri-Speicher** (#38, [`22be663`]): macOS und Linux verwenden den gemeinsamen Speicher; `state.json` wird atomar ersetzt.
- **Audit-Prüfung** (#41, [`158d38a`]): Das Audit-Skript läuft wieder und meldet keine axe-core-Verstöße.

### Documentation
- **Kategorien-Erweiterungsworkflow** (#59, [`d19071d`]): Entwickleranleitung erklärt eigene Kategorien und mitgelieferte Standards getrennt, damit Zuordnungen und Synchronisierung erhalten bleiben.
- **Feature-Discovery-Regel für Agenten** (#58): Alle in einer Runde gefundenen futuristischen Ideen künftig grob (Titel + 1–2 Sätze) in `docs/feature-ideas.md` festhalten, damit Folgerunden darauf aufbauen können.
- **System Map für Agenten:** Belegte Kernkarten, Änderungswege und Bereichsverträge erleichtern die sichere Orientierung im Repository; ein Test erkennt veraltete Links, Indizes und Quellzitate.
- **Dokumentationswebsite und Repository-Karte** (#48, [`d9e87c7`]): MkDocs mit Ziel-Anleitung und generierten Code-Referenzen.

---

## [0.1.0] – 2026-11-25

Übernommen in `develop`: [`758302e`] (#37). Mit diesem Stand erhielt `woche.` erstmals eine Versionsnummer.

### Added
- **Desktop- und Android-Apps** (#37, [`01101e5`]): Tauri-Versionen für Windows, macOS, Linux und Android mit gemeinsamem lokalem Speicher, Backups, Update-Prüfung und wöchentlichem Release.
- **Einheitliche Versionierung und Release-Doku** (#37, [`01101e5`]): `package.json` ist die Versionsquelle; Benutzer- und Entwickleranleitungen wurden ergänzt.

---

## [0.0.5] – 2026-11-24

Übernommen in `develop`: [`89df951`] (#34, mit #26–#33), [`62a2de9`] (#35), [`b59b891`] (#36).

### Added
- **Auswirkungs-Kompass** (#35, [`9217178`]): Bewertet Verschiebungen anhand von Terminen, Tageskapazität und Fristen und schlägt konfliktfreie Alternativen vor.
- **Gemeinsamer Speicher und Konfliktschutz** (#26, [`9cff5e9`]; #27, [`1f446de`]; #28, [`a25053a`]): Änderungen werden zwischen Tabs zusammengeführt; Löschungen, Dialogkonflikte und Wiederherstellungen bleiben nachvollziehbar.
- **Fokus-Auswahl und Kategorie-Suche** (#29, [`4942902`]; #30, [`40e6487`]): Fokus lässt sich für den angezeigten Tag wählen; `#` filtert nach Kategorien.
- **Bedienhilfen** (#31, [`10ea69a`]; #32, [`8fd688b`]): Weichenstellung einklappbar; Dialoge lassen sich mit `Alt+Q` schließen, ohne ungespeicherte Eingaben zu verwerfen.

### Changed
- **Modulstruktur** (#33, [`7f2fdef`]): Browsermodule liegen gesammelt in `js/`.

### Fixed
- **Planung und Darstellung** (#35, [`9217178`]): Änderungen am Tagesrahmen aktualisieren Kipppunkte sofort; Fokusringe sind korrigiert.

### Improved
- **Teststabilität und Linting** (#34, [`de8bbb6`], [`dc268f7`], [`a107d63`], [`d16569d`], [`999ab7f`], [`d438152`], [`4f9f0fe`]): Zeitabhängige Tests laufen zuverlässiger; Browsermodule werden einheitlich geprüft.

### Documentation
- Benutzer- und Entwicklerdoku getrennt und aktualisiert (#34, [`a2fc1ed`]; #36, [`83b6344`]).

---

## [0.0.4] – 2026-11-23

Übernommen in `develop`: [`d2998a8`] (#13), [`e385247`] (#14, mit #7–#12), [`920ced8`] (#15), [`066371e`] (#16), [`1080f03`] (#17), [`d02466a`] (#18), [`812a6cc`] (#25, mit #19–#24). #18 und #25 wurden direkt gemergt.

### Added
- **Fristen mit Kipppunkt** (#23, [`3af0351`]): Zeigt, wann eine Aufgabe spätestens beginnen muss, damit ihre Frist noch erreichbar ist.
- **Ideen-Inbox** (#22, [`3685082`]): Gedanken unabhängig von Aufgaben sammeln, durchsuchen und später in Aufgaben umwandeln.
- **Kalender und Lückenlotse** (#9, [`96de8a6`]; #10, [`99c1c98`]): Feste Termine planen und freie Zeitfenster für flexible Aufgaben nutzen.
- **Wiederholungen und Fokus-Suche** (#7, [`a9cd08a`]; #8, [`7501a65`]): Wiederkehrende Aufgaben und Suche nach Aufgaben der Woche.
- **Kategorien und Weichenstellung** (#12, [`d44e728`]; #13, [`2ab966e`]): Weitere Kategorien sowie klare Entscheidungen für liegen gebliebene Aufgaben.
- **Suche in Tag und Woche** (#21, [`db30144`]): Treffer richten sich nach dem angezeigten Zeitraum.

### Changed
- **Fokus nur für heute** (#20, [`a6d00a1`]): Timer lassen sich nur für offene Aufgaben des aktuellen Tages starten. Exporte enthalten nun auch Ideen (#22, [`3685082`]).
- **Abhängigkeiten aktualisiert:** actions/checkout 7 (#15, [`920ced8`]), Playwright ≥ 1.65.2 (#16, [`066371e`]) und Secretlint 14.0.1 (#17, [`1080f03`]).

### Fixed
- Fokus wird beim Rendern nicht mehr gespeichert (#20, [`a6d00a1`]); Tageswechsel, Weichenstellung und ihre Bedienelemente reagieren zuverlässig (#11, [`8684e0c`]; #13, [`25ece22`], [`aa90afa`]; #19, [`0bdd27b`]).

### Documentation
- Benutzerhandbuch, README und Screenshots aktualisiert; Sync-Analyse und Ideen-Backlog ergänzt (#13, [`51b8bf6`]; #18, [`d02466a`]; #24, [`e4edf5b`]; #25, [`4ab3c32`], [`6210f58`]).

---

## [0.0.3] – 2026-11-18

Übernommen in `develop`: [`ad76a59`] (direkt), [`39ceba2`] (#4), [`ae53fc8`] (#5), [`4c0c08d`] (#6).

### Added
- **Schnellzeile und manuelle Zeiterfassung** ([`3135c18`]): Aufgaben in natürlicher Kurzform anlegen und Arbeitszeit nachtragen oder korrigieren.

### Changed
- **Abhängigkeiten aktualisiert:** actions/setup-python 7 (#4, [`39ceba2`]), Playwright ≥ 1.65.1 (#5, [`ae53fc8`]) sowie minimatch und ESLint (#6, [`4c0c08d`]).

---

## [0.0.2] – 2026-11-16

Übernommen in `develop` (direkte Commits): [`39c347b`], [`9266134`].

### Added
- **Wochen-Prognose** ([`39c347b`]): Zeitfaktor, Tageskapazität und Wahrscheinlichkeit, dass der Wochenplan aufgeht.
- **Hell- und Dunkelmodus** ([`9266134`]): Zwei wählbare Darstellungen für die Wochenplanung.

### Changed
- **Redesign der Wochenplanung** ([`9266134`]).

---

## [0.0.1] – 2026-11-09

Übernommen in `develop` (direkte Commits): [`816aa02`] bis [`a3cc755`]. PR #3 wurde später als gemergt markiert; seine Commits lagen bereits am 2026-11-09 auf `develop`.

### Added
- **Erster Wochenplaner** ([`816aa02`]): Aufgaben, Fokus-Timer, Rückblick, Drag & Drop und JSON-Import/-Export.
- **Import-Vorschau, Backups und CI** (#3, [`67bfa8c`], [`cea43d4`]): Regelmäßige Sicherung und automatisierte Qualitätsprüfungen.

### Changed
- **JavaScript in Module aufgeteilt** ([`a3cc755`]).

### Security
- **Lokalen Server gehärtet** (#3, [`395960b`]): Host-/Origin-Prüfungen, Asset-Whitelist, Sicherheits-Header und abgesicherter Shutdown.

### Fixed
- Überholte Markierung eines Drag-Tests entfernt ([`b529d95`]).
<!-- Commit-Links (von `npm run changelog:day` gepflegt) -->
[`01101e5`]: https://github.com/TEMKENG/woche/commit/01101e5
[`066371e`]: https://github.com/TEMKENG/woche/commit/066371e
[`0bdd27b`]: https://github.com/TEMKENG/woche/commit/0bdd27b
[`1080f03`]: https://github.com/TEMKENG/woche/commit/1080f03
[`10ea69a`]: https://github.com/TEMKENG/woche/commit/10ea69a
[`158d38a`]: https://github.com/TEMKENG/woche/commit/158d38a
[`1f446de`]: https://github.com/TEMKENG/woche/commit/1f446de
[`22be663`]: https://github.com/TEMKENG/woche/commit/22be663
[`25ece22`]: https://github.com/TEMKENG/woche/commit/25ece22
[`2ab966e`]: https://github.com/TEMKENG/woche/commit/2ab966e
[`3135c18`]: https://github.com/TEMKENG/woche/commit/3135c18
[`3685082`]: https://github.com/TEMKENG/woche/commit/3685082
[`395960b`]: https://github.com/TEMKENG/woche/commit/395960b
[`39c347b`]: https://github.com/TEMKENG/woche/commit/39c347b
[`39ceba2`]: https://github.com/TEMKENG/woche/commit/39ceba2
[`3af0351`]: https://github.com/TEMKENG/woche/commit/3af0351
[`40e6487`]: https://github.com/TEMKENG/woche/commit/40e6487
[`41f7fd1`]: https://github.com/TEMKENG/woche/commit/41f7fd1
[`4904f72`]: https://github.com/TEMKENG/woche/commit/4904f72
[`4942902`]: https://github.com/TEMKENG/woche/commit/4942902
[`4ab3c32`]: https://github.com/TEMKENG/woche/commit/4ab3c32
[`4c0c08d`]: https://github.com/TEMKENG/woche/commit/4c0c08d
[`4f9f0fe`]: https://github.com/TEMKENG/woche/commit/4f9f0fe
[`51b8bf6`]: https://github.com/TEMKENG/woche/commit/51b8bf6
[`6210f58`]: https://github.com/TEMKENG/woche/commit/6210f58
[`62a2de9`]: https://github.com/TEMKENG/woche/commit/62a2de9
[`67bfa8c`]: https://github.com/TEMKENG/woche/commit/67bfa8c
[`6b89949`]: https://github.com/TEMKENG/woche/commit/6b89949
[`7501a65`]: https://github.com/TEMKENG/woche/commit/7501a65
[`758302e`]: https://github.com/TEMKENG/woche/commit/758302e
[`7f2fdef`]: https://github.com/TEMKENG/woche/commit/7f2fdef
[`812a6cc`]: https://github.com/TEMKENG/woche/commit/812a6cc
[`816aa02`]: https://github.com/TEMKENG/woche/commit/816aa02
[`83b6344`]: https://github.com/TEMKENG/woche/commit/83b6344
[`83d4907`]: https://github.com/TEMKENG/woche/commit/83d4907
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
[`a8e9640`]: https://github.com/TEMKENG/woche/commit/a8e9640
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
[`d9e87c7`]: https://github.com/TEMKENG/woche/commit/d9e87c7
[`db30144`]: https://github.com/TEMKENG/woche/commit/db30144
[`dc268f7`]: https://github.com/TEMKENG/woche/commit/dc268f7
[`de8bbb6`]: https://github.com/TEMKENG/woche/commit/de8bbb6
[`e385247`]: https://github.com/TEMKENG/woche/commit/e385247
[`e4a850c`]: https://github.com/TEMKENG/woche/commit/e4a850c
[`e4edf5b`]: https://github.com/TEMKENG/woche/commit/e4edf5b
[`ede1276`]: https://github.com/TEMKENG/woche/commit/ede1276
[`fa95128`]: https://github.com/TEMKENG/woche/commit/fa95128
[`b330f60`]: https://github.com/TEMKENG/woche/commit/b330f60
[`d19071d`]: https://github.com/TEMKENG/woche/commit/d19071d
[`1a5ebb0`]: https://github.com/TEMKENG/woche/commit/1a5ebb0
[`771d2af`]: https://github.com/TEMKENG/woche/commit/771d2af
[`ab9e568`]: https://github.com/TEMKENG/woche/commit/ab9e568
[`bb2ab7e`]: https://github.com/TEMKENG/woche/commit/bb2ab7e
[`bf73900`]: https://github.com/TEMKENG/woche/commit/bf73900
[`c53db0a`]: https://github.com/TEMKENG/woche/commit/c53db0a
[`dd7bb2f`]: https://github.com/TEMKENG/woche/commit/dd7bb2f
[`ba29d97`]: https://github.com/TEMKENG/woche/commit/ba29d97
[`868d7c9`]: https://github.com/TEMKENG/woche/commit/868d7c9
