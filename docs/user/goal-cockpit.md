# Zielcockpit

Das **Zielcockpit** zeigt für ein Ziel oder eine Idee auf einen Blick, was erreicht ist, was fehlt, wie die Aufgaben zusammenhängen und wie sich das Vorhaben entwickelt hat. Du öffnest es mit **Cockpit** im Detailbereich eines Ziels oder einer Idee; `Esc` oder `Alt+Q` schließt es.

## Bereiche

- **Lagebild:** Zwei Ringe zeigen den Anteil erledigter Aufgaben (außen) und den Anteil erfasster Zeit an „erfasst + offen geschätzt“ (innen). Stornierte Aufgaben zählen nicht zur Erledigungsquote. Ein Balken teilt die übrigen Aufgaben in erledigt, eingeplant, überfällig und ohne Tag. Kennzahlen nennen offene, ungeplante und wartende Aufgaben, erfasste Zeit, das Tempo der letzten vier Wochen und die offene Schätzung. **Erkenntnisse** fassen die Lage in Sätzen zusammen; **Als Nächstes möglich** listet bis zu fünf offene Aufgaben ohne offene Vorgänger (Überfälliges zuerst).
- **Verlauf:** Eine Kurve zeigt kumuliert, wie viele Aufgaben angelegt und wie viele erledigt wurden; die Fläche dazwischen ist der offene Rest. Mit der Maus liest du jeden Tag ab. Der **Wochenrhythmus** zeigt gebuchte Zeit und Erledigungen der letzten zwölf Wochen.
- **Abhängigkeiten:** Ein Graph ordnet Aufgaben von links (zuerst) nach rechts (baut darauf auf). Ein gestrichelter Aufgabenrahmen kennzeichnet eine Stornierung. Wie bei einer erledigten Aufgabe fällt damit diese Voraussetzung für Folgeaufgaben weg. Gestrichelte Pfeile bedeuten: Vorgänger noch offen. Ein Klick auf eine Aufgabe hebt ihre ganze Kette hervor und zeigt rechts, worauf sie aufbaut und wer auf sie wartet.
- **Aufgabenübersicht:** Spalten **Eingeplant**, **Ohne Tag** und **Erledigt** mit Filter. Ein Klick öffnet die Aufgabe; das Kettensymbol zeigt ihre Abhängigkeiten.
- **Historie:** Ereignisse nach Tagen, neueste zuerst, filterbar nach **Angelegt**, **Begonnen**, **Geändert** und **Erledigt**.

## Abhängigkeiten festlegen

Im Bereich **Abhängigkeiten** legst du mit **Verbindung anlegen** fest, dass eine Aufgabe auf einer anderen aufbaut, oder fügst bei einer gewählten Aufgabe einen Vorgänger hinzu. Verbindungen, die einen Kreis bilden würden, werden nicht angeboten. Jede Änderung lässt sich mit **Rückgängig** zurücknehmen und wird wie andere Aufgabenfelder synchronisiert. Eine Aufgabe kann auf höchstens 24 andere aufbauen.

## Woher die Daten stammen

Das Cockpit erfindet nichts. Es nutzt nur, was gespeichert ist:

| Aussage | Quelle |
|---|---|
| Angelegt | Anlagezeitpunkt der Aufgabe |
| Begonnen | erste Zeitbuchung der Aufgabe |
| Geändert | letzter gespeicherter Änderungsstempel und die dabei geänderten Felder; frühere Änderungen werden nicht protokolliert |
| Erledigt | Erledigungszeitpunkt der Aufgabe |
| Abhängigkeiten | nur Verbindungen, die du selbst angelegt hast |
| Tempo und Hochrechnung | tatsächlich erledigte Aufgaben der letzten 28 Tage; die Hochrechnung ist ausdrücklich keine Zusage |

Fehlt ein Zeitpunkt oder widerspricht er sich (z. B. erledigt vor angelegt), erscheint die Aufgabe nicht im Verlauf; das Lagebild nennt die Zahl solcher Lücken.
