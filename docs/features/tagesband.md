# Tagesband mit Passform-Echo

Das **Tagesband** (`js/day-band.js`) zeigt deinen Tagesrahmen mit festen Terminen und freien Lücken proportional an und hebt sofort Aufgaben hervor, die in eine gewählte Lücke passen.

## Funktionen
- **Proportionale Segmente:** Teilt den Tagesrahmen lückenlos in drei klar getrennte Bereiche: **vergangen**, **belegt** (mit Termintitel) und **frei** (mit Uhrzeitbereich `HH:MM–HH:MM` und Minutenanzahl).
- **Aktuelle Zeitmarke:** Zeigt bei laufendem Tag den aktuellen Zeitpunkt als prozentuale Position im Band.
- **Passform-Echo:** Berechnet für jede freie Lücke alle offenen, flexiblen Aufgaben (ohne feste Uhrzeit), deren geschätzter Zeitbedarf inklusive Zeitfaktor hineinpasst.
- **Beste Passform zuerst:** Sortiert passende Aufgaben nach dem höchsten Auslastungsgrad der Lücke und markiert die am besten passende Aufgabe.

## Bedienung
1. Öffne die **Tagesansicht** (`1`) und blende den **Lückenlotsen** ein.
2. Lies im Tagesband auf einen Blick feste Blöcke und freie Zeitfenster ab.
3. Klicke auf eine **freie Lücke**, um die dazu passenden Aufgaben hervorzuheben.
4. Wähle eine vorgeschlagene Aufgabe aus, um sie gezielt in dieses Zeitfenster einzuplanen.

![Tagesansicht mit Lückenlotse und Tagesband](../user/assets/screenshots/lueckenlotse.png)
