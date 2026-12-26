# `woche.`

**Ein ruhiger, lokaler Wochen-Tracker für alles, was du vorhast, und alles, was du geschafft hast.**

`woche.` plant deine Woche auf einem Blatt, lernt aus deinen eigenen Zeitbuchungen, wie lange Aufgaben wirklich dauern, und zeigt dir ehrlich, ob dein Plan aufgeht. Kein Konto, keine Cloud, keine KI-Abhängigkeit, kein Build zum Starten – der Plan liegt lokal auf deinem Computer und steht dort allen Browsern über eine gemeinsame Datei zur Verfügung. Die Desktop-App kann offene Aufgaben für 15 Minuten über einen [QR-Code im eigenen WLAN](docs/user/data-backup-and-restore.md#aufgaben-am-handy-bearbeiten) freigeben.

![Tagesansicht von woche. mit Fokus-Timer, Tagesleiste, Schnellzeile und Lückenlotse](docs/user/assets/screenshots/day-view.png)

---

## Warum `woche.`?

Klassische To-do-Listen kennen nur „offen“ und „erledigt“. `woche.` trennt bewusst **Ideen**, **Planungstag**, **Frist** und **feste Uhrzeit** und macht auf Basis deiner realen Arbeitszeiten sichtbar, **was du wann sinnvoll erledigen kannst** – bevor eine Woche überbucht ist oder eine Frist kippt.

## Funktionsübersicht

- **Fünf Ansichten:** Tag (`1`), Woche (`2`), Kalender (`3`), Rückblick (`4`) und Ideen-Inbox (`5`) – im hellen *Wochenblatt* oder dunklen *Nachtausgabe*-Design.
- **Wiederkehr-Gedächtnis:** erkennt aus deinen erledigten Aufgaben, was sich unbemerkt wiederholt (Friseur alle 6 Wochen, Kfz-Steuer jedes Jahr), und schlägt es rechtzeitig mit deiner echten Dauer vor. Mit einem Klick wird daraus eine Aufgabe oder eine Serie. Die Erkennung läuft vollständig lokal.
- **Planungsassistenten:** **Sehendes Umplanen** (`M`, Live-Auswirkung auf Termine, Lücken, Kapazität & Fristen), **Fristen mit Kipppunkt**, **Lückenlotse**, **Weichenstellung** für Liegengebliebenes und **Wochen-Wetter**.
- **Fokus & Zeiterfassung:** Fokusmodus streng für heute, Fokus- und Kategoriensuche (`/` mit `#`), Fokus-Timer über Neuladen & Mitternacht hinweg sowie manuelles Nachtragen.
- **Termine & Routinen:** Feste Uhrzeiten im Kalender, flexible Aufgaben, wiederkehrende Serien und die **Schnellzeile** (`S`) für Aufgaben in einem Satz.
- **100 % lokal & plattformübergreifend:** Als installierbare App für **Windows, macOS, Linux und Android** (mit automatischen Desktop-Updates) oder klassisch im Browser – mit automatischen Sicherungen sowie Export und Import (*Zusammenführen* oder *Ersetzen*).

## Technologien in Kurzform

HTML5 · CSS3 (Custom Properties, Hell/Dunkel) · Vanilla JavaScript (native ES-Module unter `js/`, ohne Frontend-Bundler) · **Tauri v2** (Rust-Backend für Desktop & Android) · lokaler PowerShell-Server (`windows/serve.ps1`) · `localStorage` + gemeinsame lokale JSON-Datei mit feldbasiertem Merge · pytest + Playwright, Cargo Tests, ESLint, Secretlint, PSScriptAnalyzer.

---

## Dokumentation

### Für Benutzer
Hier findest du verständliche Schritt-für-Schritt-Anleitungen zur Einrichtung, Bedienung und Nutzung aller Funktionen – ohne technisches Vorwissen.

👉 **[Benutzerhandbuch öffnen (`docs/user/README.md`)](docs/user/README.md)**

- [Erste Schritte (App-Installation, Starten, Beenden, Autostart)](docs/user/getting-started.md)
- [Alltag mit `woche.`](docs/user/user-guide.md)
- [Planung, Kalender & Assistenten](docs/user/planning-and-calendar.md)
- [Ziele (Idee → Ziel → Aufgaben)](docs/user/goals.md)
- [Daten, Backup & mehrere Browser](docs/user/data-backup-and-restore.md)
- [Tastaturkürzel](docs/user/keyboard-shortcuts.md)

### Für Entwickler
Hier findest du die technische Architektur, das Datenmodell, die Synchronisierungs- und API-Referenz, Test- und CI-Anleitungen sowie Hinweise zum Erweitern der App.

👉 **[Entwicklerdokumentation öffnen (`docs/developer/README.md`)](docs/developer/README.md)**

- [Entwicklungsumgebung einrichten](docs/developer/development-setup.md)
- [Architektur & Projektstruktur](docs/developer/architecture.md)
- [Datenmodell & Migrationen](docs/developer/data-model.md)
- [Persistenz & Synchronisierung](docs/developer/persistence-and-synchronization.md)
- [Testing & CI/CD](docs/developer/testing-and-ci.md)
- [Code- & API-Referenz (generiert via `npm run docs:api`)](docs/developer/code-reference/index.md)
- [Desktop-, Android- & Weekly-Release (Tauri v2)](docs/developer/desktop-mobile-release.md)
- [Änderungsprotokoll (`CHANGELOG.md`)](CHANGELOG.md)

### Dokumentationswebsite lokal starten (MkDocs Material)

Im Projektordner einmalig `python -m pip install -r requirements-docs.txt` ausführen. Für die Vorschau der vorhandenen Seiten genügt danach:

```powershell
python -m mkdocs serve
```

[http://127.0.0.1:8000/](http://127.0.0.1:8000/) öffnen. Änderungen an Markdown-Dateien lädt der Browser automatisch nach. Mit `Strg+C` beenden.

Nach Codeänderungen die [Referenz](docs/developer/code-reference/index.md) aktualisieren und die Website prüfen (Node-Abhängigkeiten zuvor mit `npm ci` installieren):

```powershell
npm run build
npm run docs:api
python -m mkdocs build --strict
```

Der [Doku-Workflow](.github/workflows/docs.yml) erzeugt die API-Referenz vor dem Build neu. Pull Requests prüfen die Website, veröffentlichen sie aber nicht. Relevante Pushes auf `develop` und manuelle Läufe auf `develop` veröffentlichen die Website auf GitHub Pages.
