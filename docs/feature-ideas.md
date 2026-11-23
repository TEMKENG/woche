# Feature-Ideen: Backlog aus der Multi-Agent-Analyse

> **Stand:** 2026-11-23. **Zweck:** langfristiges Produktideen-Backlog für `woche.`. Neue Ideen hier ergänzen, umgesetzte mit PR verlinken.
>
> **Herkunft.** Fünf spezialisierte Subagents haben das Repository unabhängig voneinander gelesen und Ideen entwickelt. Es gab keine Code-Änderungen durch die Agents. Agent 5 hat danach die Ideen der anderen vier geprüft, Behauptungen im Code gegengeprüft und eine Bewertungsmatrix erstellt. Die Auswahl und die Umsetzung habe ich als koordinierende Instanz verantwortet, auf Basis dieses Reviews.
>
> | Agent | Rolle | Schwerpunkt |
> |---|---|---|
> | A1 | Product Strategist & Productivity Expert | Schwächen der Wochenplanung, Nutzungsszenarien |
> | A2 | UX/UI & Interaction Designer | Navigation, Interaktion, Konzepte für Weichenstellung, Ideen-Inbox, Fokus |
> | A3 | Software Architect & Data Engineer | Datenmodell, Synchronisierung, Architektur neuer Funktionen |
> | A4 | Innovation Researcher & Future Planning Specialist | Ungewöhnliche Ideen, hinterfragte Annahmen |
> | A5 | Critical Reviewer & Quality Engineer | Faktencheck, Bewertung, Auswahl, Risiken |
>
> Ähnliche Ideen sind zusammengeführt, die Herkunft steht jeweils dabei (z. B. A1-B = Agent 1, Idee B). Kein Gedanke ist dabei verloren gegangen.

---

## Status auf einen Blick

| Status | Ideen |
|---|---|
| ✅ **Implementiert** | [Fristen mit Kipppunkt](#1-fristen-mit-kipppunkt), [Sync Stufe 0: kein Speichern beim Rendern](#16-sync-stufe-0-härten) (Teil), außerdem die Vorgaben aus dem Auftrag: [Ideen-Inbox](#v1-ideen-inbox), [Fokus nur heute](#v2-fokus-nur-heute), [Suche in Tag und Woche](#v3-suche-in-tag-und-woche), [Weichenstellung klickbar](#v4-weichenstellung-ganze-zeile-klickbar) |
| ⭐ **Empfohlen (nächste Schritte)** | [Wochenfahrplan](#2-wochenfahrplan), [Tagesdrehbuch](#3-tagesdrehbuch), [Wiedereinstiegs-Zettel](#6-wiedereinstiegs-zettel), [Sync Stufe 0 Rest und Stufe 1](#16-sync-stufe-0-härten) |
| ⏸ **Zurückgestellt** | Entlasten/Wochenvertrag, Zusage-Check, Gelingenszeiten, Lückenstückeln, Überraschungs-Puffer, Huckepack-Anker, Wanderer-Autopsie, Plan-Zwilling, Datei-Persistenz |
| ✖ **Verworfen** | Jetzt-Knopf, Schwebe mit Wertkurve, Versprechens-Konto, Ordner-Sync/Backend/CRDT als nächster Schritt |

---

## Bewertungsmatrix

Bewertet von Agent 5. Skala 1–5, bei **Aufwand** und **Risiko** bedeutet 5 *gering* (also günstig). Σ = Summe, maximal 35.

| # | Idee (Herkunft) | Nutzen | Innovation | Alltag | Machbarkeit | Aufwand | Risiko | Erweiterbar | Σ | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Fristen mit Kipppunkt (A1-B, A2-1, A4-5, A4-7) | 4 | 4 | 4 | 4 | 3 | 3 | 5 | **27** | ✅ implementiert |
| 2 | Wochenfahrplan (A1-A) | 5 | 4 | 4 | 3 | 2 | 2 | 5 | 25 | ⭐ empfohlen |
| 3 | Tagesdrehbuch (A2-3) | 4 | 3 | 4 | 4 | 3 | 4 | 3 | 25 | ⭐ empfohlen |
| 4 | Entlasten / Wochenvertrag (A1-D, A3-4) | 3 | 2 | 3 | 4 | 4 | 3 | 3 | 22 | ⏸ in 2 aufgehen |
| 5 | Zusage-Check / Verdrängungsanzeige (A1-C, A2-5) | 4 | 4 | 3 | 3 | 3 | 3 | 3 | 23 | ⏸ nach 1 und 2 |
| 6 | Wiedereinstiegs-Zettel (A4-2) | 4 | 3 | 4 | 5 | 5 | 3 | 3 | 27 | ⭐ nächster kleiner PR |
| 7 | Gelingenszeiten / Rhythmus-Karte (A1-F, A2-4, A3-1) | 2 | 3 | 2 | 3 | 3 | 2 | 3 | 18 | ⏸ |
| 8 | Lückenstückeln / Teilstücke (A1-E, Teil von A2-1) | 3 | 3 | 3 | 2 | 2 | 2 | 4 | 19 | ⏸ |
| 9 | Jetzt-Knopf (A2-2) | 2 | 2 | 3 | 4 | 4 | 4 | 2 | 21 | ✖ |
| 10 | Überraschungs-Puffer (A4-3) | 3 | 4 | 3 | 3 | 3 | 2 | 3 | 21 | ⏸ |
| 11 | Huckepack-Anker (A4-4) | 3 | 4 | 3 | 3 | 3 | 2 | 3 | 21 | ⏸ |
| 12 | Schwebe mit Wertkurve (A4-1) | 4 | 5 | 3 | 1 | 1 | 1 | 4 | 19 | ✖ |
| 13 | Versprechens-Konto (A4-6) | 3 | 3 | 2 | 3 | 3 | 2 | 3 | 19 | ✖ |
| 14 | Wanderer-Autopsie (A3-2) | 3 | 3 | 2 | 3 | 3 | 4 | 3 | 21 | ⏸ |
| 15 | Plan-Zwilling (A3-3) | 3 | 3 | 2 | 3 | 3 | 4 | 3 | 21 | ⏸ |
| 16 | Sync Stufe 0: härten (A3) | 4 | 2 | 4 | 5 | 5 | 4 | 4 | 28 | ✅ teilweise, Rest ⭐ |
| 17 | Sync Stufe 1: Revisionen und Merge (A3) | 4 | 3 | 3 | 3 | 2 | 3 | 5 | 23 | ⭐ später |
| 18 | Datei-Persistenz über `serve.ps1` (A3-D) | 4 | 3 | 4 | 3 | 2 | 3 | 4 | 23 | ⏸ |
| 19 | Ordner-Sync / Backend / CRDT (A3-E/F/G) | 3 | 3 | 2 | 2 | 1 | 1 | 4 | 16 | ✖ |

**Warum 1 vor 6, obwohl beide 27 Punkte haben:** Der Wiedereinstiegs-Zettel ist Komfort, die Frist mit Kipppunkt schließt dagegen eine echte Lücke im Modell. Bis jetzt ist „Planungstag“ dasselbe wie „Frist“, und die App kann nicht sagen, welches Verschieben folgenlos ist. Außerdem ist 1 die Grundlage für 2 und 5. **Warum 1 vor 2:** Der Wochenfahrplan hat den größten Hebel, ist aber deutlich größer (M–L), und ohne Fristen weiß er nicht, was zuerst muss.

---

## Ausgewählt und implementiert

### 1. Fristen mit Kipppunkt

- **Verantwortlich:** zusammengeführt aus A1 („Spielraum: Frist und Puffer“), A2 („Spätester Start / Rückwärtsplaner“, Favorit von A2), A4 („Kipppunkt – spätester ehrlicher Start“, Favorit von A4, und „Umkehrbar-Markierung“). Ausgewählt von A5.
- **Beschreibung:** Eine Aufgabe kann optional *spätestens fertig* sein. Dafür gibt es ein Feld im Dialog, in der Schnellzeile schreibt man `bis fr`. Daraus rechnet `woche.` den **Kipppunkt**: den letzten Tag, an dem ein Start noch reicht. Die Rechnung plant rückwärts von der Frist, so spät wie möglich, mit der Zeit, die ein Tag wirklich hat. Die Tagesansicht zeigt unter **Fristen im Blick** nur das, was jetzt zählt.
- **Gelöstes Problem:** Bisher gab es nur `day`. „Die Steuer muss bis Freitag raus“ und „die Steuer hätte ich gern am Montag gemacht“ waren nicht zu unterscheiden. Jede Verschiebung wirkte gleich harmlos, bis es zu spät war. Die Weichenstellung schlug sogar Tage nach einer echten Frist vor.
- **Nutzermehrwert:** Aus einer fernen Frist wird eine Startentscheidung („spätestens morgen anfangen“). Das hilft besonders bei Behördengängen, Anträgen und Familienpflichten, also dem Profil dieser App. Die Antwort auf „Was kann ich wann sinnvoll erledigen?“ wird damit vorausschauend, nicht nur rückblickend wie bei der Weichenstellung.
- **Technische Umsetzung:**
  - reines Modul `deadline.js`, Rückwärtsplanung mit Minuten-Arithmetik,
  - Wiederverwendung von `computeGaps` und `neededMinutes` (`free-time.js`), `dailyCapacity` und `buildCalibration` (`insights.js`), `tasksInRange` und `blockOf`,
  - neues optionales Feld `task.deadline`.
- **Konzeptkorrektur durch A5 (umgesetzt):** Freie Lückenzeit ist keine Arbeitskapazität. Ein leerer Samstag hat im Rahmen 07–22 Uhr 15 Stunden „frei“. Nutzbar pro Tag ist deshalb `min(Lücken, Kapazität − feste Termine) − schon geplante flexible Arbeit`. Ohne gelernte Kapazität zählen nur die Lücken, und die App sagt, dass das optimistisch ist.
- **Bewusst nicht enthalten (Scope-Disziplin nach A5):**
  - Monte-Carlo-Wahrscheinlichkeit, Prozentangaben, Uhrzeiten,
  - Teilstücke, automatisches Verschieben, Fristlinie im Board, Badges auf Wochenkarten,
  - Fristen bei Serien, Benachrichtigungen,
  - Änderungen an Prognose oder Lückenlotse.
- **Komplexität:** M. **Abhängigkeiten:** keine neuen. **Risiken und Gegenmaßnahmen:**
  - Scheingenauigkeit: Es gibt nur einen Tag, keine Prozente, und der Hinweis nennt Bedarf und freie Zeit.
  - Kosten pro Rendern: ein Horizont von 21 Tagen, eine Berechnung pro `renderAll`, ein Performance-Test.
  - Alter Build verwirft das Feld: steht im CHANGELOG.
- **Tests:** `tests/test_deadline.py`, 16 Fälle. Sie decken unter anderem ab:
  - zwei Fristen, die sich dieselbe Zeit teilen,
  - nicht genug Zeit, Frist vorbei, Frist weit weg, der Deckel durch die Kapazität,
  - Serien, Normalisierung, Export und Import,
  - Dialog, Schnellzeile („Freitagsgebet“ bleibt Titel), Tagesansicht und Mitternachtswechsel,
  - Weichenstellung, eine unveränderte Prognose und die Renderzeit.
- **Status:** ✅ implementiert in `feat/deadline-tipping-point`.

#### Konsolidierter Vorschlag (vor der Umsetzung)

| | |
|---|---|
| **Name** | Fristen mit Kipppunkt |
| **Beschreibung** | Optionale Frist je Einzelaufgabe. `woche.` zeigt den letzten Tag, an dem ein Start noch reicht, und hebt in der Tagesansicht nur das hervor, was jetzt zählt. |
| **Gelöstes Problem** | Planungstag und Frist sind bisher dasselbe Feld. Ob ein Verschieben gefährlich ist, sieht man erst, wenn es zu spät ist. |

**Nutzungsszenarien**

1. *Behördenfrist:* Der Reisepass muss bis Donnerstag beantragt sein (4 Std mit Unterlagen). Mittwoch ist bis 18 Uhr Arbeit. → „Fristen im Blick: Reisepass · heute anfangen“, dazu der Knopf *Fokus wählen*.
2. *Zwei Fristen konkurrieren:* Die Steuer bis Freitag (8 Std) und der Pass bis Donnerstag teilen sich dieselben Abende. Die Steuer nimmt die späten Stunden, der Pass muss davor Platz finden. Das sieht man, ohne selbst zu rechnen.
3. *Weichenstellung:* Ein liegen gebliebenes „Angebot schicken“ mit Frist Donnerstag. Der Vorschlag ist nicht mehr der leichteste Tag nächste Woche, sondern ein Tag bis Donnerstag.
4. *Schnell erfasst:* `Kita-Antrag bis fr 1h` in der Schnellzeile.

**UX-Konzept**
- Ein Feld *Spätestens fertig* im Aufgabendialog unter der zeitlichen Bindung, mit Erklärung („Kipppunkt Donnerstag: bis dahin reicht ein Start …“). Bei Serien ist es ausgeblendet.
- Ein Panel **Fristen im Blick** in der Tagesansicht von heute, im Stil der Weichenstellung. Es erscheint nur bei Bedarf.
- Eine leise Zeile in der Tagesliste. Bewusst keine Badges auf den Wochenkarten, dafür ist dort kein Platz (frühere Team-Entscheidung).

**Technische Architektur**
- reines Modul `deadline.js`: `deadlineDays`, `usableMinutes`, `planDeadlines` (Rückwärtsplanung, späteste Frist zuerst), `needsAttention`
- `app.js`: `deadlineModel()` einmal pro `renderAll` (Horizont 21 Tage, `tasksInRange`, `computeGaps`, `dailyCapacity`, `buildCalibration`), Rendern, Dialog, Aktionen
- `quick-entry.js`: `bis <Tag>` vor der Tageserkennung
- `leftover-triage.js`: `planLeftovers` begrenzt Vorschläge auf Tage bis zur Frist

**Betroffene Datenmodelle:** `task.deadline` (ISO-Datum oder `null`, nur Einzelaufgaben) in `normalizeState`, Export und Import. Keine neue Version, ältere Exporte bleiben gültig.

**Implementierungsplan**
1. Modul und Unit-Tests über `page.evaluate`
2. Schema
3. Dialog
4. Schnellzeile
5. Tagesansicht
6. Weichenstellung
7. Tests für Regressionen: Prognose, Mitternacht, Performance
8. Doku

**Risiken:** Scheingenauigkeit, Rechenzeit, Konflikt der Schnellzeilen-Wörter, Kompatibilität mit älteren Builds. Gegenmaßnahmen stehen oben.

### 16. Sync Stufe 0: härten

- **Verantwortlich:** A3, bestätigt von A5.
- **Beschreibung:** Fehler mit mehreren Tabs beheben, ohne neue Infrastruktur. Siehe [synchronization-analysis.md](synchronization-analysis.md).
- **Umgesetzt:** `renderFocus()` speichert nicht mehr beim Rendern (in `fix/focus-mode-today-only`). Vorher schrieben zwei Tabs auf verschiedenen Wochen sich gegenseitig den gesamten Bestand zurück, gemessen wurden 169 Schreibvorgänge in gut einer Sekunde.
- **Offen (empfohlen):**
  - Ein Aufgabendialog soll erkennen, ob die Aufgabe in einem anderen Tab geändert oder gelöscht wurde. Heute legt er eine gelöschte Aufgabe neu an.
  - Rückgängig soll über IDs laufen.
  - Eine Warnung soll erscheinen, wenn die App nicht auf Port 4173 läuft.
- **Status:** ✅ teilweise, Rest ⭐ empfohlen.

### Vorgaben aus dem Auftrag (gemeinsam konzipiert)

Diese Punkte waren gesetzt. Die Agents haben Konzepte und Kritik beigetragen, die in die Umsetzung eingeflossen sind.

#### V1. Ideen-Inbox

- **Herkunft der Umsetzung:**
  - A2: eigener Reiter `5`, globale Taste `I`, Zeilen im Stil der Weichenstellung, Umwandeln über den normalen Aufgabendialog.
  - A3: eigene Liste `state.ideas` statt eines Flags an Aufgaben. Ein Flag hätte etwa 10 Filter gebraucht, und jeder vergessene hätte Prognose und Weichenstellung still verfälscht.
  - A5: Ideen an allen Stellen führen (Normalisierung, Seed, Export, Import), Taste `I` nicht in Eingabefeldern und nicht mit Modifier, archivieren erst nach dem Speichern der Aufgabe, `#` wie in der Schnellzeile als Kategorie statt als zweite Tag-Syntax, Aktiv/Archiv-Umschalter gestrichen.
- **Status:** ✅ `feat/idea-inbox`.

#### V2. Fokus nur heute

- **Herkunft der Umsetzung:**
  - A3: Die Regel liegt zentral im reinen Modul `focus-policy.js`, Kandidaten kommen aus `tasksInRange(heute, heute)`. Für Serientermine zählt der tatsächliche Tag, nicht das Datum in der ID.
  - A5: Die Prüfung steht in `activateFocusTask` *vor* dem Stoppen eines laufenden Timers. Ein Timer von gestern läuft weiter. Der Fokus wird abgeleitet, nicht beim Rendern gespeichert. Ein Test mit zwei Tabs.
  - A2: Die Tagesansicht zeigt immer den Fokus von heute, mit Hinweis.
- **Status:** ✅ `fix/focus-mode-today-only`.

#### V3. Suche in Tag und Woche

- **Herkunft der Umsetzung:**
  - A2: ein gemeinsames Panel für Tag und Woche, `/` in beiden Ansichten.
  - A5 hat den Widerspruch zu V2 aufgedeckt: Bei 3 bis 10 heutigen Aufgaben wäre eine reine Fokus-Suche fast nutzlos. Lösung: Die Suche findet alles im angezeigten Tag bzw. in der angezeigten Woche. Nur Treffer von heute lassen sich als Fokus wählen, die übrigen öffnen die Details.
- **Status:** ✅ `feat/day-week-search`.

#### V4. Weichenstellung: ganze Zeile klickbar

- **Herkunft der Umsetzung:** A2 (Hover, Fokusring, `aria-describedby`). A5 hat einen Fehler im ersten Stand gefunden: Ein Klick in den Zwischenraum der Entscheidungsknöpfe öffnete den Dialog. Außerdem blockierte eine Textauswahl an anderer Stelle der Seite den Klick. Beides ist behoben.
- **Status:** ✅ `fix/triage-row-details`.

---

## Empfohlen

### 2. Wochenfahrplan

- **Verantwortlich:** A1 (Favorit von A1).
- **Beschreibung:** Auf Knopfdruck „Woche durchplanen“ legt `woche.` einen Vorschlag vor, wie die flexiblen Aufgaben der Woche in die echten freien Lücken aller kommenden Tage passen. Dabei darf vorgezogen werden („Do → heute 14:10“). Was nicht passt, wird ehrlich benannt. Man übernimmt pro Aufgabe oder komplett, und nur der Tag ändert sich.
- **Gelöstes Problem:** Kapazität (Weichenstellung), Lücken (Lückenlotse) und Prognose (Wochen-Wetter) rechnen getrennt. Keiner beantwortet, *wann* die Woche realistisch aufgeht.
- **Nutzermehrwert:** Aus dem Aufgabenverwalter wird ein Planungssystem. Am Sonntagabend genügt ein Klick für einen machbaren Plan.
- **Machbarkeit:** hoch. Die Bausteine sind dieselben wie beim Kipppunkt: nutzbare Minuten pro Tag aus `deadlineModel` und Greedy-Verteilung wie in `planLeftovers`. Jetzt kann er fristbewusst sein, weil er Fristaufgaben zuerst und nur bis zu ihrer Frist platziert.
- **Komplexität:** M–L. **Abhängigkeiten:** Fristen (✅). **Risiken:** Gefühl von Bevormundung (deshalb nur Vorschlag mit Rückgängig). Übernommene Uhrzeiten würden flexible Aufgaben fest machen, deshalb nur den Tag setzen.
- **Begründung:** größter Hebel, aber zu groß für denselben PR wie die Fristen. **Nächster großer Schritt.**

### 3. Tagesdrehbuch („Feierabend realistisch“)

- **Verantwortlich:** A2.
- **Beschreibung:** Der Lückenlotse spielt die offenen Aufgaben des Tages in der Reihenfolge der Lücken durch und sagt „Feierabend realistisch 19:40“ bzw. „nach dem Termin um 14:00 wird es eng“. Es ist ein Entwurf, bis man ihn übernimmt.
- **Gelöstes Problem:** „3 Std frei“ sagt nichts über die Reihenfolge des Tages.
- **Nutzermehrwert:** Man sieht den Tag, bevor er passiert.
- **Machbarkeit:** hoch, es ist ein Greedy-Lauf über die vorhandenen `gaps`. **Komplexität:** S–M. **Risiken:** Überschneidung mit dem Kalender, deshalb zuerst nur als Textzeile im Lotsen.

### 6. Wiedereinstiegs-Zettel

- **Verantwortlich:** A4.
- **Beschreibung:** Wer den Timer stoppt, ohne fertig zu sein, kann optional einen „nächsten Schritt“ notieren. Er erscheint beim nächsten Start, im Lückenlotsen und in der Weichenstellung („Steuer – weiter bei: Belege Nov fehlen“).
- **Gelöstes Problem:** Nach einer Unterbrechung kostet der Wiedereinstieg viel Zeit.
- **Nutzermehrwert:** Unterbrechen wird zum sauberen Übergabepunkt, und kleine Lücken werden für große Aufgaben nutzbar.
- **Korrektur durch A5:** A4 wollte `session.note` dafür nutzen. Das ist aber schon die Buchungsnotiz und wird im Zeitprotokoll angezeigt und bearbeitet. Besser ist ein eigenes Feld `task.nextStep`. Es gibt keinen Prompt bei 0 Sekunden oder beim Erledigen, und nichts ist modal.
- **Komplexität:** S. **Status:** ⭐ nächster kleiner PR.

### 17. Sync Stufe 1: Revisionen und Merge

Siehe [synchronization-analysis.md](synchronization-analysis.md), Option C. ⭐ später, wenn mehrere Tabs oder ein Import mit Zusammenführen wirklich gebraucht werden.

---

## Zurückgestellt

| # | Idee | Herkunft | Kurzbeschreibung | Problem | Warum zurückgestellt |
|---|---|---|---|---|---|
| 4 | **Entlasten / Wetter umplanen / Ehrlicher Wochenvertrag** | A1-D, A3-4 | Knopf an einem überbuchten Tag: flexible Aufgaben niedriger Priorität wandern auf leichtere Tage. Bzw. Live-Zähler „realistische Last“ gegen die Kapazität. | Die Prognose diagnostiziert, handelt aber nicht. | Teilfall des Wochenfahrplans (2), ohne Lückenwissen zu ungenau. Geht in 2 auf. |
| 5 | **Zusage-Check / Verdrängungsanzeige** | A1-C, A2-5 | Beim Eintippen einer neuen Aufgabe zeigen, was dadurch kippt („Do wird voll, Angebot passt nicht mehr – lieber Fr?“). | Überbuchung entsteht schleichend beim Zusagen. | Braucht die Modelle aus 1 und 2. 400 Simulationsläufe pro Tastendruck sind unvertretbar. Kann belehrend wirken. Nach 2 als günstiger Folgeschritt („Fahrplan vorher/nachher“). |
| 7 | **Gelingenszeiten / Rhythmus-Karte / Gelingensfenster** | A1-F, A2-4, A3-1 (Favorit von A3) | Aus den Timer-Buchungen lernen, zu welcher Tageszeit welche Kategorie gelingt. Als Heatmap und als Gewichtung im Lotsen. | Die Zeitdaten werden nur als Dauer genutzt. | Nur Timer-Buchungen haben eine Uhrzeit, Nachträge stehen auf Mitternacht. Es braucht Monate an Daten, bis das trägt, und es würde indirekt auch Gebetszeiten bewerten. *Faktencheck A5:* Die Idee wurde früher nicht verworfen, wie A1 und A4 annahmen, sondern steht in der README unter „Mögliche Erweiterungen“. |
| 8 | **Lückenstückeln / Teilstücke** | A1-E, Teil von A2-1 | Eine Aufgabe, die in keine Lücke passt, in Etappen passend zu den realen Lücken teilen. | Große Aufgaben wandern endlos. | Ein neues `parentId` verfälscht die Kalibrierung (`completedEntries`) und füllt das Board. Sinnvoll erst nach 2. |
| 10 | **Überraschungs-Puffer** | A4-3 | Pro Wochentag lernen, wie viel Ungeplantes dazukommt, und es in der Lückenbilanz reservieren. | Tage werden bis zum Rand verplant und kippen um 10 Uhr. | Die Heuristik „`createdAt`-Tag = Planungstag“ hält auch morgens bewusst geplante Aufgaben für ungeplant. Braucht mehr als 4 Wochen Daten. Würde doppelt mit der Kapazität zählen. |
| 11 | **Huckepack-Anker** | A4-4 | Eine flexible Aufgabe an einen festen Termin hängen (während, davor, danach), z. B. ein Formular lesen während des Karatetrainings. | Wartezeit gilt als belegt, obwohl sie nutzbar ist. | Gute Idee, aber was passiert mit Ankern, deren Termin verschoben oder übersprungen wird? Neues Feld `anchor`. Erst nach einer Lösung für verwaiste Anker. |
| 14 | **Wanderer-Autopsie** | A3-2 | Für oft verschobene Aufgaben erklären, *warum*: Last am Tag, verstopfende Termine, zu große Schätzung. | Wanderer werden markiert, aber nicht erklärt. | Braucht ein Verschiebeprotokoll (`deferHistory`), heute gibt es nur einen Zähler. Erst Daten sammeln, dann auswerten. |
| 15 | **Plan-Zwilling** | A3-3 | Für einen Tag zwei Spuren: Plan (wie der Lotse gepackt hätte) gegen Realität (Timer-Sessions). | Abweichungen zwischen Plan und Tag bleiben unsichtbar. | Eine Rückblick-Visualisierung, die keine Entscheidung im Alltag verbessert. Mobil schwer darstellbar. |
| 18 | **Datei-Persistenz über `serve.ps1`** | A3-D | `GET/PUT /api/state` in eine lokale Datei mit ETag. | Daten hängen am Browser und am Port (B12). | Löst viel, braucht aber Server-Änderungen. Gehört nach Sync Stufe 1, siehe Analyse. |

---

## Verworfen

| # | Idee | Herkunft | Kurzbeschreibung | Warum verworfen |
|---|---|---|---|---|
| 9 | **Jetzt-Knopf** | A2-2 | Taste `J`: „Wie viel Zeit? Wo bist du?“ und dann genau eine passende Aufgabe. | Deckt sich weitgehend mit dem Lückenlotsen („frei bis …, das passt“). Kontexte („unterwegs“) gibt es im Datenmodell nicht und müssten gepflegt werden. |
| 12 | **Schwebe mit Wertkurve** | A4-1 (radikal) | Aufgaben ohne Tag, mit Kurve „egal wann“, „wird teurer ab“ oder „verfällt am“. Sie werden täglich in den Lücken neu bewertet. | `day: null` bricht die Grundannahme von `normalizeState`, jeder Ansicht, der Prognose und der Weichenstellung (Aufwand L, Risiko hoch). Das Bedürfnis dahinter decken jetzt die Ideen-Inbox (noch nicht entschieden) und die Frist (muss bis X fertig sein) ab. Der Gedanke „verfällt am“ lebt als möglicher Fristtyp weiter. |
| 13 | **Versprechens-Konto** | A4-6 | Feld `promisedTo` (Person oder Stelle), getrennte Quoten „Wort gehalten gegenüber anderen / gegenüber mir“, *Loslassen* schlägt eine Absage vor. | Namen Dritter stünden im Klartext-Export (Datenschutz). Eine Kennzahl über „Wort halten“ wirkt moralisierend. Der Gedanke „bewusst absagen statt still fallen lassen“ könnte später als Text in der Weichenstellung wiederkommen. |
| 19 | **Ordner-Sync, eigenes Backend, CRDT** | A3-E/F/G | Synchronisierung über OneDrive, einen Server oder Automerge. | Als nächster Schritt überdimensioniert und gegen „alles lokal, keine Abhängigkeiten“. Ein Backend bleibt eine bewusste spätere Option, falls das Handy mitplanen soll (siehe Analyse). |

---

## Weitere Erkenntnisse der Agents (ohne eigene Idee)

**Produkt (A1)**
- Drei Planungsrechner arbeiten nebeneinander, ohne voneinander zu wissen: die Kapazität in der Weichenstellung, die Lücken im Lotsen und die Wochensumme in der Prognose. Fristen mit Kipppunkt sind der erste Baustein, der Lücken und Kapazität zusammenbringt.
- *Faktencheck A5:* Feste Termine fließen sehr wohl als Last in die Prognose ein. Es fehlt dort die Zeitstruktur, nicht die Subtraktion.

**UX (A2)**
- Es gibt drei verschiedene Klickmuster für Zeilen:
  - Karten sind ganz klickbar,
  - Tageszeilen sind ganz klickbar und haben zusätzlich einen Chevron,
  - erledigte Einträge öffnen nur über den Titel.

  Empfehlung: einheitlich „Titel als Button, ganze Zeile klickbar“.
- `article[tabindex][aria-label]` mit Buttons darin: Das Label überdeckt Kategorie und Dauer für Screenreader.
- `.day-task` ist in `styles.css` doppelt deklariert.
- Die alten README-Screenshots zeigten nur drei Reiter (wird in der abschließenden Dokumentation aktualisiert).

**Architektur (A3)**
- `app.js` ist mit über 5000 Zeilen ein Monolith mit 31 Aufrufen von `saveState` und ohne zentrale Mutationsschicht. Empfehlung: zuerst `store.js` mit `mutate(fn)` herausziehen. Das ist die Voraussetzung für Sync Stufe 1.
- `normalizeState` verwirft unbekannte Felder. Jede Schema-Erweiterung geht deshalb in älteren Tabs oder bei einem Rollback verloren. Empfehlung: unbekannte Felder durchreichen.
- Performance mit einem Jahr Daten: `renderAll` liegt geschätzt bei 50–80 ms. Engpässe sind `buildCalibration` (nach A5 mindestens dreimal pro Rendern), die 400 Prognose-Läufe, `syncTrackedTime` und `taskById` (linear). Gegenmittel: Kalibrierung zwischenspeichern, eine ID-Map, alte Wochen archivieren.

**Review (A5)**
- Kein Agent hatte den Tageswechsel bei offener App für seine Idee mitgedacht. Sowohl der Fokus als auch der Kipppunkt hängen davon ab, deshalb haben beide jetzt einen Test mit Fake-Uhr über Mitternacht.
- `loadDayFrame()` liest bei jedem Aufruf `localStorage`.

---

## Neue Ideen eintragen

Neue Ideen bitte im selben Format ergänzen:

- Name und Herkunft
- Beschreibung mit einem konkreten Alltagsszenario
- gelöstes Problem
- Nutzermehrwert
- Machbarkeit: welche vorhandenen Daten und Module
- Komplexität (S/M/L)
- Abhängigkeiten
- Risiken
- Status mit Begründung

Bei Umsetzung den PR und den CHANGELOG-Eintrag verlinken.
