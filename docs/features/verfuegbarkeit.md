# Verfügbarkeits-Schicht (Kalender-Profile & Abwesenheiten)

Mit der **Verfügbarkeits-Schicht** (`js/availability.js`) passen sich deine Tagesrahmen pro Wochentag und geplante Abwesenheiten automatisch an deine reale Zeit an.

## Funktionen
- **Tagesrahmen pro Wochentag:** Hinterlegt individuelle Start- und Endzeiten (`HH:MM`) für jeden Wochentag von Sonntag bis Samstag; ohne Profil gilt der Standardrahmen.
- **Abwesenheiten & Urlaub:** Markiert inklusive Datumsbereiche (Start bis Enddatum, z. B. Urlaub oder Fortbildung) als nicht verfügbar mit optionaler Bezeichnung (Standard: **Abwesend**).
- **Klare Prioritätslogik:** Prüft pro Tag zuerst **Abwesenheiten**, dann das **Wochentags-Profil** und erst danach den Standardrahmen.
- **Lokale Speicherung:** Sichert das Profil lokal im Browser (`woche.availability.v1`), ohne Cloud-Zwang; fehlerhafte Einträge werden beim Laden automatisch normalisiert.

## Bedienung
1. Öffne die Wochen- oder Tagesansicht, um deine verfügbare Planungszeit zu prüfen.
2. Lege pro Wochentag deinen gewünschten Tagesrahmen fest (Start- und Endzeit im Format `HH:MM`).
3. Trage Urlaub oder andere Abwesenheiten als Zeitraum mit Startdatum, Enddatum und optionaler Bezeichnung ein.
4. Plane deine Woche: Abwesenheitstage werden automatisch als nicht verfügbar behandelt.

![Wochenansicht mit Kalender-Profilen](../user/assets/screenshots/kalender-woche.png)
