# Feature-Katalog (`woche.`)

> **Kompakter Katalog für Agenten.** Pro Idee stehen hier nur Name, Beschreibung (1–2 Sätze), gelöstes Problem und 2–3 Nutzungsszenarien. Ausführliche Benutzerseiten mit Screenshots liegen in `docs/features/` (**für Agenten nicht lesen**).

---

## Umgesetzt

### Wochenfahrplan (`js/week-plan.js`) — umgesetzt
- **Beschreibung:** Auf Knopfdruck „Woche durchplanen“ schlägt `woche.` eine realistische Verteilung offener, flexibler Einzelaufgaben auf freie Tage der Woche vor. Es ändert sich nur der Tag (`task.day`), niemals eine feste Uhrzeit; einzelne oder alle Vorschläge sind mit Rückgängig übernehmbar.
- **Gelöstes Problem:** Kapazität, Lücken und Prognose rechneten bisher getrennt, ohne konkret zu sagen, an welchem Tag die offenen Aufgaben realistisch aufgehen.
- **Nutzungsszenarien:**
  - Sonntagabend: Mit einem Klick einen machbaren Wochenplan erstellen.
  - Überbuchten Mittwoch durch Vorziehen flexibler Aufgaben auf luftigere Tage entlasten.
  - Überfällige Aufgaben automatisch mit Fristpriorität in freie Restkapazität einordnen.

### Tagesdrehbuch („Feierabend realistisch“) (`js/free-time.js`) — umgesetzt
- **Beschreibung:** Der Lückenlotse spielt alle offenen flexiblen Aufgaben des Tages chronologisch in die freien Lücken ein und nennt den realistischen Feierabend bzw. Aufgaben, die heute nicht mehr passen.
- **Gelöstes Problem:** Eine pauschale Zahl „3 Std frei“ verrät nicht, ob die Aufgaben in der Reihenfolge der Lücken tatsächlich fertig werden.
- **Nutzungsszenarien:**
  - Morgens sofort prüfen, ob der geplante Tag vor dem Abend zu schaffen ist.
  - Bei Überlauf direkt in der Reihenfolge sehen, welche Aufgaben verschoben werden sollten.
  - Per Klick auf einen Eintrag im Drehbuch direkt die Fokusaufgabe wählen.

### Wiedereinstiegs-Zettel (`task.nextStep`) — umgesetzt
- **Beschreibung:** Beim Stoppen des Fokus-Timers (bei > 0 Sekunden, nicht beim Erledigen) erscheint eine nicht-modale Zeile für den nächsten Schritt. Er wird beim nächsten Start, im Lückenlotsen und in der Weichenstellung angezeigt.
- **Gelöstes Problem:** Nach einer Unterbrechung kostet der gedankliche Wiedereinstieg in eine Aufgabe unnötig viel Zeit.
- **Nutzungsszenarien:**
  - Steuererklärung pausieren und „Belege Nov fehlen“ als nächsten Schritt festhalten.
  - In einer kleinen Lücke direkt am letzten Stand weiterarbeiten.
  - Bei liegen gebliebenen Aufgaben in der Weichenstellung sofort sehen, wo es weitergeht.

### Ziele mit Unterzielen (Hierarchie) (`js/goals.js`) — umgesetzt
- **Beschreibung:** Ziele lassen sich beliebig tief verschachteln, per Drag & Drop oder Menü verschieben und wieder herauslösen. Der Fortschritt eines Oberziels aggregiert automatisch alle Unterziele (zyklenfrei und sync-fähig).
- **Gelöstes Problem:** Große Lebens- oder Jahresziele ließen sich bisher nicht in klare Etappenziele gliedern.
- **Nutzungsszenarien:**
  - Lebensziel → Etappenziel → konkreter Schritt als 3-Ebenen-Baum abbilden.
  - Per Drag & Drop ein bestehendes Ziel einem anderen Oberziel zuordnen oder herauslösen.
  - Auf Android über das Verschieben-Menü ohne Drag & Drop umstrukturieren.

### Rich-Text-Editor mit Tiptap (`src/rich-editor.js` → `js/rich-editor.js`) — umgesetzt
- **Beschreibung:** Notizfelder in Aufgaben, Ideen und Zielen nutzen einen Tiptap-Editor mit Live-Markdown-Formatierung (`# Überschrift`, `- Liste`, `[ ] Aufgabe`, `**fett**`, `_kursiv_`, `~~durchgestrichen~~`) und Syntax-Platzhalter. Die Speicherung bleibt kompatibles Markdown.
- **Gelöstes Problem:** Reines Plaintext-Formatieren erforderte manuelle Syntaxzeichen und separaten Vorschau-Modus.
- **Nutzungsszenarien:**
  - Beim Tippen von `#` oder `-` direkt strukturierte Überschriften und Listen sehen.
  - Checklisten mit `[ ]` anlegen und per Klick abhaken.
  - Bestehende Markdown-Notizen nahtlos bearbeiten und sicher (XSS-geschützt) anzeigen.

### Temporärer Handyzugriff (60 Minuten) (`src-tauri/src/phone.rs`) — umgesetzt
- **Beschreibung:** Die Desktop-App gibt offene Aufgaben bei Bedarf per QR-Code für 60 Minuten im lokalen WLAN frei; Änderungen vom Handy laufen über denselben ETag-Merge in den gemeinsamen Speicher.
- **Gelöstes Problem:** Unterwegs im Haushalt oder Büro ließen sich Tagesaufgaben nicht schnell am Handy nachschauen oder anpassen.
- **Nutzungsszenarien:**
  - Im selben WLAN den QR-Code scannen und offene Aufgaben auf dem Handy prüfen.
  - Unterwegs eine neue Aufgabe für heute oder morgen anlegen und Notizen ergänzen.
  - Sitzung vorzeitig beenden oder automatisch nach 60 Minuten ablaufen lassen.

### Wochen-Leporello (`js/leporello.js`) — umgesetzt
- **Beschreibung:** Vergangene oder einzelne Tage im Wochenboard lassen sich platzsparend falten; Schätzungen können direkt auf der Wochenkarte in Schritten angepasst werden.
- **Gelöstes Problem:** Auf schmaleren Bildschirmen nahmen erledigte Tage zu viel Platz ein und Schätzungsänderungen erforderten einen Dialog.
- **Nutzungsszenarien:**
  - Am Donnerstag Montag bis Mittwoch falten, um den Rest der Woche klarer zu sehen.
  - Eine Dauer auf der Karte schnell von 30 auf 45 Minuten anheben.

### Lückenlotse (`js/free-time.js`) — umgesetzt
- **Beschreibung:** Berechnet freie Zeitfenster zwischen festen Terminen im konfigurierbaren Tagesrahmen (Standard 07:00–22:00) und schlägt bis zu drei flexible Aufgaben vor, die realistisch in die nächste Lücke passen. *(Hinweis: Bewusst ohne automatisches Verschieben, ohne Bewertung von Gebeten und ohne Freiraum-Budget pro Wochentag, um Doppelzählungen zu vermeiden.)*
- **Gelöstes Problem:** Die App kannte die Tageskapazität als Zahl, aber nicht, wann zwischen festen Terminen wirklich freie Fenster liegen.
- **Nutzungsszenarien:**
  - Zwischen zwei Terminen in 40 Minuten die passendste offene Aufgabe finden.
  - Ehrlich erkennen, wenn keine Lücke groß genug für eine große Aufgabe ist.

### Zielatlas, Zielcockpit & Ziel-Flugbahn (`js/goal-dashboard.js`, `js/goal-runway.js`) — umgesetzt
- **Beschreibung:** Übersichtliche Master-Detail-Ansicht für Ziele und Ideen mit Cockpit-Kennzahlen, Verlauf, Abhängigkeitsgraph, Flugbahn-Prüfung gegen freie Restzeit und Vorrats-Einplanung ungeplanter Aufgaben.
- **Gelöstes Problem:** Langfristige Ziele und ungeplante Ideenaufgaben verloren im Tagesgeschäft leicht den Bezug zur realen Restkapazität.
- **Nutzungsszenarien:**
  - Frühzeitig sehen, ob ein aktives Ziel bis zum Zieldatum realistisch in die freie Zeit passt.
  - Ungeplante Zielaufgaben über „Aus Vorrat“ gezielt auf freie Tage verteilen.

### Bugwellen-Simulator & Wellenbrecher (`js/bow-wave.js`) — umgesetzt
- **Beschreibung:** Simuliert deterministisch über 21 Tage, wohin ein Überlauf wandert, und schlägt konkrete Wellenbrecher-Aktionen vor.
- **Gelöstes Problem:** Einzelne überbuchte Tage lösten unbemerkt Kettenreaktionen in den Folgewochen aus.
- **Nutzungsszenarien:**
  - Vor dem Annehmen neuer Aufgaben sehen, ob eine Bugwelle entsteht.
  - Mit einem vorgeschlagenen Wellenbrecher eine überfüllte Woche frühzeitig glätten.

### Wiederkehr-Gedächtnis (`js/rhythm-memory.js`) — umgesetzt
- **Beschreibung:** Erkennt wiederkehrende Muster und Jahres-Echos aus erledigten Einzelaufgaben ohne Schemaänderung und schlägt das erneute Einplanen vor.
- **Gelöstes Problem:** Aufgaben ohne feste Serienregel (z. B. Friseur, Pflanzen, Jahrespflichten) wurden leicht vergessen.
- **Nutzungsszenarien:**
  - An eine jährliche Pflicht erinnert werden, bevor die Frist ansteht.
  - Eine erkannte Routine per Klick einplanen oder in eine Serie umwandeln.

### Fristen mit Kipppunkt & Sehendes Umplanen (`js/deadline.js`, `js/plan-impact.js`) — umgesetzt
- **Beschreibung:** Rückwärtsplanung von Fristen gegen reale nutzbare Tageskapazität (21-Tage-Horizont) sowie Live-Auswirkungsprüfung (Kollisionen, Lücken, Frist-Domino) beim Verschieben.
- **Gelöstes Problem:** Planungstag und Frist waren früher identisch, wodurch Folgen von Verschiebungen unsichtbar blieben.
- **Nutzungsszenarien:**
  - Rechtzeitig sehen, ab welchem Tag eine Fristaufgabe begonnen werden muss.
  - Vor dem Verschieben erkennen, ob am Zieltag ein Konflikt oder ein Fristverzug entsteht.

### Sync & Persistenz Stufen 0–2 (`js/sync-merge.js`, `js/shared-store.js`) — umgesetzt
- **Beschreibung:** Dialog-Konfliktschutz, feld- und instanzgenaue Zeitstempel (`meta`), 90-Tage-Grabsteine, konvergenter Merge und atomare lokale JSON-Datei mit ETag/`If-Match` und 30 Backups. *(Details: `docs/developer/persistence-and-synchronization.md`.)*
- **Gelöstes Problem:** Mehrere Tabs oder Browser auf demselben Rechner konnten sich gegenseitig Daten überschreiben.
- **Nutzungsszenarien:**
  - Gleichzeitig in Chrome und Edge unterschiedliche Felder derselben Aufgabe ändern.
  - Bei einem Löschkonflikt die Aufgabe bewusst wiederherstellen statt still zu verlieren.

### Schema-Registry & Vorwärtskompatibilität (`js/schema-registry.js`) — umgesetzt
- **Beschreibung:** Zentrale deklarative Beschreibung aller Felder für Aufgaben, Ideen/Ziele und Zeitbuchungen als Single Source of Truth für Feldlisten, Dialog-Abgleich, Konflikt-Labels (`nextStep` inkl.) und unverändertes Durchreichen unbekannter Felder künftiger Versionen.
- **Gelöstes Problem:** Neue Felder mussten bisher an mehreren Stellen synchron gepflegt werden.
- **Nutzungsszenarien:**
  - Ein neues Feld einmalig in der Registry pflegen, statt mehrere Listen manuell abzugleichen.
  - Unbekannte Felder künftiger App-Versionen verlustfrei durch Normalisierung und Merge reichen.

### Verfügbarkeits-Schicht (Kalender-Profile) (`js/availability.js`) — umgesetzt
- **Beschreibung:** Gerätespezifische Tagesrahmen pro Wochentag sowie Abwesenheits-Zeiträume (z. B. Urlaub) unter `woche.availability.v1`. Abwesenheiten klammern freie Lücken im Lückenlotsen und Tagesband sauber aus.
- **Gelöstes Problem:** Ein einheitlicher Tagesrahmen 07:00–22:00 bildet Urlaube oder kürzere Wochenenden nicht realistisch ab.
- **Nutzungsszenarien:**
  - Urlaub direkt im Lückenlotsen eintragen, damit keine unrealistischen freien Lücken angezeigt werden.
  - Unterschiedliche Tagesrahmen für Wochenende und Werktage definieren.

### Tagesband mit Passform-Echo (`js/day-band.js`) — umgesetzt
- **Beschreibung:** Proportionales Tagesband innerhalb des Lückenlotsen mit vergangenen, belegten und freien Segmenten samt Jetzt-Linie. Ein Klick auf eine freie Lücke schaltet das Passform-Echo auf der Aufgabenliste um (passende Aufgaben hervorgehoben, übrige abgeblendet).
- **Gelöstes Problem:** Listenansichten machen das Verhältnis zwischen freien Zeitfenstern und Aufgabendauern schwer greifbar.
- **Nutzungsszenarien:**
  - Sofort erkennen, wo der größte freie Block des Tages liegt.
  - Eine Lücke anklicken, um nur wirklich hineinpassende Aufgaben fokussiert zu sehen.

### ICS-Termin-Brücke (`js/ics-bridge.js`) — umgesetzt
- **Beschreibung:** Reiner, abhängigkeitsfreier RFC-5545-Parser für den lokalen Read-only-Import von `.ics`-Kalenderdateien (inkl. Line-Unfolding, `DURATION`, Ganztages-Events, UTC `Z` und `DAILY`/`WEEKLY`-`RRULE`). Externe Termine blockieren freie Lücken, ohne `state.tasks` zu verändern.
- **Gelöstes Problem:** Externe Arbeits- oder Familientermine mussten bisher doppelt eingetragen werden.
- **Nutzungsszenarien:**
  - Teamkalender lokal als `.ics` einlesen, damit Meetings Lücken im Lückenlotsen blockieren.
  - Importierte Termine jederzeit über „ICS leeren“ restlos entfernen.

### Energie- & Fokus-Resonanz (`js/focus-resonance.js`) — umgesetzt
- **Beschreibung:** Rein deterministische, lokale Ableitung starker Fokusfenster (Morgens/Mittags/Nachmittags/Abends) pro Kategorie aus eigenen Zeitbuchungen (ab mindestens 3 Buchungen). Passende Vorschläge im Lückenlotsen erhalten einen ruhigen Hinweis (`Starkes Fokusfenster`).
- **Gelöstes Problem:** Die App kannte bisher nur freie Minuten, nicht aber, wann eine Kategorie erfahrungsgemäß besonders gut gelingt.
- **Nutzungsszenarien:**
  - Morgens gezielt Hinweise für tiefe Arbeit sehen, ohne Cloud oder Gamification.
  - Nachmittags ruhige Routineaufgaben passend zu den eigenen Buchungen priorisieren.

---

## Zurückgestellt

### Warteschleife & Latenz-Kipppunkt
- **Beschreibung:** Aufgaben mit Status „Wartet auf …“ (inkl. Datum oder Person) aus der Tageslast ausklammern und nach Ablauf der Wartezeit wieder nach vorn holen.
- **Gelöstes Problem:** Blockierte Aufgaben verstopfen derzeit die tägliche Aufgabenliste oder die Weichenstellung.
- **Nutzungsszenarien:**
  - Eine Rechnung auf „Wartet auf Beleg“ parken, bis sie beantwortet wurde.
  - Vor einer Frist rechtzeitig erinnert werden, wenn noch keine Rückmeldung kam.

### Ehrlichkeits-Kalibrierung & Wochen-Absicht
- **Beschreibung:** Wöchentliche Rückschau misst geplante gegen tatsächliche Fokusstunden und erlaubt bis zu drei bewusste Wochen-Absichten als Leitstern im Rückblick.
- **Gelöstes Problem:** Eine reine Quote `erledigt / geplant` sagt nicht aus, ob die wirklich wichtigen Vorhaben vorangekommen sind.
- **Nutzungsszenarien:**
  - Montags drei Schwerpunkte für die Woche festlegen.
  - Freitags im Rückblick nüchtern sehen, ob diese drei Schwerpunkte gelungen sind.

### Globale Spurensuche & Altlasten-Fang
- **Beschreibung:** Ansichtübergreifende Suche über Aufgaben, Notizen, Wiedereinstiegs-Zettel, Ideen und Ziele sowie gezielter Filter für ältere unberührte Einträge.
- **Gelöstes Problem:** Informationen verteilen sich über mehrere Ansichten und müssen bisher dort jeweils einzeln gesucht werden.
- **Nutzungsszenarien:**
  - Per Kurzbefehl alle Notizen und Aufgaben zu einem Stichwort sofort finden.
  - Beim Monatsrückblick veraltete Ideen und Aufgaben aufräumen.

### Kontext-Wechsel-Kosten-Wächter
- **Beschreibung:** Erkennt Tage, an denen viele kurze Aufgaben aus stark unterschiedlichen Kategorien dicht aufeinander folgen, und schlägt ruhige Themen-Blöcke (Batching) vor.
- **Gelöstes Problem:** Häufige mentale Wechsel zwischen Arbeit, Haushalt, Behörden und Lernen kosten spürbar Konzentration, obwohl jede Aufgabe einzeln klein wirkt.
- **Nutzungsszenarien:**
  - Am Morgen sehen, dass drei ähnliche Erledigungen gebündelt schneller von der Hand gehen.
  - Eine überlastete Agenda durch ruhige Themen-Cluster entzerren.

### Stille Kapazitäts-Signatur
- **Beschreibung:** Verdichtet die letzten vier Wochen lokal zu einer schlichten Wochen-Signatur (typische Fokusfenster, Pufferbedarf, Überlaufmuster), ohne Ziele zu bewerten.
- **Gelöstes Problem:** Einzelne Statistiken erklären selten, warum sich jede Woche ähnlich voll anfühlt.
- **Nutzungsszenarien:**
  - Auf einen Blick erkennen, welcher Wochentag verlässlich Luft für tiefe Arbeit bietet.
  - Die eigene realistische Wochenkapazität ohne Ratespiel nachjustieren.

---

## Verworfen

- **KI-Cloud-Assistent / LLM-Planer:** Verworfen, um 100 % Local-First, offline-fähig, kostenlos und deterministisch zu bleiben.
- **Automatische Verschiebungen ohne Rückfrage:** Verworfen zugunsten ruhiger Vorschläge mit ausdrücklicher Übernahme und Rückgängig.
- **Gamification (Streaks, Punkte, Badges):** Verworfen, weil sie dem ruhigen Charakter der App widerspricht und Gebete/Routinen nicht bewertet werden sollen.

---

## Futuristische Innovationen (Bewertungsmatrix)

Bewertungsskala 1–5 (höher = besser). *(Die Spalte „technische Machbarkeit“ wurde bewusst entfernt.)*

| Idee | Nutzen | Innovation | Alltag | UX / Klarheit | Langfristiges Potenzial | Status |
|---|---:|---:|---:|---:|---:|---|
| Wochenfahrplan | 5 | 4 | 4 | 4 | 5 | ✅ umgesetzt |
| Tagesdrehbuch („Feierabend realistisch“) | 4 | 3 | 4 | 4 | 3 | ✅ umgesetzt |
| Wiedereinstiegs-Zettel | 4 | 3 | 4 | 5 | 3 | ✅ umgesetzt |
| Ziele mit Unterzielen (Hierarchie) | 5 | 4 | 5 | 4 | 5 | ✅ umgesetzt |
| Wochen-Leporello | 4 | 4 | 4 | 5 | 4 | ✅ umgesetzt |
| Mehrwochen-Bugwellen-Simulator | 5 | 5 | 4 | 4 | 5 | ✅ umgesetzt |
| Wiederkehr-Gedächtnis | 5 | 5 | 5 | 4 | 4 | ✅ umgesetzt |
| Ziel-Flugbahn & Vorrats-Allokator | 5 | 4 | 4 | 4 | 5 | ✅ umgesetzt |
| Tagesband mit Passform-Echo | 4 | 4 | 4 | 5 | 4 | ✅ umgesetzt |
| Warteschleife & Latenz-Kipppunkt | 4 | 4 | 4 | 4 | 4 | ⏸ zurückgestellt |
| Verfügbarkeits-Schicht | 5 | 3 | 5 | 4 | 5 | ✅ umgesetzt |
| Energie- & Fokus-Resonanz | 5 | 5 | 4 | 4 | 5 | ✅ umgesetzt |
| Kontext-Wechsel-Kosten-Wächter | 4 | 5 | 4 | 4 | 4 | 💡 Idee |
| Stille Kapazitäts-Signatur | 4 | 4 | 5 | 4 | 5 | 💡 Idee |
| Ehrlichkeits-Kalibrierung & Wochen-Absicht | 4 | 3 | 4 | 4 | 3 | ⏸ zurückgestellt |
| Globale Spurensuche & Altlasten-Fang | 4 | 3 | 4 | 4 | 3 | ⏸ zurückgestellt |
