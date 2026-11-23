# Lückenlotse – wie die Idee entstanden ist

Fünf spezialisierte Subagents haben das Repository unabhängig voneinander analysiert: Produkt, UX/UI, Architektur, Innovation und kritisches Review. Die ersten vier arbeiteten parallel. Der Reviewer bekam danach ihre verdichteten Ergebnisse, hat sie gegen den Code geprüft und daraus einen konsolidierten Vorschlag gemacht. Ein direkter Dialog zwischen den Agents fand nicht statt; der Austausch lief über diese Zusammenführung.

## Erkenntnisse der fünf Rollen

| Rolle | Kernerkenntnis | Eigene Idee |
|---|---|---|
| Product Strategist | `dailyCapacity` ist eine einzige Zahl für jeden Tag. Ein Montag mit Karate, fünf Gebeten und Arzt gilt so viel wie ein leerer Samstag. | Freiraum-Budget, Lückenfüller „Was passt jetzt?“, Wochen-Ausgleich |
| UX/UI Designer | Auf Wochenkarten ist kein Platz für weitere Badges; Zeit muss Position sein, Priorität ein Zeichen, Kategorie eine Farbe. | „Tagesfaden“: Hinweis, wenn der Rest des Tages nicht mehr passt |
| Architektur & Daten | Wiederholungen als Regel plus abgeleitete Termine; lokale „HH:MM“ statt UTC; ein gemeinsamer Validator für Laden und Import. | Rhythmus-Check: Einhaltung wiederkehrender Regeln |
| Innovation Researcher | Erst feste Termine machen echte freie Zeit berechenbar – Grundlage für viele weitere Ideen. | **Lückenlotse** (Top 1), Rhythmus-Treue (Top 2) und fünf weitere |
| Critical Reviewer | Freiraum-Budget würde Zeit doppelt zählen (Gebete sind schon in der gelernten Kapazität). Rhythmus-Statistiken brauchen Monate an Daten und würden Gebete bewerten. | Konsolidierung auf Lückenlotse mit engem Umfang |

## Bewertung (1–5, nach Review)

| Idee | Nutzen | Innovation | Alltag | Machbarkeit | Integration | Erweiterbarkeit |
|---|---|---|---|---|---|---|
| **Lückenlotse** (vereint Lückenfüller, Lückenlotse, Tagesfaden-Bilanz) | 5 | 4 | 5 | 4 | 5 | 5 |
| Freiraum-Budget | 4 | 3 | 3 | 2 | 3 | 4 |
| Tagesfaden-Banner | 4 | 3 | 3 | 3 | 3 | 3 |
| Wochen-Ausgleich | 3 | 2 | 3 | 3 | 4 | 3 |
| Rhythmus-Check / -Treue | 2 | 3 | 2 | 3 | 3 | 3 |

## Ausgewählt: Lückenlotse

- **Problem:** Die App weiß, wie viel du an einem Tag schaffst, aber nicht, wann du Zeit hast. Zwischen festen Terminen entstehen viele kleine Lücken, die ungenutzt verstreichen oder überplant werden.
- **Lösung:** Freie Lücken zwischen festen Terminen im Tagesrahmen, ab jetzt; bis zu drei flexible Aufgaben, die realistisch (persönlicher Zeitfaktor) in die nächste Lücke passen; ehrliche Bilanz „offen vs. frei“ und welche Aufgabe in keine Lücke passt.
- **Szenarien:** 14:50, Abholen um 16:00 → „Jetzt frei bis 16:00 · 1 Std 10“, Vorschlag „Keller aufräumen ≈ 40 Min“ (schon viermal gewandert). Zwischen Asr und Maghrib nur 20 Minuten → „Keine Aufgabe passt ganz – Zeit für eine Pause oder einen Teil“. Abends: „Flexibel offen ≈ 5 Std, frei ≈ 3 Std – passt heute nicht ganz; für Projekt Atlas reicht keine Lücke.“
- **UX:** Ein ruhiges Panel in der Tagesansicht über der Weichenstellung, keine Banner, keine automatischen Änderungen. Klick wählt die Fokusaufgabe, der Timer bleibt eine bewusste Entscheidung.
- **Architektur:** reines Modul `free-time.js` (Minuten-Arithmetik, keine Date-Objekte), nutzt `factorFor` aus `insights.js`; `app.js` liefert die festen Blöcke aus Einzelaufgaben und Serien (`expandSeries`) und rendert.
- **Datenmodell:** keine Änderung an Aufgaben. Nur der Tagesrahmen wird pro Browser in `localStorage` (`woche.dayframe.v1`) gemerkt.
- **Aufwand:** ca. 1 PR (Modul ~150 Zeilen, UI ~200 Zeilen, 14 Tests).

## Bewusst nicht umgesetzt

Freiraum-Budget pro Wochentag und Änderungen an der Prognose, automatisches Umplanen, Rhythmus-Statistiken, Reise-Logik, Benachrichtigungen. Der Lückenlotse ist die Grundlage dafür: Konfliktwächter, „ehrlicher Feierabend“ und eine Prognose mit echter freier Zeit können auf `computeGaps` aufbauen.

## Risiken und Gegenmaßnahmen

| Risiko | Gegenmaßnahme |
|---|---|
| Ohne Tagesrahmen sind Lücken bedeutungslos | Standard 07:00–22:00, im Panel änderbar, ungültige Eingaben fallen auf den Standard zurück |
| Gefühl der Kontrolle / Bevormundung | Nur Vorschläge, kein Auto-Start, kein Verschieben, keine Bewertung von Gebeten |
| Ungeeichter Zeitfaktor | Dann zählt die eigene Schätzung, der Text sagt das |
| Überschneidende oder über den Rahmen reichende Termine | Intervalle werden zusammengeführt und auf den Rahmen begrenzt (getestet) |
| Laufender Timer | Zählt bis zu seinem realistischen Ende als belegt und wird nicht vorgeschlagen |
