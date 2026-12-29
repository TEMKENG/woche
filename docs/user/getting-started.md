# Erste Schritte

Diese Anleitung erklärt, wie du `woche.` als **installierbare App** (Windows, macOS, Linux und Android) oder klassisch im **Windows-Browser** startest, beendest und nach deinen Wünschen einrichtest.

---

## Option A: Als App installieren (empfohlen)

Du kannst `woche.` wie jedes andere Programm direkt auf deinem Computer oder Android-Handy installieren – ganz ohne Browser-Tabs und ohne Konto.

Für kurze Änderungen am Handy genügt die Desktop-App auf dem PC. Im selben vertrauenswürdigen WLAN kannst du über **Daten und Optionen → Handy verbinden** einen [QR-Code für den Handybrowser](data-backup-and-restore.md#aufgaben-am-handy-bearbeiten) öffnen.

### Herunterladen
Öffne die **[Release-Seite von `woche.`](https://github.com/TEMKENG/woche/releases/latest)** und lade die passende Datei für dein Gerät herunter:

| Gerät / System | Datei | Hinweise zur Installation |
|---|---|---|
| **Windows** | `woche._…_x64-setup.exe` *(empfohlen)* oder `.msi` (`de-DE`, `en-US`, `fr-FR`) | Doppelklicken und Sprache wählen (**Deutsch**, **English** oder **Français**). Keine Admin-Rechte nötig. Bei der blauen Windows-SmartScreen-Meldung auf *„Weitere Informationen“ → „Trotzdem ausführen“* klicken. |
| **macOS** | `woche._…_universal.dmg` | Öffnen und `woche.` in den Ordner **Programme** ziehen. Beim ersten Start Rechtsklick → *Öffnen*. |
| **Linux** | `.deb` oder `.AppImage` | `.deb` per Software-Center/Doppelklick installieren oder `.AppImage` ausführbar machen. |
| **Android** | `woche-v…-android-arm64.apk` | Auf dem Handy antippen und einmalig *„Aus dieser Quelle zulassen“* bestätigen. |

### Gut zu wissen
- **Automatischer Start mit Windows:** Bei der Windows-Installation (`.exe` und `.msi`) wird `woche.` direkt in den Windows-Autostart eingetragen und bei einer Deinstallation sauber wieder entfernt. Du kannst den Autostart jederzeit unter *Windows-Einstellungen → Apps → Autostart* ein- oder ausschalten.
- **Bestehende Daten bleiben erhalten:** Wenn du `woche.` vorher auf demselben Windows-PC im Browser genutzt hast, übernimmt die installierte Desktop-App deine Aufgaben, Zeiten und Ideen sofort automatisch.
- **Automatische Updates (Desktop):** Sobald am Ende einer Woche eine neue Version erscheint, weist dich `woche.` nach dem Start ruhig per Hinweis darauf hin – ein Klick auf **„Aktualisieren“** installiert das Update direkt. Auf Android zeigt der Hinweis **„Update laden“** und lädt die neue `.apk` direkt herunter. Öffne sie nach dem Download und bestätige **„Aktualisieren“**; deine Daten bleiben erhalten. Beim ersten Mal fragt Android einmalig, ob die App (bzw. der Browser) Apps installieren darf.
- **Beenden:** Einfach das Fenster schließen oder oben rechts auf **`…`** → **App beenden** klicken.

---

## Option B: Klassisch im Browser starten (Windows, ohne Installation)

### Voraussetzungen

- **Betriebssystem:** Windows (mit dem vorinstallierten Windows PowerShell)
- **Browser:** ein aktueller Microsoft Edge, Google Chrome oder Mozilla Firefox
- **Kein Konto, kein Internet, keine Installation nötig:** `woche.` läuft vollständig lokal auf deinem Rechner.

### Anwendung starten

1. Öffne den Ordner von `woche.`.
2. Doppelklicke auf **`windows/start.bat`**.

Die App startet auf deinem Computer und öffnet sich automatisch im Browser unter `http://127.0.0.1:4173/`.

- Läuft `woche.` bereits im Hintergrund, wird einfach die App im Browser geöffnet, ohne ein zweites Programm zu starten.
- Ist der Standard-Zugang (`4173`) bereits von einem anderen Programm belegt, weicht `woche.` automatisch auf einen freien Anschluss aus. Deine Daten bleiben trotzdem vollständig erhalten.

> **Tipp:** Starte `woche.` am besten immer über `windows/start.bat` (oder den Autostart) statt die Datei `index.html` direkt anzuklicken. Nur so teilen sich alle Browser auf deinem Computer denselben Datenstand und es werden automatische Sicherungen angelegt.

---

## Automatischer Start mit Windows (optional)

Wenn `woche.` nach jeder Windows-Anmeldung direkt bereitstehen soll, kannst du den Autostart mit einem Doppelklick einrichten:

| Wunsch | Datei im Programmordner |
|---|---|
| Autostart einrichten | `windows/autostart-installieren.bat` doppelklicken |
| Autostart wieder entfernen | `windows/autostart-entfernen.bat` doppelklicken |

Nach dem Einrichten startet `woche.` beim Anmelden still im Hintergrund (ohne schwarzes Konsolenfenster) und öffnet sich im Browser.

> **Wichtig beim Verschieben des Ordners:** Wenn du den `woche.`-Ordner später an einen anderen Ort auf deinem Computer verschiebst, führe vorher `windows/autostart-entfernen.bat` aus und danach am neuen Ort erneut `windows/autostart-installieren.bat`.

---

## Anwendung beenden

Du hast drei einfache Möglichkeiten:

1. **Direkt in der App:** Klicke oben rechts auf **`…`** → **App beenden**.
2. **Ohne offenes Browserfenster:** Doppelklicke auf **`windows/beenden.bat`** im Programmordner.
3. **Im gestarteten Konsolenfenster:** Drücke `Strg+C` oder schließe das Fenster.

Alle deine Aufgaben, Zeiten und Ideen bleiben beim Beenden selbstverständlich gespeichert.

---

## Ersteinrichtung

### Beispielwoche ausprobieren und entfernen

Beim allerersten Start zeigt dir `woche.` eine fertige **Beispielwoche** mit Aufgaben, festen Terminen und geparkten Ideen. So kannst du alle fünf Ansichten direkt kennenlernen.

Sobald du mit deinen eigenen Aufgaben starten möchtest:
1. Klicke oben rechts auf **`…`**.
2. Wähle **Alle Daten löschen** und bestätige.
3. Du kannst jederzeit über **`…`** → **Beispielwoche laden** wieder zur Demo zurückkehren (Achtung: das ersetzt deine aktuellen Daten).

### Hell- und Dunkelmodus wählen

`woche.` bietet zwei ruhige Darstellungen: das helle **„Wochenblatt“** und die dunkle **„Nachtausgabe“**.

1. Klicke oben rechts auf **`…`**.
2. Wähle unter **Darstellung** zwischen **System** (folgt automatisch Windows), **Hell** und **Dunkel**.

### Tagesrahmen festlegen

Der [Lückenlotse](planning-and-calendar.md#luckenlotse-was-passt-in-die-nachste-freie-lucke) rechnet standardmäßig zwischen **07:00 und 22:00 Uhr** mit freier Zeit. Wenn dein Tag früher beginnt oder früher endet, klicke in der Tagesansicht im Lückenlotsen auf **Tagesrahmen 07:00–22:00** und stelle Beginn und Ende nach deinem Rhythmus ein.

---

**Weiterlesen:** [Alltag mit `woche.` (Schritt-für-Schritt-Handbuch)](user-guide.md)
