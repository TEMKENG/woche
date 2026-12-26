# Feature-Ideen: Backlog aus der Multi-Agent-Analyse

> **Stand:** 2026-11-28 (Runde 4). **Zweck:** langfristiges Produktideen-Backlog für `woche.`. Neue Ideen hier ergänzen, umgesetzte mit PR verlinken.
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
| ✅ **Implementiert** | **Wochen-Leporello** (`js/leporello.js`, R7, `feat/wochen-leporello`), [Zielatlas & Zielcockpit](#runde-6-2026-12-09-zielatlas-zielcockpit) (R6), [Ziel-Flugbahn & Sehendes Vorrats-Einplanen](#multi-agent-analyse-runde-5-2026-12-08-ziel-flugbahn-zeithygiene-lokale-intelligenz) (R5), [Mehrwochen-Bugwellen-Simulator & Wellenbrecher](#multi-agent-analyse-runde-4-2026-11-28-futuristische-innovationen) (R4, `feat/goals-documentation-innovation`), **Ziele-System** (`Idee → Ziel → Aufgaben`, vorgegebenes Arbeitspaket, `js/goals.js`), [Wiederkehr-Gedächtnis](#runde-3-wiederkehr-gedachtnis-ausgewahlt-und-implementiert) (R3, `feat/wiederkehr-gedaechtnis`), Performance-Paket A4 (R3, `perf/app-performance-optimization`), Tauri-Speicher B1–B3 (R3, `fix/tauri-storage-integrity`), [Sehendes Umplanen & Echtzeit-Auswirkungs-Kompass](#runde-2-sehendes-umplanen-echtzeit-auswirkungs-kompass) (`feat/visual-reschedule-impact`), [Fristen mit Kipppunkt](#1-fristen-mit-kipppunkt), [Sync Stufe 0–2](#16-sync-stufe-0-harten) (`fix/task-dialog-concurrency`, `feat/revision-based-merge`, `feat/local-shared-state-api`), außerdem: [Ideen-Inbox](#v1-ideen-inbox), [Fokus nur heute](#v2-fokus-nur-heute), [Suche in Tag und Woche](#v3-suche-in-tag-und-woche), [Weichenstellung klickbar](#v4-weichenstellung-ganze-zeile-klickbar) |
| ⭐ **Empfohlen (nächste Schritte)** | Schema-Registry & Vorwärtskompatibilität (R3, A5-3) → danach Verfügbarkeits-Schicht (R3, A1-B), [Tagesband mit Passform-Echo](#runde-2-backlog-nicht-ausgewahlte-ideen-als-langfristiger-produkt-backlog-erhalten) (R2), [Warteschleife & Latenz-Kipppunkt](#runde-2-backlog-nicht-ausgewahlte-ideen-als-langfristiger-produkt-backlog-erhalten) (R2), [Wochenfahrplan](#2-wochenfahrplan), [Tagesdrehbuch](#3-tagesdrehbuch-feierabend-realistisch), [Wiedereinstiegs-Zettel](#6-wiedereinstiegs-zettel) |
| ⏸ **Zurückgestellt** | Ehrlichkeits-Kalibrierung, Etappen-Ketten, Loslass-Kompass, Feierabend-Schleuse, Wochen-Absicht, zentraler Revisionszähler, `app.js`-Entflechtung (alle R3), ICS-Termin-Brücke (R2), Globale Spurensuche & Altlasten-Fang (R2), Ideen-Randblatt & Aktiver Rückblick (R2), Atem-Routinen (R2), Wochenrhythmus & Tagesbudget-Profil (R2), Fokus-Bändchen (R2), Entlasten/Wochenvertrag, Zusage-Check (ersetzt durch Sehendes Umplanen), Gelingenszeiten, Lückenstückeln, Überraschungs-Puffer, Huckepack-Anker, Wanderer-Autopsie, Plan-Zwilling |
| ✖ **Verworfen** | Zeit-Kondition/ACWR (R3, ändert Kapazitätsformel), Jetzt-Knopf, Schwebe mit Wertkurve, Versprechens-Konto, Ordner-Sync/Backend/CRDT als nächster Schritt, Zwei-Konten-Kraft „Last vs. Lebenspflege“ (R2), Themen-Bündler & Staffel-Fokus (R2), Ein-Klick-Zeitecho „wie geschätzt“ (R2, Kalibrierungs-Risiko) |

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

## Multi-Agent-Analyse Runde 2 (2026-11-24): Entdeckung, Diskussion & Auswahl

Auf Basis des neuen Entwicklungsstands (inkl. `js/`-Modularisierung, Sync Stufe 0–2, Fristen mit Kipppunkt, Ideen-Inbox, Fokus-Auswahl in der Tagesansicht, Kategoriensuche, einklappbarer Weichenstellung und `Alt+Q`) haben erneut fünf spezialisierte Subagents das gesamte Repository **unabhängig voneinander** analysiert (Runde 1: 19 eigenständige Ideen) und ihre Ergebnisse anschließend **gemeinsam diskutiert, gebündelt, kritisch geprüft und gewichtet bewertet** (Runde 2).

### Zentrale Erkenntnisse der fünf Agents (Runde 2)

| Agent | Rolle | Wichtigste System- und Alltagserkenntnis |
|---|---|---|
| **A1** | Product Strategist & Productivity Expert | Planungs-Intelligenz wirkt erst *nach* dem Planen; externe Wartezeiten, starre Serien und fehlende Rückkopplung zwischen Ansichten erzeugen Alltagsschmerz. |
| **A2** | UX/UI & Interaction Designer | Die Tagesansicht ist mit bis zu 7 vertikalen Blöcken gesättigt; das Wochenboard hat „blindes“ Drag & Drop ohne Live-Kapazität/Fristgrenze und ohne Tastatur-Alternative; `#dayStrip` und `#forecastDays` sind passiv. |
| **A3** | Software Architect & Data Engineer | `calendar.js`, `free-time.js`, `deadline.js` und `insights.js` rechnen nebeneinander und lösen 4× redundante `buildCalibration`/`dailyCapacity`-Läufe pro `renderAll()` aus; ein gemeinsamer gecachter Planungskontext erlaubt deterministische Auswirkungs-Diffs in `< 1 ms` komplett ohne Monte-Carlo und ohne Schema-Änderung. |
| **A4** | Innovation Researcher & Future Product Designer | Klassische Planer bleiben im Moment der Entscheidung stumm und melden Konflikte erst hinterher; starre Kalender-Serien und fehlende Wartezustände verzerren die Alltagsrealität. |
| **A5** | Critical Reviewer & Technical Feasibility Expert | Bestätigt 4× Doppelberechnung in `renderAll()`, fehlendes Refresh der Kipppunkte bei Tagesrahmen-Änderung, stille Doppelbuchungen beim Verschieben fester Termine in der Weichenstellung und die harte Schutzgrenze: **kein weiteres permanentes Panel in der Tagesansicht**, volle Sync-/Merge-Kompatibilität und 0 Formel-Regressionen. |

### Gewichtete Bewertungsmatrix (Runde 2)

Gewichtung: **Tatsächlicher Nutzermehrwert 25 % · Innovationsgrad 20 % · Alltagstauglichkeit 20 % · Technische Machbarkeit 15 % · Verbesserung der UX 10 % · Langfristiges Potenzial 10 %** (Skala 1–10 pro Kriterium).

| Rang | Cluster / Idee (Herkunft) | Nutzen (25%) | Innov (20%) | Alltag (20%) | Machb (15%) | UX (10%) | Pot (10%) | **Gesamt** | Aufwand | Wartbarkeit | Datenschutz | Tech. Risiko | Abhängigkeiten | Status |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|---|---|---|---|
| **1** | **Sehendes Umplanen & Echtzeit-Auswirkungs-Kompass** (A2-2, A3-2, A3-1-Cache; einstimmige Synthese A1–A5) | 9 | 9 | 9 | 8 | 9 | 9 | **8,85** | M | Hoch (reines Modul) | 100 % lokal | Gering–Mittel | Keine | ✅ **Ausgewählt** |
| **2** | **Tagesband mit Live-Passform-Echo** (A2-1) | 8 | 8 | 8 | 9 | 9 | 7 | **8,15** | S–M | Sehr hoch | 100 % lokal | Gering | Keine | ⭐ Empfohlen |
| **3** | **Warteschleife & Latenz-Kipppunkt** (A1-1, A4-2) | 9 | 8 | 8 | 6 | 7 | 8 | **7,85** | M–L | Mittel (6+ Filter) | 100 % lokal | Mittel–Hoch | Schema-Erw. | ⭐ Empfohlen |
| **4** | **ICS-Termin-Brücke** (A5-2) | 9 | 5 | 8 | 7 | 7 | 8 | **7,40** | M | Hoch (isoliert) | 100 % lokal | Mittel (RFC-5545) | Keine | ⏸ Zurückgestellt |
| **5** | **Globale Spurensuche & Altlasten-Fang (> 13 Tage)** (A5-1) | 7 | 5 | 8 | 9 | 8 | 7 | **7,20** | S–M | Sehr hoch | 100 % lokal | Sehr gering | Keine | ⏸ Zurückgestellt |
| **6** | **Ideen-Randblatt & Aktiver Wochenabschluss** (A2-3, A1-4, A5-3) | 7 | 6 | 8 | 8 | 7 | 7 | **7,15** | M | Mittel | 100 % lokal | Gering | Keine | ⏸ Zurückgestellt |
| **7** | **Atem-Routinen / Elastische Pflegezyklen** (A4-1, A1-2) | 7 | 9 | 6 | 4 | 6 | 8 | **6,75** | L | Niedrig | 100 % lokal | Hoch (Sync/Serien) | Umbau `recurrence.js` | ⏸ Zurückgestellt |
| **8** | **Wochenrhythmus & Wochentags-Kapazitätsprofil** (A3-1, A1-3) | 7 | 6 | 6 | 7 | 6 | 9 | **6,70** | M | Hoch | 100 % lokal | Mittel (Kaltstart) | Keine | ⏸ Zurückgestellt |
| **9** | **Fokus-Bändchen & Ein-Klick-Zeitecho** (A2-4, A4-3) | 6 | 5 | 7 | 8 | 7 | 5 | **6,30** | S | Hoch | 100 % lokal | Mittel (Kalibrierung) | Keine | ⏸ / ✖ (Zeitecho) |
| **10** | **Serien-Pulsschlag & 60-Tage-Konflikt-Radar** (A3-4) | 5 | 6 | 5 | 8 | 5 | 5 | **5,65** | S–M | Hoch | 100 % lokal | Gering | Keine | ⏸ Zurückgestellt |
| **11** | **Wortstamm-Schätzkompass & Fokus-Block-Diagnose** (A3-3) | 5 | 6 | 4 | 7 | 5 | 5 | **5,30** | S–M | Mittel | 100 % lokal | Gering | Keine | ⏸ Zurückgestellt |

---

### Runde 2: Sehendes Umplanen & Echtzeit-Auswirkungs-Kompass

> **Status:** ✅ Ausgewählt & umgesetzt in `feat/visual-reschedule-impact` (einstimmige Synthese aus Runde 2, Platz 1 mit **8,85 / 10**).

#### 1. Name der neuen Funktion
**Sehendes Umplanen (Echtzeit-Auswirkungs-Kompass & Barrierefreies Verschieben)**

#### 2. Ausgangsproblem
Alle vier Planungsrechner von `woche.` (Kalender-Kollisionen, freie Lücken, Tageskapazität und Fristen-Kipppunkte) arbeiteten bisher erst *rückwirkend* nach dem Speichern und völlig getrennt voneinander. Wer eine Aufgabe im Wochenboard zog, im Dialog umplante oder in der Tagesansicht verschieben wollte, tat das im Blindflug:
- Überbuchungen fielen erst nach dem Ablegen und Hochscrollen ins Wochen-Wetter auf.
- Terminkollisionen fester Termine blieben beim Verschieben unsichtbar (auch in der Weichenstellung).
- Versteckte **Frist-Dominoeffekte** (eine neue oder verschobene Aufgabe am Donnerstag verdrängt die nutzbare Zeit einer *anderen* Fristaufgabe bis Freitag, deren Kipppunkt dadurch sofort auf heute rutscht) blieben bis nach dem Speichern verborgen.
- Tastatur- und Touch-Nutzer hatten keine direkte Verschiebe-Interaktion ohne volles Bearbeitungs-Modal (bekannte Einschränkung im README); `#dayStrip` und `#forecastDays` waren reine Anzeige-Elemente.
- Gleichzeitig berechnete `renderAll()` `buildCalibration()` und `dailyCapacity()` bis zu 4× redundant pro Render.

#### 3. Gelöste Benutzerprobleme
1. **Kein blindes Umplanen mehr:** Schon *bevor* eine Aufgabe abgelegt oder gespeichert wird, zeigt `woche.` ehrlich, ob der Zieltag passt, knapp wird, überbucht ist, einen festen Termin schneidet, eine Frist überschreitet oder eine *andere* Frist zum Kippen bringt.
2. **Konstruktiver Ausweg statt bloßer Warnung:** Bei jedem Konflikt schlägt der Kompass automatisch den frühesten konfliktfreien Alternativtag im 21-Tage-Horizont vor (fristbewusst und werktagsgerecht) – mit einem Klick übernehmbar.
3. **Schnelles, barrierefreies Verschieben überall:** Mit Taste `M` oder dem kompakten Verschieben-Knopf direkt an Aufgaben (Tag und Woche) sowie durch Ziehen von Tagesaufgaben auf den `#dayStrip` gelingt Umplanen in Sekunden per Tastatur, Maus oder Touch – inklusive Rückgängig.
4. **Lebendiges Wochen-Wetter:** Ein Klick auf einen Tag im Wochen-Wetter springt direkt zur jeweiligen Spalte im Wochenboard.

#### 4. Erwarteter Mehrwert
- **Sofort ab Tag 1 wirksam** (kein Kaltstart-Problem: Terminkollisionen, freie Lücken und Frist-Dominoeffekte funktionieren ohne wochenlange Historie; gelernte Kapazität ergänzt ab 5 Tagen nahtlos).
- **Verhindert Überbuchung an der Quelle** statt erst Tage später in der Weichenstellung.
- **Macht die App sogar schneller:** Durch den einmal pro `renderAll()` aufgebauten `PlanningContext` entfallen mehrfache Jahres-Scans.

#### 5. Innovative Komponente
Ein **rein deterministischer `< 1 ms` Constraint-Diff-Simulator** (`js/plan-impact.js`, komplett ohne KI, ohne Cloud, ohne 400 Monte-Carlo-Läufe), der im Moment des Greifens, Navigierens oder Bearbeitens gleichzeitig **vier Dimensionen** gegeneinander abwägt:
1. Feste Terminkollisionen inkl. wiederkehrender Serien (`calendar.js:layoutBlocks`),
2. reale freie Lücken im Tagesrahmen (`free-time.js:computeGaps`),
3. realistische Tageslast gegen gelernte Kapazität (`insights.js`),
4. **Frist-Dominoeffekte über alle anderen offenen Fristaufgaben** (`deadline.js:planDeadlines` vorher vs. nachher).

#### 6. Konkrete Nutzungsszenarien
1. *Frist-Domino erkennen:* Du willst „Keller aufräumen (90 Min)“ auf Donnerstag legen. Der Kompass meldet live: *„Donnerstag wird voll · ‚Steuererklärung‘ (Frist Fr) kippt dadurch auf heute — besser: Sa 28.11. (passt frei)“*. Ein Klick wählt den Samstag.
2. *Doppelbuchung verhindern:* Du verschiebst einen festen Termin `14:00` von Dienstag auf Mittwoch. Im Verschieben-Dialog und beim Drag-Hover meldet Mittwoch sofort `Konflikt` (*„Überschneidet sich mit Arzttermin (14:00–15:00)“*), während Donnerstag `passt` anzeigt.
3. *Tastatur-Verschieben in der Tagesansicht:* Du fokussierst eine offene Aufgabe, drückst `M`, siehst alle 7 Tage der Woche mit Ampel-Pegel und Live-Begründung, drückst `→` auf Freitag und `Enter` – fertig, mit Toast-Undo.
4. *Tagesansicht per Drag & Drop:* Du ziehst eine Aufgabe direkt nach oben auf „Fr“ im `#dayStrip` – alle 7 Tage zeigen sofort ihren Live-Pegel, nach dem Ablegen wandert sie mit Rückgängig auf Freitag.
5. *Fristgrenze sichtbar:* Bei einer Aufgabe mit Frist Donnerstag erscheinen Freitag–Sonntag im Verschieben-Dialog und im Wochenboard sanft schraffiert (`nach Frist Do`), bleiben aber ohne Bevormundung wählbar.

#### 7. UX/UI-Konzept
- **Null neue permanente Panels in der Tagesansicht** (strikte Einhaltung der Sättigungs-Schutzgrenze).
- **Kompakter „Aufgabe verschieben“-Dialog (`#moveDialog`):** Erreichbar über Taste `M` (bei fokussierter Aufgabe) oder einen dezenten Verschieben-Button an offenen Aufgaben in Tag & Woche. Zeigt die 7 Tage der aktuellen Woche (mit `←`/`→`-Wochenwechsel und optionalem Datumsfeld) als präzise Knöpfe mit 3-px-Pegellinie, Kurzstatus (`passt` / `knapp` / `voll` / `Konflikt` / `nach Frist`), darunter eine ruhige `aria-live="polite"`-Auswirkungszeile mit 1-Klick-Alternativtag. Unterstützt `Esc` und `Alt+Q`.
- **Feine 3-px-Kapazitätspegel & Live-Drag-Feedback:** Bestehende Spaltenköpfe (`.day-head`) im Wochenboard und Tagesknöpfe im `#dayStrip` tragen eine dezente Haarlinie für die aktuelle Auslastung. Beim Ziehen einer Aufgabe leuchten alle 7 Ziele sofort mit ihrem Live-Impact auf (`data-drop-impact`), inkl. kompakter Statuszeile und dezenter Frist-Schraffur.
- **Live-Auswirkungszeile im Aufgabendialog (`#taskImpactHint`):** Eine ruhige Statuszeile unter Tag/Uhrzeit/Dauer/Frist mit sofortigem Feedback und optionalem 1-Klick-Alternativ-Button.
- **Klickbares Wochen-Wetter:** Jeder Tag in `#forecastDays` wird zum `<button>`, der zur Spalte scrollt und sie kurz hervorhebt.
- **Weichenstellung:** Feste Termine mit Überschneidung am vorgeschlagenen Zieltag erhalten eine leise Konflikt-Markierung.
- **Designsystem:** Ausschließlich bestehende CSS-Variablen (`--lime`, `--amber`, `--danger`, `--ink`, `--line`), Hell- und Dunkelmodus, `prefers-reduced-motion`, vollständige Tastatur- und Screenreader-Unterstützung.

#### 8. Technische Architektur
- **Neues reines Modul `js/plan-impact.js`** (ohne DOM, ohne Storage, in `serve.ps1:$allowedModules` freigeschaltet und auf `window` für Unit-Tests exportiert):
  - `buildPlanningContext({ tasks, sessions, todayKey, frame, horizonDays, calibration, capacity, tasksInRangeFn })`
  - `evaluateTaskPlacement(context, draft, options)`
  - `evaluateWeekTargets(context, task, weekDays, options)`
  - `suggestBestAlternative(context, draft, options)`
  - `IMPACT_SEVERITY`
- **Caching in `js/app.js`:** `buildPlanningContext` wird genau einmal pro `renderAll()` (gecacht für den aktuellen Render-Durchlauf inkl. `calibration`, `capacity`, `deadlines`, `frame`) aufgebaut und von `deadlineModel`, `gapPilotModel`, `triagePlan`, `currentForecast` sowie dem neuen Impact-UI geteilt.
- **Mitternacht & Tagesrahmen:** `handleDayChange()` und Änderungen an `gapPilotFrame` aktualisieren den Planungskontext und ggf. geöffnete Dialog-Auswirkungen sofort.

#### 9. Notwendige Datenmodelländerungen
**Keine (Zero-Schema-Change).** Alle Berechnungen sind vollständig aus dem bestehenden Zustand (`tasks`, `sessions`, `dayFrame`) abgeleitet. `state.version` bleibt `1`; `state-model.js`, `sync-merge.js`, `shared-store.js` und Export/Import bleiben unverändert und zu 100 % abwärts- und mehrbrowser-kompatibel.

#### 10. Betroffene bestehende Komponenten
- Neu: `js/plan-impact.js`, `tests/test_plan_impact.py`
- Erweitert: `serve.ps1` (`$allowedModules`), `index.html` (`#moveDialog`, `#taskImpactHint`, `#dayStripImpact`, Tastatur-Hinweis `M`), `styles.css` (Pegel-Haarlinien, Drop-Impact-Zustände, `#moveDialog`, `#taskImpactHint`, Fix für `:focus-visible`), `js/app.js` (gemeinsamer Planungskontext, Verschieben-Dialog + `M`-Shortcut, Drag-Feedback auf Board & `#dayStrip`, Live-Impact im Aufgabendialog, klickbares Wochen-Wetter, Konflikthinweis in Weichenstellung, Tagesrahmen-Refresh).
- Dokumentation: `docs/feature-ideas.md`, `CHANGELOG.md`, `README.md`, `tests/README.md`, Screenshots in `docs/assets/screenshots/`.

#### 11. Implementierungsplan
1. Reines Modul `js/plan-impact.js` entwerfen & in `serve.ps1` whitelisten.
2. Gemeinsamen Planungskontext in `js/app.js` einführen (Performance-Caching + `gapPilotFrame`-Refresh).
3. HTML/CSS für `#moveDialog`, `#taskImpactHint`, `#dayStrip`-Drag, Pegel-Haarlinien und klickbares Wochen-Wetter integrieren.
4. Interaktionen in `js/app.js` anbinden (Taste `M`, Move-Buttons, Dialog-Live-Impact, Board- & DayStrip-Drag, Wetter-Klick, Triage-Konflikthinweis, Mitternachts-Update).
5. Umfassende Unit-, Integrations-, E2E-, Sync-/2-Tab-, Mitternachts- und Performance-Tests in `tests/test_plan_impact.py` schreiben und gesamte Testsuite + ESLint + Secretlint + PSScriptAnalyzer grün fahren.
6. Anwendung lokal starten, visuell prüfen, Screenshots aktualisieren, `CHANGELOG.md` und `README.md` pflegen, PR erstellen.

#### 12. Risiken und Gegenmaßnahmen

| Risiko | Gegenmaßnahme |
|---|---|
| Regressionen in bestehenden Rechenmodellen (`insights`, `deadline`, `triage`, `gap_pilot`) | Bestehende Formeln bleiben unverändert; `plan-impact.js` ruft die vorhandenen reinen Funktionen direkt auf. Komplette ~510-Test-Suite wird ausgeführt. |
| Flackern oder Verlangsamung bei schnellen Dialog-Eingaben | Rein deterministische Arithmetik (`< 1 ms`), Basis-Kontext ist gecacht, nur 1–2 Tage werden neu gerechnet. Performance-Test verifiziert `< 5 ms`. |
| Ungetestbares Drag & Drop in Playwright/Edge | Jede Verschiebe- und Impact-Aktion ist vollständig per Tastatur (`M`) und Klick bedienbar; zusätzlich testen wir Drag-Handler + alle Impact-Zustände direkt und über den Dialog. |
| Visuelle Unruhe auf Wochenkarten oder in der Tagesansicht | Keine neuen Badges auf Karten, kein neues Panel in der Tagesansicht; Pegel sind 3 px dezent, Detailtexte erscheinen erst beim aktiven Planen/Verschieben. |
| Veralteter Planungskontext über Mitternacht oder bei Sync aus Tab 2 | Planungskontext wird bei `renderAll()`, `handleDayChange()` und `storage`/Shared-Sync-Updates neu gebaut; offener `#moveDialog` / `#taskDialog` aktualisiert seine Auswirkung live. |

---

### Runde-2-Backlog: Nicht ausgewählte Ideen (als langfristiger Produkt-Backlog erhalten)

Alle 19 in Runde 1 entwickelten Ideen bleiben vollständig dokumentiert:

| ID | Idee (Agent) | Kurzbeschreibung & gelöstes Problem | Einordnung / Begründung |
|---|---|---|---|
| **A2-1** | **Tagesband mit Live-Passform-Echo** (A2) | 44-px-Zeitlineal im bestehenden Lückenlotsen; Hover/Klick auf Aufgabe lässt passende freie Lücken limettenfarben proportional aufleuchten und umgekehrt. | ⭐ **Platz 2 (8,15)** – stärkster nächster UX-Schritt für die Tages-Mikroebene; baut sauber auf demselben `PlanningContext` auf. |
| **A1-1 + A4-2** | **Warteschleife & Latenz-Kipppunkt** (A1, A4) | Optionale Felder `waitingUntil` / `waitingNote` (auf Dritte wartende Aufgaben zählen nicht zur Last und sammeln keine falschen `deferrals`) + `leadDays` (nicht-komprimierbare Post-/Bearbeitungszeit vor der Frist) mit Kipppunkt-Frühwarnung. | ⭐ **Platz 3 (7,85)** – fachlich hervorragend für Behörden/Alltag; zurückgestellt wegen Querschnitts-Filtern über 6+ Module und Schema-Erweiterung. |
| **A5-2** | **ICS-Termin-Brücke** (A5) | Import externer `.ics`-Termine mit Vorschau & Duplikaterkennung plus Wochen-Export als `.ics` fürs Handy. | ⏸ **Platz 4 (7,40)** – hoher Praxisnutzen gegen doppelte Terminpflege, aber eher Utility mit RFC-5545-Kantenfällen. |
| **A5-1** | **Globale Spurensuche (`Strg+K`) & Altlasten-Fang (> 13 Tage)** (A5) | On-Demand-Suche über alle Wochen, Erledigten und Ideen + ruhige Fußzeile in der Weichenstellung gegen die 13-Tage-Klippe. | ⏸ **Platz 5 (7,20)** – sehr sauber und risikoarm, guter kleiner Folge-PR. |
| **A1-4 + A2-3 + A5-3** | **Ideen-Brücke, Ideen-Randblatt & Aktiver Wochenabschluss** (A1, A2, A5) | Rückweg `Aufgabe → Idee` (Wanderer angstfrei parken), optionales Randblatt, aktiver Rückblick (offene Aufgaben verteilen, Kategorien nach Zeit/Anzahl, Serien-Dauer nachjustieren). | ⏸ **Platz 6 (7,15)** – sinnvoll als gezieltes Rückblick-Upgrade ohne Board-Enge. |
| **A4-1 + A1-2** | **Atem-Routinen & Flexible Wochenrhythmen** (A4, A1) | Elastische „Seit-zuletzt“-Pflegezyklen (`cooldown`: frisch/reif/überreif ab letztem Erledigungstag) bzw. Quoten-Routinen (`N× pro Woche`). | ⏸ **Platz 7 (6,75)** – sehr innovativ, aber hoher Umbau in `recurrence.js` und Sync-/Abwärtskompatibilitäts-Risiko. |
| **A3-1 + A1-3** | **Wochenrhythmus & Wochentags-Kapazitätsprofil** (A3, A1) | Hierarchische Empirical-Bayes-Kapazität je Wochentag (Werktag vs. Wochenende) + optionaler Ruhetag-Schutz. | ⏸ **Platz 8 (6,70)** – Caching-Kern bereits im Gewinner enthalten; Wochentags-Modell erst nach genug Historie & ohne Formel-Regressionen sinnvoll. |
| **A2-4** | **Fokus-Bändchen & Ein-Klick-Zeitecho** (A2) | Durchgängige Timer-Pille in der Topbar über alle Ansichten + 1-Klick-Zeitbuchung im Erledigt-Toast. | ⏸ Fokus-Bändchen als kleiner UI-PR denkbar; ✖ **Zeitecho „wie geschätzt“ verworfen**, da es `buildCalibration()` mit künstlichen `1,0`-Werten verfälschen würde. |
| **A3-4** | **Serien-Pulsschlag & 60-Tage-Konflikt-Radar** (A3) | Routinen-Drift-Analyse (Wochentag/Dauer), prospektive 60-Tage-Kollisionsprüfung für Serien und Aktivierung von `windowStart`/`windowEnd` im Lückenlotsen. | ⏸ **Platz 10 (5,65)** – gut für Power-User mit vielen Serien; Teilaspekt Konfliktprüfung bereits in `plan-impact.js` angelegt. |
| **A3-3** | **Wortstamm-Schätzkompass & Fokus-Block-Diagnose** (A3) | Lernende Dauer in Schnellzeile/Dialog aus eigenen Titel-Wortstämmen + Fokus-Block-Realitätscheck aus Timer-Sessions. | ⏸ **Platz 11 (5,30)** – starkes Kaltstart-Problem bei kurzen Alltagstiteln. |
| **A4-3** | **Themen-Bündler & Staffel-Fokus** (A4) | Verstreute Klein-Aufgaben gleicher Kategorie bündeln und als Durchlauf-Block abarbeiten. | ✖ **Verworfen** – passt im gemischten Familien-/Alltagsprofil selten; zu viel Optimierungs-Regie. |
| **A4-4** | **Zwei-Konten-Kraft „Last vs. Lebenspflege“** (A4) | Feste Einteilung aller 15 Kategorien in Leistung vs. Auftanken für getrennte Kapazitätskonten. | ✖ **Verworfen** – Definitions-Streit und Pflegeaufwand (selbstkritisch in Runde 2 zurückgezogen). |

---

## Multi-Agent-Analyse Runde 3 (2026-11-27): Innovation, Performance & UI/UX

Fünf Subagents haben das Repository wieder **unabhängig voneinander** gelesen, jeder mit einer eigenen Rolle. Sie haben dabei nichts im Repository geändert: Agent 3 hat die App auf einem Testserver fotografiert, Agent 4 hat mit einem Jahr synthetischer Daten profiliert. Danach hat ein sechster Lauf als **Konsolidierungs-Reviewer** alle Ideen gegeneinander bewertet und dabei die Regeln von Agent 5 (Architektur) als harte Randbedingung angewendet. Die Auswahl und die Umsetzung habe ich als koordinierende Instanz verantwortet.

| Agent | Rolle | Wichtigste Erkenntnis |
|---|---|---|
| A1 | Product Strategist & Productivity Expert | Das Lernmodell kennt nur **erledigte** Aufgaben. Ob etwas überhaupt passiert, lernt es nie. Loslassen hinterlässt keine Spur. Jeder Tag gilt als gleich verfügbar: Urlaub und Krankheit sind nicht ausdrückbar, der Tagesrahmen ist ein einziger browserlokaler Wert. |
| A2 | Future Innovation & Intelligent Systems | Die Zukunft entsteht in der App nur aus ausdrücklich angelegten Serien. Vieles wiederholt sich aber **unbemerkt** (Friseur, Reifen, Steuer, Geschenke) und wird jedes Mal neu eingetippt oder vergessen. |
| A3 | Premium UI/UX & Interaction Designer | Gemessen: Der Kontrast von „Stoppen“ im Dark Mode liegt bei **1,07:1**. Bei 820 px gibt es **horizontalen Überlauf** (882 px). Viele Touch-Ziele sind kleiner als 44 px. Die Liste „Offen“ beginnt am Handy erst bei y = 2858 px. Kalender und Ideen haben eine andere Kopfgrammatik als Tag und Woche. |
| A4 | Performance & Software Engineering | Gemessen: `renderAll()` zeichnet immer alle Ansichten (in der Tagesansicht 22 von 42 ms unsichtbar). `stampChanges` kostet 44 ms auch ohne Änderung. Der 4-s-Poll erzeugt einen Long Task von 55 bis 87 ms. Beim Start wird doppelt gerendert. Lineare Suchen und Listener sind **kein** Engpass, es gibt kein Speicherleck. |
| A5 | Software Architect, Security & Critical Reviewer | Bugs: Tauri macOS/Linux nutzt den Rust-Speicher nie (`tauri://`, B1). Windows-`replace_file` ist nicht atomar (B2). Gemeinsamer Temp-Name mit `serve.ps1` (B3). Harte Regel: **keine neue Top-Level-Collection ohne vorbereitenden Release**, weil ältere Clients sie nicht pro Record mergen und ihre Grabsteine verwerfen. XSS-Prüfung: Nutzertexte laufen konsequent durch `escapeHtml`. |

### Alle Ideen der Runde 3

| ID | Idee | Kern | Status |
|---|---|---|---|
| A2-A | **Wiederkehr-Gedächtnis** | Erkennt aus erledigten Einzelaufgaben unbemerkte Rhythmen und das „Echo vom letzten Jahr“ und schlägt sie rechtzeitig vor. | ✅ **Ausgewählt und implementiert** |
| A1-B | **Verfügbarkeits-Schicht** | Datierte Abwesenheiten und Tagesrahmen je Tag (`weg sa–so`, `krank ab 13`). Kipppunkt, Lückenlotse und Umplanen rechnen damit, der Impact-Rechner verteilt betroffene Aufgaben neu. | ⭐ **Nächster großer Kandidat.** Braucht `state.availability`, also einen vorbereitenden Release, der unbekannte Collections generisch mergt (A5-3). |
| A1-A | **Ehrlichkeits-Kalibrierung** | Bayes-geglättete Umsetzungsquote je Kategorie und Größe aus einem Outcome-Log. Das Wochen-Wetter zeigt „realistisch ≈ 1,5 h statt 3 h“. | ⏸ Neue Collection, dünne Datenlage, heikler Ton. Erst nach A5-3. |
| A2-D | **Feierabend-Schleuse & Morgen-Startkarte** | Abendritual: offene Aufgaben jetzt entscheiden und genau eine Startaufgabe für morgen festlegen. | ⏸ Geht im Tagesdrehbuch bzw. Wiedereinstiegs-Zettel auf (Überschneidung). |
| A1-C | **Etappen-Ketten** | `task.after` als Vorgänger, Ketten-Kipppunkt, blockierte Schritte ausgegraut. | ⏸ Machbar über `passThrough`, aber Zyklen, hängende Referenzen und Serien sind offen. Eher Nische. |
| A2-C | **Loslass-Kompass** | Überlebensanalyse über `deferrals`: „Aufgaben, die du 4× verschoben hast, hast du in 2 von 11 Fällen noch erledigt.“ | ⏸ `deferrals` ist nur ein Zähler. Gelöschte Aufgaben sind weg, eine saubere Zensierung ist nicht möglich (wie bei der Wanderer-Autopsie). |
| A1-D | **Wochen-Absicht** | Bis zu drei Dinge, die diese Woche zählen. Der Rückblick misst daran statt an `done/tasks`. | ⏸ Wenig innovativ. Passt als Feld in den Wochenfahrplan. |
| A2-B | **Zeit-Kondition (ACWR)** | Belastungsverlauf nach dem Modell aus der Sportwissenschaft dämpft die Kapazität. | ✖ Ändert die Kapazitätsformel (harte Regel) und wirkt bevormundend. |
| A3-P1 | **Kontrast- und Überlauf-Hotfix** | „Stoppen“-Kontrast, Topbar-Stufe 621–1010 px, Tokens für feste Flächen, 44-px-Trefferflächen bei Touch. | ✅ `ui/premium-user-experience`: Kontrast 1,06 → 15,09:1, Überlauf 68 → 0 px, Trefferflächen per `elementFromPoint` gemessen. |
| A3-P2 | **Tagesansicht „erst handeln, dann lesen“** | Hero verdichten, drei Assistenten als Segment „Heute entscheiden“, Overflow-Menü in der Weichenstellung, Aktions-Icons erst bei Hover. | Teilweise: Die leere Spalte „Erledigt“ klappt zusammen (✅). ⏸ Das Segment „Heute entscheiden“ und das Overflow-Menü berühren die 60 Tests in `test_triage.py`, `test_triage_collapse.py`, `test_gap_pilot.py` und `test_deadline.py`, die Knöpfe über Text und Klasse anklicken. Sie bekommen einen eigenen PR mit Test-Umbau. |
| A3-P3 | **Mobile „Heute zuerst“** | Vergangene Tage einklappen, Tag-Sprungleiste, Timer-Pille, Bottom-Bar, Sticky-Footer im Dialog. | Teilweise: Sticky-Aktionsleiste im Aufgabendialog (✅) und Toast in voller Breite (✅). ⏸ Bottom-Bar, Timer-Pille und eingeklappte vergangene Tage sind zurückgestellt (eigener PR, Touch-Tests). |
| A3-P4 | **Einheitliche Kopfgrammatik & Detailschliff** | Gemeinsamer Kopf, Kalender-Termine getönt statt schwarz, Rückblick-Liste mit Ausblendmaske, gestylte Toast-Aktion. | ✅ Kopf für Kalender und Ideen, getönte Termine samt Legende, Ausblendmaske, Toast-Aktion, leichterer Dialog-Schleier. ⏸ `.task-cat`-Kürzung in der Woche. |
| A4-A…F | **Performance-Maßnahmen** | Poll-Fingerabdruck, `stampChanges`-Schnellpfad, nur aktive Ansicht, kein Doppel-Render beim Start, `completedEntries` einmal, `scrollLeft`. | ✅ `perf/app-performance-optimization`. Messwerte in [developer/performance-report.md](developer/performance-report.md). |
| A4-E2/E3 | **Memo für Kalibrierung, Kapazität und Prognose über Revisionszähler** | — | ⏸ Braucht den zentralen Revisionszähler (A5-2). |
| A4-G | **`app.js` entflechten** | `persistence.js`, `shared-sync-controller.js`, `derived-cache.js`, Markup-Builder, Event-Blöcke pro Ansicht, `debug-api.js`. | ⏸ Schrittweise, je Abschnitt ein PR. Neue Fachlogik kommt schon heute in reine Module (z. B. `rhythm-memory.js`). |
| A5-1 | **Storage reparieren** | B1 bis B3 und `cargo test` im CI. | ✅ B1, B2, B3 und CI in `fix/tauri-storage-integrity`. Die Dateisperre über Prozesse (`LockFileEx`) bleibt offen. |
| A5-2 | **Zentraler `commit(mutator)` mit `state.rev`** | Ein Zähler im Speicher als Grundlage für sichere Caches und selektives Rendern. | ⏸ 44 Stellen mit `saveState()`, schrittweise. Der UI-Render-Generationszähler im Perf-Branch ist ein erster, eng begrenzter Schritt. |
| A5-3 | **Schema-Registry & Vorwärtskompatibilität** | Unbekannte Top-Level-Arrays generisch pro Record mergen, Grabsteine durchreichen, `passThrough` in `repeat`, Export = `sharedDocument`. | ⭐ **Voraussetzung** für A1-B und A1-A, muss einen Release vorher kommen. |
| A5-4 | **Deterministische Migration** | Legacy-Buchungs-IDs aus einem Hash statt `uid`, Seed nach sortierter ID. | ⏸ Klein (S), niedriges Risiko. |

**Weitere Befunde von A5 (B4 bis B11):** Lücken in der Vorwärtskompatibilität (unbekannte Enum-Werte werden umgewandelt, `exportData` ohne Grabsteine), die Legacy-Migration kann Zeit doppelt buchen, `serve.ps1` liest den Body vor der Host-Prüfung (lokaler DoS), synchrone Rust-Befehle auf dem Main-Thread, das Menü „Beenden“ ist unter Tauri-Windows versteckt, die mtime der Backups wird kopiert. Alle sind in seinem Bericht mit Datei und Zeile belegt und als künftige Arbeitspakete erhalten.

### Bewertungsmatrix Runde 3 (Feature-Kandidaten)

Skala 1–5, gewichtet: Nutzermehrwert 25 %, Innovationsgrad 20 %, Alltagstauglichkeit 20 %, technische Machbarkeit 15 % (inklusive der harten Regel von A5), UX-Verbesserung 10 %, langfristiges Potenzial 10 %. Bewertet hat der Konsolidierungs-Reviewer.

| Rang | Idee | Nutzen | Innov. | Alltag | Technik | UX | Potenzial | **Σ** | Aufwand | Datenschutz | Risiko |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---|---|---|
| 1 | **Wiederkehr-Gedächtnis** (A2-A) | 5 | 4 | 4 | 4 | 4 | 5 | **4,35** | S–M | 100 % lokal, keine Titel außer Haus | gering (keine Schemaänderung) |
| 2 | Verfügbarkeits-Schicht (A1-B) | 5 | 3 | 4 | 2 | 4 | 5 | 3,85 | M (+ Vor-Release) | lokal | mittel (neue Collection) |
| 3 | Feierabend-Schleuse (A2-D) | 4 | 3 | 4 | 4 | 4 | 3 | 3,70 | M | lokal | gering |
| 4 | Ehrlichkeits-Kalibrierung (A1-A) | 4 | 4 | 3 | 2 | 3 | 4 | 3,40 | M (+ Vor-Release) | lokal, titelfrei | mittel |
| 5 | Etappen-Ketten (A1-C) | 4 | 3 | 3 | 3 | 3 | 4 | 3,35 | M–L | lokal | mittel |
| 5 | Loslass-Kompass (A2-C) | 3 | 4 | 3 | 4 | 3 | 3 | 3,35 | S–M | lokal | gering, aber Datenlage |
| 7 | Wochen-Absicht (A1-D) | 3 | 2 | 4 | 5 | 3 | 2 | 3,20 | S–M | lokal | gering |
| 8 | Zeit-Kondition (A2-B) | 3 | 4 | 2 | 1 | 2 | 3 | 2,60 | M | lokal | hoch (Formel) |

**Warum nicht die einfachste Idee:** Am billigsten wären Wochen-Absicht und Feierabend-Schleuse. Das Wiederkehr-Gedächtnis ist die einzige Idee, die aus der vorhandenen Historie **neue Zukunft** erzeugt, statt bestehende Pläne nur anders zu bewerten. Es löst ein Problem, das kein Modul abdeckt (Vergessen statt Überplanen), und hält gleichzeitig alle harten Regeln ein: keine Schemaänderung, keine neue Collection, keine Formeländerung. Die Verfügbarkeits-Schicht hat ebenso hohen Nutzen, ist aber ein Projekt über zwei Releases.

### Runde 3: Wiederkehr-Gedächtnis (ausgewählt und implementiert)

**Problem.** Ein großer Teil des Alltags wiederholt sich, ohne je eine Serie zu werden: Haare schneiden etwa alle sechs Wochen, Pflanzen düngen jeden Monat, Kfz-Steuer und Winterreifen einmal im Jahr, das Geschenk für den Geburtstag. Für eine feste Serie ist der Rhythmus zu unregelmäßig oder zu selten, also tippt man es jedes Mal neu ein oder vergisst es. Klassische Planer kennen nur die Zukunft, die man ausdrücklich anlegt.

**Idee.** `woche.` liest die eigene Vergangenheit: Erledigte Einzelaufgaben mit ähnlichem Titel werden zu einem Muster zusammengefasst. Ist der Abstand stabil, erkennt die App einen Rhythmus und meldet sich **rechtzeitig vor dem nächsten Mal**:
- *„Haare schneiden · jetzt fällig · zuletzt am Mi, 7. Okt · meist alle 6 Wochen (sehr regelmäßig) · 4× erledigt · ~50 Min“* mit den Aktionen **Heute einplanen**, **Als Serie anlegen**, **Später**, **×**.
- *„Kfz-Steuer prüfen · Echo vom letzten Jahr · letztes Jahr erledigt am Mo, 24. Nov“*.

**Nutzungsszenarien.**
1. *Sonntagsplanung:* In der Wochenansicht steht unter dem Wochen-Wetter das Band „Steht wieder an.“ Ein Klick plant den Friseur mit der wirklich gebrauchten Dauer (50 statt der geschätzten 45 Minuten).
2. *Morgens:* Die Tagesansicht zeigt nur dann **eine** ruhige Zeile, wenn etwas heute fällig ist: „„Haare schneiden“ steht nach deinem Rhythmus wieder an. Ansehen →“.
3. *Jahresrhythmus:* Ende November erinnert das Echo an die Kfz-Steuer vom letzten Jahr. Das funktioniert nur für Lebensbereiche, in denen Jahrespflichten typisch sind (Familie, Finanzen, Behörden, Gesundheit, Haushalt, Soziales, Reisen, Privat), nicht für Arbeit oder Lernen.
4. *Vom Muster zur Serie:* Ist der Rhythmus belegt, legt „Als Serie anlegen“ die passende Regel an, z. B. „Alle 6 Wochen am Mittwoch“ oder „Alle 12 Monate am 24.“. Eine jährliche Frequenz gibt es nicht, es werden keine neuen Enum-Werte eingeführt.

**Nutzermehrwert.** Die App erinnert sich an das eigene Leben, ohne dass man etwas pflegt. Vergessene Pflichten werden seltener, Dauern stimmen (Median der wirklich gebuchten Zeit), und Serien entstehen dort, wo die Regelmäßigkeit belegt ist, statt aus Vorsatz.

**Innovationsgrad.** Planer arbeiten nach vorn aus Regeln. Das Wiederkehr-Gedächtnis arbeitet rückwärts aus dem Verhalten, und zwar deterministisch, erklärbar („meist alle 6 Wochen, ± 3 Tage“) und vollständig lokal. Es ist die lesende Vorstufe der zurückgestellten Atem-Routinen: Es zeigt, welche Pflegezyklen ein Mensch wirklich hat.

**UX/UI-Konzept.**
- Ein **Band in der Wochenansicht** im Stil des Wochen-Wetters: Linie oben, Display-Überschrift „Steht wieder an.“, höchstens drei Zeilen.
- Jede Zeile hat Kategorie-Icon, Titel in der Display-Schrift, Status-Pille (*bald fällig*, *jetzt fällig* in Limette, *überfällig* in Signalrot, *Echo vom letzten Jahr*) und eine Erklärzeile.
- Eine **Zykluslinie** zeigt, wie weit der aktuelle Abstand gelaufen ist.
- In der überladenen Tagesansicht gibt es **kein neues Panel** (Regel aus Runde 2), nur eine einzeilige Notiz, wenn heute etwas fällig ist.
- Das Band erscheint nur in der aktuellen Woche und nur, wenn es etwas zu sagen gibt. Es gibt keinen Leerzustand und keine Einrichtung.
- Alle Aktionen haben „Rückgängig“. Touch-Ziele sind 44 px, die Animationen fallen bei `prefers-reduced-motion` weg. Hell und dunkel nutzen ausschließlich Tokens.

**Technische Architektur.**
- **Reines Modul `js/rhythm-memory.js`** ohne DOM, Storage und Uhr:
  - `titleTokens`: Fold, Stoppwörter, Monats- und Wochentagsnamen sowie Zahlen weg, Wortstamm mit 6 Zeichen, begrenzter Memo-Cache.
  - `clusterCompletedTasks`: exakte Gruppen je Kategorie, dann Union-Find über einen invertierten Token-Index (Jaccard ≥ 0,6 bei gleicher Kategorie, ≥ 0,8 kategorieübergreifend). Ein-Wort-Titel nur bei exakter Gleichheit und gleicher Kategorie. Tokens, die mehr als 150 verschiedene Titel teilen, werden übersprungen. Der Aufwand ist damit nie O(n²) über alle Aufgaben.
  - `describeRhythm`: ab 3 Tagen Median-Abstand und MAD, Rhythmus bei 7 ≤ m ≤ 400 und MAD/m ≤ 0,3. Bei 2 Tagen im Abstand von 330 bis 400 Tagen „jährlich“. Ein einzelner Lebensbereich-Termin vor 330 bis 380 Tagen ist ein „Echo“.
  - `suggestionWindow`: Vorlauf = max(Toleranz + 3, eigener Median-Vorlauf aus `createdAt`), höchstens ein halber Zyklus. Danach eine Schonfrist, dann wird es still, weil es vermutlich bewusst gelassen wurde.
  - `rhythmSuggestions`: unterdrückt, was schon als offene Aufgabe oder Serie existiert, und berücksichtigt gerätelokale Ablehnungen. Höchstens 3 Vorschläge, sortiert nach Dringlichkeit.
  - `seriesRuleFor`: nächstliegende vorhandene Regel (weekly, monthly, daily).
- **Ereignistag** = letzter Buchungstag (`sessions.date`), sonst `task.day`. `completedAt` wird bewusst nicht genutzt, weil alte Daten beim Laden einen Fallback-Zeitstempel bekommen.
- **Controller** (`js/app.js`):
  - `renderRhythm()` und `renderDayRhythmHint()` hängen an `renderViewContent()`, laufen also nur für die sichtbare Ansicht.
  - `currentRhythmSuggestions()` cacht pro gespeichertem Stand, Tag und Ablehnungen.
  - Annehmen nutzt `newTaskFromDraft` und den normalen Speicherpfad (`saveState` → Stempel → Merge).
- **Performance:** mit einem Jahr Daten (2317 Aufgaben) rund 15 ms ungecacht, also einmal nach jedem Speichern in Tag oder Woche. Im Render-Pfad ohne Datenänderung greift der Cache, Tag und Woche bleiben im Rauschen der Perf-Messung. Die Metrik `rhythmMemory` steht in `tests/performance_benchmark.py`.

**Betroffene Datenmodelle.**
- **Keine Änderung am gemeinsamen Dokument.**
- Annehmen erzeugt eine gewöhnliche Aufgabe bzw. eine Serie mit vorhandener Regel.
- Neu ist nur der **gerätelokale** Schlüssel `woche.rhythm.v1` mit `{ [signatur]: { until: "YYYY-MM-DD" | "never" } }`. Die Signatur ist `kategorie|token token` und enthält nur Wortstämme, keine vollen Titel. Abgelaufene Einträge verfallen beim Lesen.
- Das ist rückwärtskompatibel: Ältere Clients sehen nichts Neues, und es gibt kein `version`-Bump.

**Geänderte Dateien:**
- `js/rhythm-memory.js` (neu)
- `js/app.js` (Verdrahtung)
- `index.html` (Band, Tageszeile, Icon `i-rhythm`)
- `styles.css` (Abschnitt „Wiederkehr-Gedächtnis“)
- `serve.ps1` (Whitelist)
- `tests/test_rhythm_memory.py` (18 Tests)
- `tests/performance_benchmark.py` (Metrik)
- Dokumentation

**Risiken und Gegenmaßnahmen.**

| Risiko | Gegenmaßnahme |
|---|---|
| Falsche Cluster bei kurzen Titeln („Einkaufen“) | Ein-Wort-Titel nur exakt und in gleicher Kategorie. Häufige Tokens mit mehr als 150 Titeln werden ignoriert. Unregelmäßiges (MAD/m > 0,3) wird verworfen. |
| Nerviges Erinnern | Höchstens 3 Vorschläge, nur im Fenster um den Termin. Danach Stille. Dazu „Später“ (7 Tage) und „Nicht mehr vorschlagen“, beide mit Rückgängig. |
| Falsche Zeitstempel in Altdaten | Kein `completedAt`. Ereignistag aus Buchungen oder Planungstag. |
| Kaltstart | Ein Rhythmus braucht 3 Erledigungen. Das Echo braucht ein Jahr Daten. Ohne Signal ist das Band unsichtbar. |
| Performance | Invertierter Index, Bucket-Grenze, Cache pro gespeichertem Stand, nur die sichtbare Ansicht. |
| Sync und Datenintegrität | Kein neues Feld, keine neue Collection. Annehmen läuft über den normalen Stempel- und Merge-Pfad. Ablehnungen sind gerätelokal (in der UI so benannt). |
| Datenschutz | Rechnung im Browser, keine Netzwerkaufrufe, keine KI, keine Telemetrie. |
| XSS | Alle Titel über `escapeHtml`, Signaturen aus Whitelist-Kategorie und `[a-z0-9]`. Test mit einem `<img onerror>`-Titel. |

**Erweiterbarkeit:**
- „Als Serie anlegen“ ist die Brücke zu den Atem-Routinen (ein späteres `cooldown` kann die Cluster übernehmen).
- Die Median-Dauer je Cluster löst teilweise das Kaltstart-Problem des Wortstamm-Schätzkompasses.
- Mit der Verfügbarkeits-Schicht kann „Einplanen“ später auf einen verfügbaren Tag fallen.

---

## Multi-Agent-Analyse Runde 4 (2026-11-28): Futuristische Innovationen

Fünf spezialisierte Subagents untersuchten unabhängig voneinander das gesamte Repository (`C:\GitHub\woche`) ohne Code-Änderungen. Die vier Ideen-Subagents lieferten 14 konsolidierte, 100 % lokale und deterministische Produkt-, KI-freie Intelligenz-, UX- und Architektur-Kandidaten. Subagent 5 (Critical Reviewer & Quality Engineer) prüfte jeden Kandidaten streng gegen Code, bestehendes Backlog (Runden 1–3) und das parallel umgesetzte Ziele-System (`js/goals.js`).

### Bewertungsmatrix Runde 4

Gewichtung: **Alltagsnutzen 25 % · Innovation 20 % · Techn. Machbarkeit 20 % · Integration 15 % · Wartbarkeit 10 % · Datenschutz/Offline 10 %** (Skala 1–5).

| Rang | Kandidat (Herkunft) | Nutzen (25 %) | Innov. (20 %) | Machb. (20 %) | Integr. (15 %) | Wartb. (10 %) | Daten. (10 %) | **Σ** | Status |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---|
| **1** | **Mehrwochen-Bugwellen-Simulator & Wellenbrecher** (A2-3) | 5 | 5 | 4 | 4 | 5 | 5 | **4,65** | ✅ **Ausgewählt & implementiert** |
| **2** | Sonderdruck — Subtraktiver Fokus-Vorhang (A3-1) | 4 | 4 | 5 | 5 | 5 | 5 | **4,55** | ⭐ Empfohlener Folge-PR |
| **3** | Swap-Resolver — Deterministischer Entlastungs-Tausch (A4-1) | 4 | 4 | 5 | 5 | 4 | 5 | **4,45** | ⭐ Empfohlener Folge-PR |
| **4** | Chirurgischer Backup-Diff & Selektiver Restore (A4-2) | 3 | 4 | 4 | 5 | 5 | 5 | **4,10** | ⏸ Zurückgestellt |
| **5** | Zeit-Fixkosten-Spiegel / Serien-Budget (A1-1) | 3 | 3 | 5 | 4 | 5 | 5 | **3,95** | ⏸ Zurückgestellt |
| **6** | Lebendige Satz-Chips in der Schnellzeile (A3-2) | 4 | 2 | 4 | 5 | 4 | 5 | **3,85** | ⏸ Zurückgestellt |
| **6** | Tinte-Linse — Räumliches Durchleuchten (A3-3) | 3 | 4 | 4 | 4 | 4 | 5 | **3,85** | ⏸ Zurückgestellt |
| **8** | Stiller Lebens-Drift-Kompass / Lebens-Pulsschlag (A1-2/A2-4) | 3 | 4 | 4 | 3 | 4 | 5 | **3,70** | ⏸ Zurückgestellt (Kaltstart) |
| **9** | Baustellen- & Restzeit-Wächter / WIP-Guard (A4-3) | 3 | 3 | 4 | 4 | 4 | 5 | **3,65** | ⏸ Zurückgestellt |
| **10** | Zwei-Richtungen-Wischblatt & Redaktions-Cursor (A3-4) | 3 | 2 | 4 | 3 | 4 | 5 | **3,30** | ⏸ Zurückgestellt |
| **11** | Anlass-Blaupausen (A1-3) | 3 | 4 | 2 | 3 | 3 | 5 | **3,20** | ⏸ Zurückgestellt |
| **12** | Termin-Schatten & Übergangs-Physik (A2-1) | 3 | 4 | 2 | 2 | 3 | 5 | **3,05** | ✖ Verworfen |
| **13** | Alltags-Interferenz-Detektor (A2-2) | 2 | 4 | 2 | 3 | 3 | 5 | **2,95** | ✖ Verworfen |
| **14** | Vorhaben-Faden (A1-4) | 1 | 2 | 3 | 1 | 2 | 5 | **2,10** | ✖ Verworfen (Kollision mit Ziele-System) |

### Runde 4: Mehrwochen-Bugwellen-Simulator & Wellenbrecher (ausgewählt & implementiert)

- **Problem:** Das Wochen-Wetter betrachtet nur die laufende Woche (Mo–So). Wenn sich in der Folgewoche Serien, Fristen und größere Aufgaben stauen, während die laufende Woche noch ruhige Täler besitzt, bleibt die kommende Überbuchung unsichtbar, bis das Vorzieh-Fenster verpasst ist.
- **Lösung:** `js/bow-wave.js` simuliert deterministisch einen **21-Tage-Vorwärts-Überlauf-Fluss** (`simulateBowWave`) über den bereits einmal pro Render berechneten `PlanningContext`. Sobald sich eine Bugwelle aufbaut, ermittelt `findWaveBreakers()` bis zu zwei flexible Einzelaufgaben aus der Stau-Zone, die sich ohne Terminkollision und ohne Frist-Domino-Effekt in ein früheres ruhiges Tal vorziehen lassen.
- **UI & Architektur:** Zero-Schema-Change, funktioniert sofort ab Tag 1 (Fallback auf freie Lückenzeit), kein neues Dauer-Panel — erscheint ausschließlich bei realer Bugwelle kompakt im `#forecastPanel` der aktuellen Woche mit 1-Klick-Vorziehen und Rückgängig-Toast.
- **Implementierung & Tests:** `js/bow-wave.js`, `js/app.js` (`renderBowWave`), `index.html` (`#bowWaveNotice`), `styles.css`, `serve.ps1`, `tests/test_bow_wave.py`.
- **Status:** ✅ Implementiert in `feat/goals-documentation-innovation`.

---

## Multi-Agent-Analyse Runde 5 (2026-12-08): Ziel-Flugbahn, Zeithygiene & Lokale Intelligenz

Fünf spezialisierte Subagents (`fd-product-strategist`, `fd-innovation-researcher`, `fd-ux-designer`, `fd-architect`, `fd-critical-reviewer`) analysierten in zwei getrennten Runden das gesamte Repository (`C:\GitHub\woche`) inkl. der neuen Fix-1-/Fix-2-Grundlagen (Pflicht-Zeiterfassung & ungeplante Ziel-/Ideenaufgaben). Runde 1 lieferte **18 eigenständige, 100 % lokale Vorschläge** außerhalb des bestehenden Backlogs (Runden 1–4); Runde 2 bewertete alle Kandidaten wechselseitig nach der gewichteten Formel:

**Alltagsnutzen 25 % · Innovation 20 % · Techn. Machbarkeit 15 % · UX/UI-Qualität 15 % · Integration 10 % · Architektur/Wartbarkeit 10 % · Datenschutz/Offline 5 %** (Skala 1–10).

### Konsolidierte Top-5-Auswahl Runde 5

| Rang | Kandidat / Cluster (Agenten-Herkunft) | Ø Gesamt | Status |
|---:|---|---:|---|
| **1** | **Ziel-Flugbahn & Sehendes Vorrats-Einplanen** (Cluster A: A1-1 + A2-1 + A3-1 + A4-1 mit A5-Guardrails) | **8,84 / 10** | ✅ **Einstimmig (5/5) gewählt & implementiert** |
| **2** | **Ehrliche Zeit-Wache — Langläufer-Schutz & Buchungs-Hygiene** (A5-1 + A1-2 Timer-Rettung) | **8,27 / 10** | ⭐ Empfohlener Folge-PR |
| **3** | **Gekoppelte Rückblick-Linse & Ziel-Resonanz** (A3-4) | **8,09 / 10** | ⭐ Empfohlener Folge-PR |
| **4** | **Gedanken-Radar & Assoziatives Gedächtnis** (Cluster C: A4-2 + A2-2 Lite) | **7,43 / 10** | ⏸ Zurückgestellt |
| **5** | **Magnetische Lücken-Konturen & Taktiles Kanten-Ziehen** (A3-2) | **7,37 / 10** | ⏸ Zurückgestellt |

### Runde-5-Ergebnisse je Agent (Runde 1) & Peer-Review-Stimmen (Runde 2)

- **Agent 1 (Product Strategist):** Vorgeschlagen wurden *Ziel-Flugbahn & Sehendes Vorrats-Einplanen* (A1-1), *Stiller Abschluss-Anker & Timer-Rettung* (A1-2) sowie *Fokus-Flüsterer bei Unterlast* (A1-3). Gab Cluster A in Runde 2 **8,95 / 10** (Rang 1).
- **Agent 2 (Innovation Researcher):** Entwickelte *EDF-Ziel-Kapazitäts-Flugbahn ohne Spekulations-ETA* (A2-1), *Lokale Assoziations-Brücke Ideen↔Ziele* (A2-2) sowie *Kalibrierungs-Drift-Anomalie* (A2-3). Gab Cluster A in Runde 2 **8,80 / 10** (Rang 1).
- **Agent 3 (UX/UI Designer):** Entwarf *Sehendes Vorrats-Fenster `#poolDialog` + 1-Klick-Schritt* (A3-1), *Magnetische Lücken-Konturen* (A3-2), *Ruhige Vorrats-Pfade* (A3-3) und *Gekoppelte Rückblick-Linse* (A3-4). Gab Cluster A **8,80 / 10** (Rang 1).
- **Agent 4 (Software Architect):** Spezifizierte das reine ES-Modul *`goal-runway.js` auf `PlanningContext`* (A4-1), *Lokalen Invertierten Token-Index für Gedanken-Radar* (A4-2) und *Ereignis-Konsistenz-Prüfer ohne Schema-Bump* (A4-3). Gab Cluster A **8,95 / 10** (Rang 1).
- **Agent 5 (Critical Reviewer):** Prüfte Machbarkeit, Schema-v1- und Sync-Verträglichkeit; forderte *Ehrliche Extrapolation (> 21 Tage)* ohne spekulative Brenngeschwindigkeits-ETA sowie Rückbau-Schutz in `#moveDialog`, deckte dabei die `prepareImport`-Lücke für `day: null` und fehlende Zifferntaste `6` auf und steuerte *Ehrliche Zeit-Wache* (A5-1) bei. Gab Cluster A in Runde 2 **8,70 / 10** (Rang 1).

### Runde 5: Ziel-Flugbahn & Sehendes Vorrats-Einplanen (ausgewählt & implementiert)

- **Problem:** Mit optional ungeplanten Aufgaben (`day: null`) in Zielen und Ideen drohen wichtige Vorhaben unsichtbar im Vorrat zu versickern, oder mehrere Ziele mit `targetDate` überbuchen dieselbe reale Restzeit bis zum Zieldatum unbemerkt.
- **Lösung:** Das reine Modul `js/goal-runway.js` verknüpft Ziele, ungeplante Vorratsaufgaben, echte gebuchte Arbeitszeit (`sessions` / kalibrierte Restdauer) und den gemeinsamen 21-Tage-`PlanningContext` (`evaluateGoalRunway`, `evaluateAllGoalsRunway`, `collectUnscheduledPool`, `summarizeIdeaPool`):
  - **EDF-Kapazitätsprüfung (Earliest Target Date First):** Prüft konkurrierende aktive Ziele gemeinsam entlang realer Netto-Kapazität (`netFlexibleCapacity`) ohne Doppelvergabe freier Stunden; über 21 Tage hinaus wird wöchentlich mit explizitem Hinweis *„über 3 Wo geschätzt“* extrapoliert.
  - **Sehendes Einplanen & Rücklegen:** `#goalDialog` zeigt eine Live-Vorschau beim Ändern von `targetDate`, jede Zielkarte bietet *„Nächster Schritt → Tag“* inkl. Undo, `#moveDialog` ermöglicht direktes Einplanen sowie *„Zurück in Vorrat (ungeplant)“*, und die Wochenansicht öffnet über `#weekPoolBtn` (Taste `U`) den kompakten `#poolDialog`.
  - **Nebenbei geschlossene Befunde:** `prepareImport()` akzeptiert ungeplante Aufgaben (`day: null`) mit gültigem `goalId`/`ideaId`, und Shortcut `6` schaltet direkt in die Ansicht *Ziele*.
- **Umsetzung & Tests:** `js/goal-runway.js`, `js/app.js`, `index.html`, `styles.css`, `serve.ps1`, `tests/test_server.py`, `tests/test_goal_runway.py`.
- **Status:** ✅ Implementiert auf Branch `feat/completion-time-unscheduled-innovation-ui`.

---

## Runde 6 (2026-12-09): Zielatlas & Zielcockpit

Umgesetzt: **Zielatlas** (kompakter Index + Detail statt Kartenraster) und **Zielcockpit** (Lagebild, Verlauf, Abhängigkeitsgraph, Aufgabenboard, Historie, nur aus echten Daten). In dieser Runde gefundene, nicht umgesetzte Ideen:

- **Kritischer Pfad im Abhängigkeitsgraphen** (zurückgestellt): Die längste Kette offener Aufgaben samt Schätzungen hervorheben und mit dem Zieldatum vergleichen; braucht verlässliche Dauern je Aufgabe.
- **Änderungsjournal pro Aufgabe** (zurückgestellt): Ein optionales, synchronisiertes Ereignisprotokoll würde die Historie lückenlos machen; heute speichert `meta` nur den letzten Stempel je Feld. Größerer Eingriff in Sync und Speichergröße.
- **Zeitreise-Regler im Cockpit** (empfohlen): Ein Schieberegler zeigt Mosaik und Graph an einem früheren Tag, abgeleitet aus `createdAt`/`completedAt`; ehrliche Grenze: Planungsstände früherer Tage sind nicht gespeichert.
- **Abhängigkeiten aus dem Aufgabendialog** (empfohlen): Vorgänger direkt beim Anlegen wählen; vorerst bewusst nur im Cockpit, um den Dialog nicht zu überladen.
- **Ziel-Konstellation über alle Ziele** (verworfen): Alle Ziele als Sternbild nach Fortschritt und Zieldatum; hübsch, aber weniger lesbar als der sortierbare Index.
- **Automatische Abhängigkeitsvorschläge aus Titeln** (verworfen): Würde Zusammenhänge erraten statt sie festzuhalten und widerspricht der Regel, keine Daten zu erfinden.

## Runde 7 (2026-12-14): Futuristische Feature-Discovery mit 5 Subagents

Fünf spezialisierte Subagents (`fd-productivity`, `fd-ux-interaction`, `fd-architecture-data`, `fd-future-planning`, `fd-critical-review`) untersuchten unabhängig das Repository inkl. Storno (`cancelledAt`), Icons (`js/icons.js`), Zod-Validierung (`src/validation.js`) und Zielcockpit (`js/goal-dashboard.js`). In Runde 1 entstanden **17 eigenständige Vorschläge** ohne Wiederholung bestehender Features oder früherer Backlog-Einträge; in Runde 2 prüften, bündelten und bewerteten alle fünf Agenten wechselseitig sämtliche Ideen nach **Alltagsnutzen (25 %) · Innovation (20 %) · Techn. Machbarkeit (15 %) · UX/UI (15 %) · Integration (10 %) · Wartbarkeit (10 %) · Datenschutz (5 %)** (Skala 1–10).

### Finale Top-5-Rangliste (Runde 7)

| Rang | Kandidat / Cluster (Agenten-Herkunft) | Ø Gesamt | Status |
|---:|---|---:|---|
| **1** | **Wochen-Leporello — Elastisches Spalten-Falten & Semantischer Zoom** (`A2-1`) | **9,01 / 10** | ✅ **Implementiert** (`feat/wochen-leporello`) |
| **2** | **Kausaler Ketten-Solver & Voraussetzungs-Wächter** (Cluster `A3-1 + A5-1`) | **8,93 / 10** | ⭐ **Empfohlen** |
| **3** | **Kontext-Wärme, Stotter-Detektor & Anschluss-Planer** (Cluster `A4-1 + A3-2`) | **8,73 / 10** | ⭐ **Empfohlen** |
| **4** | **Papier-Klammer — Stapel-Auswahl, Stapel-Drag & Auffächern** (`A2-2`) | **8,51 / 10** | ⭐ **Empfohlen** |
| **5** | **Übergabe-Brief & Aufgaben-Kapsel (Paste-to-Plan & Briefing)** (`A1-1`) | **8,51 / 10** | ⭐ **Empfohlen** |

### Runde 7: Wochen-Leporello (ausgewählt & implementiert)

- **Name & Herkunft:** Wochen-Leporello (`A2-1`, Platz 1 in Runde 2 bei A4 und A5, Platz 2 bei A1, A2, A3).
- **Beschreibung & Alltagsszenario:** Ab Wochenmitte falten Nutzer:innen vergangene Tage per `F` oder Klick auf das Falz-Symbol im Spaltenkopf zu schmalen 44-px-Papierfalzen zusammen; die verbleibenden offenen Spalten dehnen sich flüssig aus und schalten ab 245 px Breite via CSS `@container` automatisch in einen Semantischen Zoom mit einzeiliger Notiz-Vorschau, `−15m`/`+15m`-Schätzungs-Steppern (inkl. Undo-Toast) und direktem Fokus-Start für heute. Gefaltete Spalten bleiben aktive `data-day`-Drop-Targets mit Live-Auswirkungs-Feedback (`plan-impact.js`).
- **Gelöstes Problem & Nutzen:** Im 7-Spalten-Wochenboard belegen vergangene Tage ab Mittwoch unnötig Fläche, schneiden Titel ab und erzwingen für kleine Korrekturen Dialoge. Das Leporello schafft sofort Fokus und nutzbaren Raum für die relevanten Tage, ohne den Wochenzusammenhang zu verlieren.
- **Technische Umsetzung:** Reines Modul `js/leporello.js` (`normalizeFoldedDays`, `pastDaysInWeek`, `visibleFoldedDays`, `toggleFoldDay`, `toggleFoldPast`, `unfoldWeek`, `boardGridTemplate`, `clampEstimateStep`), gerätelokale Persistenz in `woche.leporello.v1` (Schema v1 und `woche.tracker.v1` bleiben unberührt), Styles in `src/styles/31-wochen-leporello.css`, Integration in `09-render-week-board.js`, `19-sehendes-umplanen.js` (`jumpToWeekDay` entfaltet Zieltag), `31a`/`31b`/`31c`.
- **Tests:** `tests/test_leporello.py` (Unit-Tests via `page.evaluate`, Persistenz & Storage-Trennung, `F`/`Shift+F` inkl. Eingabefeld-Schutz & Fokus-Transfer, Drag & Drop auf gefaltete Spalte mit `data-drop-impact`, Semantischer Zoom + `±15m`-Stepper + Undo, Wetter-Sprung, Mobile ohne Überlauf).
- **Status:** ✅ **Implementiert** auf Branch `feat/wochen-leporello` (siehe `CHANGELOG.md` unter `## [Unreleased]`).

### Weitere Ideen der Runde 7 (Backlog mit Status)

- **Kausaler Ketten-Solver & Voraussetzungs-Wächter** (Cluster `A3-1 + A5-1`): DAG-Constraint-Modul (`dependsOn`) für Backward-Deadline-Propagation, Reihenfolge-Inversions-Guard in `plan-impact.js` mit atomarem Ketten-Shift + Undo, Storno-/Lösch-Entscheidungskarte und ausführbare Front in `goal-runway.js`/`free-time.js`. 0 Schema-Änderungen. — **Status: ⭐ Empfohlen.**
- **Kontext-Wärme, Stotter-Detektor & Anschluss-Planer** (Cluster `A4-1 + A3-2`): Modelliert angefangene offene Aufgaben (`spent > 0`) über `sessions.endedAt` als abkühlenden Kontext und erkennt Stotter-Starts (≥ 3 kurze Timer < 10 Min → 15-Min-Anlaufschritt), inkl. Vorschlag für nahe Anschluss-Slots. 0 Schema-Änderungen. — **Status: ⭐ Empfohlen.**
- **Papier-Klammer** (`A2-2`): Multi-Select (`X` / Long-Press) über Board/Tag/Pool mit schwebender Stapel-Leiste, Stapel-Drag inkl. Live-Impact, Ghost-Auffächern und ID-basiertem Batch-Undo. 0 Schema-Änderungen. — **Status: ⭐ Empfohlen.**
- **Übergabe-Brief & Aufgaben-Kapsel** (`A1-1`): Bidirektionales Paste-to-Plan über `quick-entry.js` + `plan-impact.js` sowie lesbares Markdown-Status-Briefing mit realen `sessions`-Summen. 0 Schema-Änderungen. — **Status: ⭐ Empfohlen.**
- **Resilienz-Stresstest & Bruchpunkt-Kompass** (`A4-2`): Analytische N-1-Störungsanalyse über `PlanningContext`, Fristen und `dependsOn` (Bruchlast in Minuten + 1-Klick-Vorziehen). — **Status: ⏸ Zurückgestellt** (baut auf Ketten-Solver auf; Gefahr von Warn-Inflation neben Bugwelle).
- **Daten- & Zeit-Hygiene-Inspektor** (`A5-2`): Erkennt/repariert Session-Überlappungen, Timer-Ausreißer, Zeitstempel-Fehler, Duplikate und Browser-Storage-Quota im Daten-Dialog. — **Status: ⏸ Zurückgestellt** (wertvolles Wartungstool als eigener Hygiene-PR).
- **Verschlüsselter Reise-Tresor & Selektiver Auszug** (`A5-3`): WebCrypto AES-256-GCM + PBKDF2 Export-Container und leak-freier Teil-Export nach Kategorie/Ziel. — **Status: ⏸ Zurückgestellt** (wertvoller Security-PR).
- **Zustands- & Gelegenheits-Planer** (`A4-3`): Pull-Aktivierung von Vorratsaufgaben bei Storno-Fenstern, `dependsOn`-Entsperrung oder freien Langblöcken. — **Status: ⏸ Zurückgestellt** (Teilfälle in Ketten-Solver / Lückenlotse besser verortet).
- **Zeit-Skizze im Kalender** (`A2-3`): Direktes Aufziehen, Edge-Resize und Flex↔Fest-Drag im Kalender-Raster. — **Status: ⏸ Zurückgestellt** (Komfortfunktion mit hoher Touch-/Pointer-Komplexität).
- **Struktur-Kalibrierung & Empirische Split-Schwelle** (`A3-3`): Zeitgewichteter Hierarchical-Shrinkage-Estimator + IQR-Zerlegungsschwelle. — **Status: ⏸ Zurückgestellt** (Kaltstart und Regressionsrisiko in `insights.js`).
- **Arbeits- & Lebens-Sphären** (`A1-2`): Kategorien in Sphären mit eigenen Zeitfenstern und Cross-Sphere-Zeitblockern. — **Status: ⏸ Zurückgestellt** (erfordert neue persistierte/synchronisierte Struktur).
- **Leitplanken-Motor** (`A3-4`): Gerätelokale deklarative Plan-Invarianten (`daily-cap`, `weekly-floor`, `day-guard`, `staleness-guard`). — **Status: ✖ Verworfen** (gerätelokale Divergenz zwischen Browser/Desktop/Android, Regel-Konfigurationslast).
- **Arbeits-Experimente** (`A1-3`): Lokales N-of-1-Selbstversuchs-Labor im Rückblick mit Vorher/Nachher-Baseline. — **Status: ✖ Verworfen** (hohes Risiko statistischer Scheinkorrelationen im Alltagsrauschen, Schema-Erweiterung).
- **Schärfe-Horizont & Rolling-Wave-Planer** (`A4-4`): Persönlicher Planungshorizont + neues `plannedWeek`-Feld. — **Status: ✖ Verworfen** (bricht bestehende `day: null`-Invariante in `state-model.js`, hohe Sync-/UI-Komplexität).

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
