# Daten, Backup & mehrere Browser

Alle deine Aufgaben, Zeitbuchungen und Ideen bleiben vollständig auf deinem eigenen Computer. Es werden keine Daten ins Internet übertragen, und es gibt kein Benutzerkonto.

![Datenmenü: gemeinsamer Speicher aktiv, Export, Import und Sicherungen](assets/screenshots/datenmenue.png)

---

## Wo deine Daten liegen

Wenn du `woche.` wie empfohlen über **`start.bat`** (oder den Autostart) startest, speichert die App deine Daten automatisch in **einer gemeinsamen Datei auf deinem Computer** – zusätzlich zum Zwischenspeicher deines Browsers.

Das hat zwei große Vorteile im Alltag:
1. **Browser-Daten löschen kostet nichts mehr:** Selbst wenn du im Browser Verlauf und Website-Daten löschst, holt `woche.` beim nächsten Start automatisch deinen vollständigen Stand aus der gemeinsamen Datei zurück.
2. **Alle Browser auf diesem Computer sehen denselben Stand:** Du kannst `woche.` abwechselnd oder gleichzeitig in Chrome, Edge, Firefox oder verschiedenen Browserprofilen nutzen.

Den aktuellen Status siehst du jederzeit oben rechts unter **`…`** → **Deine Daten** (*aktiv*, *nur dieser Browser* oder *nicht erreichbar*).

---

## Mehrere Tabs und Browser gleichzeitig nutzen

Du kannst `woche.` problemlos in mehreren Tabs oder mehreren Browsern auf demselben Computer gleichzeitig geöffnet haben:

- **Änderungen erscheinen automatisch:** Zwischen Tabs desselben Browsers siehst du Änderungen sofort; in einem anderen Browser erscheinen sie nach wenigen Sekunden (oder sofort, sobald du wieder in das Fenster wechselst).
- **Zusammenführen statt Überschreiben:** Änderst du in einem Fenster den Titel einer Aufgabe und in einem anderen Fenster ihren Tag, bleiben beide Änderungen erhalten.
- **Schutz für offene Aufgabendialoge:** Wenn ein anderer Tab eine Aufgabe ändert, während du sie gerade im Dialog bearbeitest, erscheint ein ruhiger Hinweis. Haben beide Seiten dasselbe Feld geändert, entscheidest du je Feld (*Deine Eingabe* oder *Anderer Tab*) – oder lädst mit einem Klick die aktuelle Version.

![Aufgabendialog bei gleichzeitiger Änderung in zwei Tabs](assets/screenshots/konflikt-dialog.png)

- **Gelöschtes bleibt gelöscht:** Wurde eine Aufgabe in einem anderen Fenster gelöscht, legt ein noch offener Dialog sie nicht versehentlich wieder an. Du kannst verwerfen oder sie ausdrücklich samt Zeitbuchungen wiederherstellen.
- **Was je Browser getrennt bleibt:** Ein laufender Fokus-Timer, die gewählte Fokusaufgabe, deine Darstellung (Hell/Dunkel), die gewählte Ansicht und dein Tagesrahmen gelten jeweils pro Browser.

---

## Daten exportieren (persönliches Backup)

Einmal pro Woche erinnert dich `woche.` daran, eine Sicherungskopie außerhalb des Programms abzulegen (z. B. auf einem USB-Stick oder in deinem persönlichen Backup-Ordner).

1. Klicke oben rechts auf **`…`**.
2. Wähle **Daten exportieren**.
3. Speichere die heruntergeladene Sicherungsdatei an einem sicheren Ort.

Sie enthält alle deine Aufgaben, Zeitbuchungen und Ideen.

---

## Daten importieren: Zusammenführen oder Ersetzen

1. Klicke oben rechts auf **`…`** → **Daten importieren**.
2. Wähle eine zuvor exportierte Sicherungsdatei aus.
3. `woche.` zeigt dir zuerst eine **Vorschau** mit Anzahl der Aufgaben, Erledigten, Zeiteinträge, Ideen und dem Zeitraum. Bis zu deiner Bestätigung bleibt dein aktueller Stand vollständig unverändert.
4. Entscheide dich für eine der beiden Möglichkeiten:
   - **Zusammenführen:** Behält deine aktuellen Daten und übernimmt aus der Datei alles, was neu oder neuer ist (ideal zum Abgleich zwischen zwei Computern).
   - **Alle Daten ersetzen:** Stellt exakt den Stand der Datei her und ersetzt alle vorhandenen Wochen.

---

## Automatische Sicherungen wiederherstellen

Wenn du `woche.` über `start.bat` nutzt, legt das Programm vor größeren Änderungen automatisch **Sicherungen der gemeinsamen Datei** an (höchstens alle zehn Minuten, die letzten 30 Stände bleiben erhalten).

Hast du versehentlich etwas überschrieben oder gelöscht:
1. Klicke oben rechts auf **`…`** → **Sicherungen der gemeinsamen Datei**.
2. Wähle einen früheren Zeitpunkt aus der Liste.
3. Es öffnet sich die vertraute Import-Vorschau: Wähle **Zusammenführen** oder **Alle Daten ersetzen**.

---

## Einschränkungen im Alltag

- **Ein Computer:** Die gemeinsame Datei verbindet Browser und Profile auf *demselben* Windows-Computer. Zwischen zwei verschiedenen Computern oder einem Smartphone werden Daten nicht automatisch synchronisiert – dafür steht dir **Export** und **Import → Zusammenführen** zur Verfügung.
- **Ohne lokalen Server:** Öffnest du `index.html` direkt ohne `start.bat`, speichert jeder Browser nur für sich allein, und es stehen keine automatischen Dateisicherungen zur Verfügung.
