# woche.

Ein ruhiger Wochen-Tracker für alles, was du **vorhast** – und alles, was du **geschafft hast**.

## Starten

**Am einfachsten:** `start.bat` doppelklicken. Der lokale Server öffnet die App automatisch im Browser. Läuft der Server bereits, wird nur die App geöffnet.

Alternativ kannst du `index.html` direkt öffnen. Für zuverlässiges Speichern über Browser-Neustarts hinweg ist der Start über `start.bat` empfohlen.

Keine Installation, keine Abhängigkeiten, kein Konto. Alles bleibt in deinem Browser.

## Autostart

**Der Windows-Autostart ist eingerichtet.** Ab der nächsten Windows-Anmeldung startet der lokale Server unsichtbar und öffnet die App automatisch im Browser.

- Status prüfen: `autostart.ps1 -Action status`
- Autostart entfernen: `autostart-entfernen.bat` doppelklicken
- Autostart erneut einrichten: `autostart-installieren.bat` doppelklicken

Wenn du den Ordner `woche` verschiebst, entferne den Autostart vorher und richte ihn am neuen Ort erneut ein.

## Beenden

- In der App: `…` → **App beenden**. Der Server wird gestoppt, die Daten bleiben gespeichert.
- Ohne geöffnete App: `beenden.bat` doppelklicken.
- Im manuell geöffneten Konsolenfenster: `Ctrl+C` beendet den Server jetzt zuverlässig.

Wichtig: `Ctrl+C` beendet den Server, nicht den Browser-Tab. Der bereits geladene Tab bleibt offen und kann normal geschlossen werden.

## Vorschau

![Wochenansicht](screenshots/desktop-woche.png)

![Wochenrückblick](screenshots/desktop-rueckblick.png)

## Was drin ist

- **Wochenboard** von Montag bis Sonntag mit Aufgaben, Kategorien, Dauer und Priorität
- **Schnellzeile** über Tagesliste und Board: `Steuer morgen 1,5h #finanzen !` plant eine Aufgabe in einem Satz. Erkannt werden Tag (`heute`, `morgen`, `freitag`, `fr.`, `24.11.`), Dauer mit Einheit (`45min`, `1,5h`, `1h30`), `#kategorie` (auch abgekürzt) und `!` für hohe Priorität. Ohne `#` schlägt woche. die Kategorie aus einem kleinen Wörterbuch und deinen eigenen früheren Titeln vor. `Enter` plant, `Strg+Enter` öffnet alle Felder, `Esc` leert.
- **Fokus-Timer**, der auch nach einem Neuladen weiterläuft – inklusive Zeitprotokoll
- **Zeiterfassung ohne Timer**: In jeder Aufgabe Zeit nachtragen (`45`, `1:30`, `1,5 h`), mit Datum und Notiz, Buchungen korrigieren oder löschen. Timer- und manuelle Buchungen zählen gleichberechtigt; jede Buchung zählt an dem Tag, an dem gearbeitet wurde (ein Timer über Mitternacht wird geteilt). Erledigtes ohne Zeit bietet „Zeit eintragen“ an.
- **Wochenrückblick** mit Erledigungsquote, Fokuszeit pro Tag, Kategorien und allen Sessions
- **Wochen-Wetter**: woche. lernt aus deinen gemessenen Aufgaben, wie lange Dinge bei dir wirklich dauern (persönlicher Zeitfaktor je Kategorie), simuliert die offenen Aufgaben der Woche und zeigt, wie wahrscheinlich dein Plan aufgeht und welcher Tag überbucht ist. Liegengebliebenes holst du mit einem Klick auf heute; beim Planen zeigt der Aufgabendialog die realistische Dauer. Die Prognose startet nach 5 erledigten Aufgaben mit Fokus-Timer und rechnet nur lokal.
- **Aufgaben verschieben** per Drag & Drop auf einen anderen Tag
- **Lokal gespeichert** via `localStorage`; Export und Import als JSON über das Menü `…`
- Tastatur: `S` Schnellzeile, `N` neue Aufgabe, `←` / `→` Tag bzw. Woche wechseln, `1` / `2` / `3` Tag, Woche, Rückblick, `T` heute, `Esc` schließen
- **Darstellung**: „Wochenblatt“-Gestaltung mit hellem Papier und dunkler „Nachtausgabe“; folgt dem System oder wird über `…` → **Darstellung** fest auf Hell oder Dunkel gestellt

### Kategorien

Arbeit, Familie, Privat, Soziales, Haushalt, Finanzen, Orga, Gesundheit, Erholung, Lernen, Kreativ und Sonstiges.

Die beim ersten Start sichtbare Beispielwoche lässt sich über `…` → **Alle Daten löschen** entfernen.

## Daten und Backup

Aufgaben, Zeiten und Sessions liegen im `localStorage` des Browsers unter `http://127.0.0.1:4173`. Ein Windows-Neustart löscht sie nicht.

Damit die Daten erhalten bleiben:

- woche. möglichst immer über Port **4173** öffnen
- die Website-Daten für `127.0.0.1` nicht löschen
- für ein Backup `…` → **Daten exportieren** nutzen

## Technik

Der Kern sind drei Dateien – ohne Build-Schritte und ohne Framework:

```text
index.html              Oberfläche & SVG-Icons
styles.css              Layout, Typografie, responsive Ansichten
app.js                  Datenmodell, Rendering, Timer, Persistenz
insights.js             Zeitfaktor, Tageskapazität, Wochenprognose (reine Funktionen)
time-entries.js         Zeitbuchungen: Tagesaufteilung, Validierung, Ableitung der erfassten Zeit
quick-entry.js          Schnellzeile: Satz-Parser und lernender Kategorievorschlag
serve.ps1               lokaler Static-Server, Shutdown- und Health-Endpunkt
start.bat               sichtbarer Starter
start-hidden.vbs        unsichtbarer Starter für den Autostart
autostart.ps1           Autostart einrichten / entfernen / prüfen
autostart-*.bat         Doppelklick-Helfer für den Autostart
beenden.bat             Server beenden
woche.ico               App-Icon
```

Die App läuft in aktuellen Versionen von Chrome, Edge und Firefox.
