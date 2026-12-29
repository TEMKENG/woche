# ICS-Termin-Brücke

Die **ICS-Termin-Brücke** (`js/ics-bridge.js`) bindet externe `.ics`-Kalenderdateien lokal und schreibgeschützt als feste Blocker in deine Tagesplanung ein.

## Funktionen
- **Lokaler Read-only-Import:** Liest `.ics`-Dateien direkt im Browser ein – ohne Server-Upload, ohne Kontozwang und ohne deinen Originalkalender zu verändern.
- **Feste Blocker in der Planung:** Übernimmt importierte Termine als feste belegte Zeitblöcke für den **Lückenlotsen** und das **Tagesband**.
- **Realistische freie Zeit:** Verkleinert die angezeigten freien Lücken automatisch um deine externen Termine, damit keine Doppelplanungen entstehen.
- **Klare Trennung von Aufgaben:** Importierte Kalendereinträge bleiben reine Zeitblocker und vermischen sich nicht mit deinen Aufgabenlisten.

## Bedienung
1. Exportiere deinen externen Kalender (z. B. Arbeit oder Verein) als `.ics`-Datei.
2. Öffne die **Tagesansicht** (`1`) oder den Import-Bereich für Kalendereinträge.
3. Wähle die lokale `.ics`-Datei zum schreibgeschützten Einlesen aus.
4. Prüfe im **Lückenlotsen** und **Tagesband**, wie die Termine automatisch als feste Blocker erscheinen.

![Tagesansicht mit festen Terminen und freien Lücken](../user/assets/screenshots/day-view.png)
