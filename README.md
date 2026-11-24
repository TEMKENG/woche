# `woche.`

**Ein ruhiger, lokaler Wochen-Tracker für alles, was du vorhast, und alles, was du geschafft hast.**

`woche.` plant deine Woche auf einem Blatt, misst nebenbei, wie lange Dinge bei dir wirklich dauern, und sagt dir ehrlich, ob dein Plan aufgeht. Gedanken, die noch keine Aufgabe sind, parkst du in der **Ideen-Inbox**. Bei Aufgaben mit Frist sagt dir der **Kipppunkt**, wann du spätestens anfangen musst. Liegengebliebenes rutscht nicht still weiter, sondern jede offene Aufgabe von gestern bekommt eine bewusste Entscheidung. Kein Konto, keine Cloud, kein Build-Schritt. Alles bleibt auf deinem Rechner: im Browser und, über den mitgelieferten lokalen Server, in **einer gemeinsamen Datei für alle Browser** auf diesem Computer. Chrome, Edge und Firefox sehen dieselben Daten, und gleichzeitige Änderungen werden zusammengeführt statt überschrieben.

![Tagesansicht mit laufendem Fokus-Timer, Tagesleiste, Schnellzeile und Lückenlotse](docs/assets/screenshots/day-view.png)

<sub>Tagesansicht von heute: Fokus-Timer mit Suche, Tagesleiste, Schnellzeile und der Lückenlotse mit der nächsten freien Lücke zwischen festen Terminen. Darunter (nicht im Bild) folgen Weichenstellung, Fristen im Blick und die Tagesliste. Alle Screenshots stammen aus der laufenden App mit erfundenen Beispieldaten ([`tests/readme_screenshots.py`](tests/readme_screenshots.py)).</sub>

---

## Inhalt

- [Überblick](#überblick)
- [Ansichten im Bild](#ansichten-im-bild)
- [Wie alles zusammenhängt](#wie-alles-zusammenhängt)
- [Funktionen](#funktionen)
- [Installation und Start](#installation-und-start)
- [Benutzerhandbuch](#benutzerhandbuch)
- [Technische Architektur](#technische-architektur)
- [Entwicklung](#entwicklung)
- [Daten und Backup](#daten-und-backup)
- [Bekannte Einschränkungen](#bekannte-einschränkungen)
- [Mögliche Erweiterungen](#mögliche-erweiterungen)
- [Änderungen](#änderungen)

---

## Überblick

**Wofür?** `woche.` ist ein persönliches Werkzeug für eine einzelne Person, die ihre Woche bewusst planen und am Ende sehen möchte, was daraus geworden ist: Arbeit, Familie, Haushalt, Gesundheit, Lernen.

**Welches Problem löst es?** Die meisten To-do-Listen kennen nur „offen“ und „erledigt“. Sie wissen nicht, dass eine „30-Minuten-Aufgabe“ bei dir meist 40 Minuten dauert. Sie merken auch nicht, dass der Donnerstag längst überbucht ist oder dass dieselbe Aufgabe seit zwei Wochen von Tag zu Tag weitergeschoben wird. Und sie sagen dir nicht, dass eine Frist am Freitag schon heute einen Start braucht, weil die Abende bis dahin voll sind. `woche.` lernt aus deinen eigenen Zeitbuchungen und macht genau diese Lücke zwischen Plan und Wirklichkeit sichtbar, ohne zu belehren. Die App weiß nicht nur, *was* du erledigen willst, sie hilft dir zu entscheiden, *was du wann sinnvoll erledigen kannst*.

**Für wen?** Für Menschen, die privat und beruflich in Wochen denken, ihre Daten lokal behalten wollen und eine ruhige Oberfläche einer Funktionsfülle vorziehen. Die Oberfläche ist deutschsprachig.

**Typische Szenarien**

| Moment | Was `woche.` tut |
|---|---|
| Sonntagabend oder Montagmorgen | Woche im Board planen, per Schnellzeile in einem Satz: `Steuer morgen 1,5h #finanzen !` |
| Morgens beim Öffnen | Tagesansicht von heute. Liegengebliebenes von gestern wartet auf eine Entscheidung, **Fristen im Blick** zeigen, was heute angefangen werden muss. |
| Zwischendurch eine Idee | `I` drücken, Gedanken tippen, `Enter`. Er landet in der Ideen-Inbox, ohne Datum und ohne die Planung zu belasten. |
| Während der Arbeit | Fokus-Timer für eine Aufgabe von heute starten. Er läuft auch nach einem Neuladen weiter und bucht über Mitternacht korrekt. Der Lückenlotse sagt, was in die nächste freie Lücke passt. |
| Mitten in der Woche | Das Wochen-Wetter zeigt, wie wahrscheinlich der Plan aufgeht und welcher Tag überbucht ist. |
| Freitag / Sonntag | Im Rückblick sehen, was geschafft wurde, wie viel Fokuszeit pro Tag und in welchen Kategorien. |

---

## Ansichten im Bild

| Wochenansicht mit Wochen-Wetter | Kalender (Woche) mit festen Terminen |
|---|---|
| ![Wochenansicht mit Board und Wochen-Wetter](docs/assets/screenshots/week-view.png) | ![Kalender-Wochenansicht mit festen Terminen und Flexibel-Zeile](docs/assets/screenshots/kalender-woche.png) |
| **Ideen-Inbox** | **Rückblick** |
| ![Ideen-Inbox mit geparkten Ideen und Archiv](docs/assets/screenshots/ideen.png) | ![Rückblick mit Fokuszeit pro Tag und Kategorien](docs/assets/screenshots/review.png) |
| **Weichenstellung** | **Fristen im Blick (Kipppunkte)** |
| ![Weichenstellung für liegengebliebene Aufgaben](docs/assets/screenshots/weichenstellung.png) | ![Fristen im Blick: Reisepass-Antrag, heute anfangen](docs/assets/screenshots/kipppunkte.png) |
| **Aufgabendialog mit Frist und Zeiterfassung** | **Nachtausgabe (Dunkelmodus)** |
| ![Aufgabendialog mit Frist, Kipppunkt und realistischer Dauer](docs/assets/screenshots/task-dialog.png) | ![Wochenansicht im Dunkelmodus](docs/assets/screenshots/week-dark.png) |
| **Fokus-Auswahl in der Tagesansicht** | **Kategoriensuche: `#Gebe` findet *Glaube & Gebet*** |
| ![Fokus-Panel der Tagesansicht mit Auswahlfeld für die Aufgaben des Tages](docs/assets/screenshots/fokus-auswahl-tag.png) | ![Fokus-Suche mit #Gebe: Kategorie-Chip Glaube & Gebet und passender Treffer](docs/assets/screenshots/kategorie-suche.png) |
| **Gleichzeitig in zwei Tabs geändert** | **Ungespeicherte Eingaben beim Schließen (`Esc` / `Alt+Q`)** |
| ![Aufgabendialog mit Konfliktauswahl: deine Eingabe oder die Fassung aus dem anderen Tab](docs/assets/screenshots/konflikt-dialog.png) | ![Aufgabendialog mit Hinweis auf ungespeicherte Änderungen: weiter bearbeiten oder verwerfen](docs/assets/screenshots/dialog-schliessen.png) |
| **Weichenstellung eingeklappt** | **Datenmenü mit gemeinsamem Speicher** |
| ![Eingeklappte Weichenstellung: nur Kopf mit Anzahl und Ausklappen](docs/assets/screenshots/weichenstellung-eingeklappt.png) | <img src="docs/assets/screenshots/datenmenue.png" alt="Datenmenü: gemeinsamer Speicher aktiv, Export, Import, Sicherungen" width="60%"> |
| **Sehendes Umplanen (`M`)** | **Die ganze Tagesansicht** |
| ![Sehendes Umplanen: 7-Tage-Auswirkung mit Kapazitätspegel und Alternativtag](docs/assets/screenshots/sehendes-umplanen.png) | <a href="docs/assets/screenshots/day-full.png"><img src="docs/assets/screenshots/day-full.png" alt="Komplette Tagesansicht mit Weichenstellung, Fristen und Tagesliste" width="100%"></a> |
| **Handy: Tag, Woche, Ideen** | |
| <img src="docs/assets/screenshots/mobile-day.png" alt="Tagesansicht auf dem Handy" width="32%"> <img src="docs/assets/screenshots/mobile-week.png" alt="Wochenansicht auf dem Handy" width="32%"> <img src="docs/assets/screenshots/mobile-ideen.png" alt="Ideen-Inbox auf dem Handy" width="32%"> | |

---

## Wie alles zusammenhängt

`woche.` trennt bewusst vier Fragen, die klassische To-do-Listen in einem Feld vermischen:

| Frage | Wo sie beantwortet wird | Was dabei *nicht* passiert |
|---|---|---|
| **Will ich das überhaupt?** | **Ideen-Inbox**: Gedanken ohne Tag, Dauer oder Priorität | Ideen zählen nicht zur Last, blockieren keine Zeit und erscheinen nicht im Fokus. |
| **Wann habe ich es vor?** | **Planungstag** einer Aufgabe (Board, Schnellzeile, Dialog) | Der Tag ist ein Vorhaben, keine Pflicht. Liegengebliebenes landet in der Weichenstellung statt still weiterzurutschen. |
| **Wann *muss* es fertig sein?** | optionale **Frist** → **Kipppunkt** | Die Frist verschiebt nichts von selbst, sie sagt nur, ab wann es eng wird. |
| **Wann *passiert* es?** | **feste Uhrzeit** (Termine, Gebete, Abholzeiten, auch als Serie) | Die Priorität sagt nie, wann etwas stattfindet, nur, wie wichtig es ist. |

Daraus ergibt sich der Weg eines Gedankens bis zur erledigten Aufgabe:

```mermaid
flowchart LR
  I["💡 Idee<br/>(Inbox, ohne Termin)"] -- "Zur Aufgabe" --> T["Aufgabe<br/>Tag · Dauer · Priorität<br/>optional Frist / Uhrzeit"]
  T -- "Planungstag ist heute" --> F["Fokus<br/>nur Aufgaben von heute"]
  F -- "Timer / Nachtrag" --> Z["Zeiterfassung<br/>(Buchungen am Arbeitstag)"]
  Z -- "lernt" --> K["Zeitfaktor und Kapazität"]
  K --> W["Wochen-Wetter"] & L["Lückenlotse"] & P["Kipppunkt"] & S["Weichenstellung"]
  C["Feste Termine und Serien"] --> L & P
  T -- "Tag vorbei, offen" --> S
  P -- "Heute anfangen" --> F
```

- **Zeiterfassung ist die Grundlage für alles Weitere.** Jede Buchung, ob Timer oder Nachtrag, trägt den Tag, an dem gearbeitet wurde. Aus Schätzung und tatsächlicher Dauer lernt `woche.` deinen **Zeitfaktor** („Arbeit ×1,3“), aus den letzten Wochen deine **Tageskapazität**. Davon leben das Wochen-Wetter, die Vorschläge der Weichenstellung, der Lückenlotse und der Kipppunkt.
- **Feste Termine strukturieren den Tag.** Einmalig oder wiederkehrend, wie Gebete oder Karate, stehen sie im Kalender an ihrer Uhrzeit. Der Lückenlotse rechnet die freien Lücken dazwischen aus, und der Kipppunkt nutzt genau diese Lücken, gedeckelt durch deine Kapazität.
- **Wiederkehrende Aufgaben** erzeugen jeden Tag einen eigenen Termin. Der Termin von heute ist im Fokus startbar und wird einzeln abgehakt und gebucht. Serien haben keine Frist, und verpasste Termine landen nicht in der Weichenstellung.
- **Der Fokus gehört dem Heute.** Starten lässt sich nur, was für heute geplant ist. Aufgaben anderer Tage findet die Suche trotzdem, sie öffnet dann die Details. *Auf heute legen* bzw. *Heute anfangen* macht eine Aufgabe bewusst zu einer von heute.

---

## Funktionen

### Fünf Ansichten: Tag, Woche, Kalender, Rückblick, Ideen

- **Tag** (Standard): Kopf mit Datum und Tagesfortschritt, Fokus-Panel, Tagesleiste Mo–So, offene und erledigte Aufgaben, Tagesbalance und Kategorien.
- **Woche**: Wochenboard Montag bis Sonntag mit Karten, Wochenfortschritt, Wochen-Wetter und Fokus-Panel.
- **Rückblick**: Erledigungsquote, Fokuszeit pro Tag (geplant gegen erfasst), stärkster Tag, Kategorien, erledigte Aufgaben und alle Fokussessions.
- **Ideen**: der Ideenparkplatz für Gedanken ohne Termin (siehe unten).

Wechsel über die Reiter oben oder die Tasten `1` / `2` / `3` / `4` / `5` (Tag, Woche, Kalender, Rückblick, Ideen). Die zuletzt gewählte Ansicht wird gemerkt.

### Weichenstellung: Liegengebliebenes bewusst entscheiden

![Weichenstellung](docs/assets/screenshots/weichenstellung.png)

**Zweck:** Offene Aufgaben vergangener Tage verschwinden nicht mehr still in der Vergangenheit, und sie werden auch nicht pauschal auf heute gekippt. Jede bekommt genau eine Entscheidung.

**So funktioniert es:**
- In der Tagesansicht von **heute** erscheint der Bereich „Liegen geblieben“, sobald es offene Einzelaufgaben aus den letzten 13 Tagen gibt, auch aus der Vorwoche.
- Pro Aufgabe gibt es vier Weichen: **Heute**, einen **Vorschlag** (z. B. „Fr 20. · leichtester Tag“), **Erledigt** und **Loslassen**.
- **Der Vorschlag** rechnet mit der realistischen Last der kommenden Tage: Schätzung × persönlicher Zeitfaktor, abzüglich bereits erfasster Zeit.
  - Ist deine Tageskapazität bekannt, nimmt er den frühesten Tag, auf dem die Aufgabe noch Platz hat („passt noch rein“), sonst den leichtesten Tag.
  - Aufgaben von Werktagen landen wieder auf Werktagen. Ein leeres Wochenende ist „leicht“, aber nicht der Ort für Arbeit.
  - Am Sonntag schaut der Vorschlag in die neue Woche.
- **Alle nach Vorschlag verteilen** wendet genau die angezeigten Vorschläge an. Wichtige und große Aufgaben werden zuerst platziert, und jede Platzierung zählt zur Last des Tages.
- **Wanderer:** `woche.` merkt sich, wie oft eine Aufgabe schon von einem vergangenen Tag weitergeschoben wurde. Ab dem dritten Mal erscheint ein leiser Hinweis wie „4× gewandert, seit 13 Tagen unterwegs“, zusammen mit **Kleiner machen**, das den Dialog direkt auf der Schätzung öffnet. Auf der Karte bleibt eine kleine Spur („4×“).
- Jede Entscheidung lässt sich per Toast **rückgängig** machen. *Loslassen* entfernt die Aufgabe samt ihrer Zeitbuchungen, *Rückgängig* holt beides zurück.
- **Einklappen:** Der Knopf *Einklappen* rechts im Kopf faltet die Liste weg. Es bleibt nur „Liegen geblieben“ mit der Anzahl. *Ausklappen* zeigt alles wieder. Der Zustand gilt für diesen Browser und bleibt über Ansichtswechsel und Neuladen erhalten.

**Bedienung:** Mit Maus, Touch oder Tastatur. Nach jeder Entscheidung bleibt der Fokus in der Liste, sodass `Enter` die nächste Aufgabe entscheidet. Alle Knöpfe haben vollständige Screenreader-Beschriftungen.

### Ideen-Inbox: festhalten, ohne zu planen

<img src="docs/assets/screenshots/idee-parken.png" alt="Schnellerfassung einer Idee mit der Taste I" width="420" align="right">

Nicht jeder Gedanke ist schon eine Aufgabe. Wer „Familienausflug an den See“ sofort mit Tag und Dauer planen muss, plant ihn entweder zu früh oder vergisst ihn. Der **Ideenparkplatz** nimmt solche Gedanken auf, ohne etwas zu verlangen.

- **In Sekunden erfasst:** `I` öffnet von jeder Ansicht aus ein kleines Feld, `Enter` parkt die Idee, und du bist zurück, wo du warst. In der Ansicht **Ideen** (`5`) steht das Feld immer oben. Nur der Titel ist Pflicht, Notiz und Kategorie (`#kategorie` wie in der Schnellzeile) sind optional. Datum, Dauer, Priorität oder Uhrzeit fragt die Inbox nie ab.
- **Getrennt von der Planung:** Ideen erscheinen nicht im Fokus, blockieren keine Kalenderzeit und zählen weder zur Wochenlast noch zum Wochen-Wetter, zur Weichenstellung oder zum Lückenlotsen. Am Reiter zeigt eine Zahl, wie viele offen sind.
<br clear="right">

- **Später entscheiden:** Ideen lassen sich durchsuchen, bearbeiten, archivieren und löschen (mit *Rückgängig*). **Zur Aufgabe** öffnet den normalen Aufgabendialog mit Titel, Notiz und Kategorie der Idee. Dort wählst du Tag, Uhrzeit und Priorität. Erst wenn die Aufgabe gespeichert ist, wandert die Idee ins Archiv und merkt sich „→ Aufgabe am …“.

### Sehendes Umplanen: Auswirkung vor dem Verschieben sehen

![Sehendes Umplanen: 7-Tage-Auswirkung mit Kapazitätspegel und Alternativtag](docs/assets/screenshots/sehendes-umplanen.png)

Überbuchungen, doppelte Termine und gekippte Fristen entstehen meist im Moment des Einplanens oder Verschiebens. **Sehendes Umplanen** (`js/plan-impact.js`) prüft jede Zieltag-Wahl deterministisch in unter einer Millisekunde – noch bevor du ablegst oder speicherst:

- **Vier Prüfungen auf einmal:** Überschneidungen mit festen Terminen (inkl. Serienterminen), echte freie Lücken im Tagesrahmen, realistische Auslastung gegen deine Tageskapazität und **Frist-Dominoeffekte** auf *andere* offene Fristaufgaben.
- **Tastatur (`M`) & Verschieben-Knopf:** Ein Druck auf `M` (oder Klick auf das Verschieben-Symbol in Tag oder Woche) öffnet einen kompakten Dialog mit allen sieben Tagen der Woche (samt Wochenwechsel und eigenem Datum), Status (`passt`, `knapp`, `voll`, `Konflikt`, `nach Frist`), 3-px-Pegel und einem 1-Klick-Vorschlag für den frühesten konfliktfreien Alternativtag. Auch einzelne Serientermine lassen sich so verschieben – immer mit *Rückgängig*.
- **Sehendes Ziehen in Woche & Tag:** Die Tagesspalten im Wochenboard tragen eine dezente 3-px-Auslastungslinie und zeigen beim Ziehen sofort Live-Status und Frist-Schraffur. In der Tagesansicht lassen sich offene Aufgaben direkt auf den 7-Tage-Streifen oben ziehen.
- **Im Aufgabendialog & Wochen-Wetter:** Beim Ändern von Tag, Uhrzeit, Dauer oder Frist zeigt eine ruhige Zeile im Dialog sofort die Auswirkung samt Alternativtag-Knopf. Ein Klick auf einen Tag im Wochen-Wetter springt direkt zur jeweiligen Spalte im Board.

### Fristen mit Kipppunkt: Wann musst du spätestens anfangen?

Eine Frist sagt, wann etwas fertig sein muss, aber nicht, wann du anfangen musst. Genau dort kippt es: Die Steuererklärung ist erst Freitag fällig, aber wenn Donnerstag voller Termine ist, war Mittwoch der letzte Tag, an dem ein Start noch gereicht hätte.

- **Frist eintragen:** im Aufgabendialog unter *Spätestens fertig* oder in der Schnellzeile mit `bis fr`, `bis morgen`, `bis 30.11.` (`Steuer bis fr 3h`). Die Frist ist optional und vom Planungstag getrennt: Der Tag sagt, wann du es vorhast, die Frist, wann es spätestens fertig sein muss. Serien haben keine Frist.
- **Kipppunkt:** `woche.` plant rückwärts von der Frist und so spät wie möglich, mit der Zeit, die ein Tag wirklich hat:
  - freie Lücken zwischen festen Terminen im Tagesrahmen des Lückenlotsen,
  - gedeckelt durch deine gelernte Tageskapazität, denn ein leerer Samstag hat 15 Stunden „frei“, aber nicht 15 Stunden Arbeitskraft,
  - abzüglich der flexiblen Arbeit, die dort schon geplant ist.

  Die Dauer ist realistisch (Schätzung × persönlicher Zeitfaktor − bereits erfasste Zeit). Mehrere Fristen teilen sich dieselbe Zeit.
- **Fristen im Blick:** Die Tagesansicht von heute zeigt nur die Aufgaben, bei denen es jetzt darauf ankommt: Kipppunkt heute oder morgen, Zeit reicht schon nicht mehr, Frist vorbei. Dazu *Heute anfangen* (legt die Aufgabe auf heute, mit Rückgängig) oder *Fokus wählen*. In der Tagesliste steht eine leise Zeile, im Dialog die Erklärung mit Bedarf und freier Zeit.
- **Zusammenspiel:** Die Weichenstellung schlägt nie einen Tag nach der Frist vor. Der Fokus startet weiter nur heutige Aufgaben, *Heute anfangen* macht die Aufgabe dafür bewusst zu einer von heute.
- **Ehrlich und ruhig:** Es gibt nur einen Tag, keine Prozentzahl. Nichts wird automatisch verschoben. Fristen weiter als 21 Tage entfernt rechnet `woche.` noch nicht. Ohne gelernte Kapazität zählen nur die Lücken, und das Panel sagt dazu, dass die Rechnung dann eher optimistisch ist.

### Lückenlotse: Was passt in die nächste freie Lücke?

![Lückenlotse: nächste freie Lücke, passende Aufgaben und Tagesbilanz](docs/assets/screenshots/lueckenlotse.png)

Kapazität in Stunden sagt wenig, wenn der Tag aus Gebeten, Abholzeiten und Terminen besteht: „3 Stunden frei“ sind oft fünf Stücke à 35 Minuten. Der Lückenlotse in der Tagesansicht rechnet die **echten freien Lücken** zwischen den festen Terminen aus und sagt, welche flexiblen Aufgaben **realistisch** in die nächste passen.

- **Lücken:** feste Termine (einmalig und wiederkehrend, übersprungene zählen nicht) werden innerhalb eines **Tagesrahmens** (Standard 07:00–22:00, im Panel änderbar) ab jetzt ausgespart. Lücken unter 15 Minuten gelten als Übergang, nicht als freie Zeit.
- **Vorschläge:** bis zu drei offene flexible Aufgaben, deren realistische Restdauer (Schätzung × persönlicher Zeitfaktor − bereits erfasste Zeit) in die nächste Lücke passt. Reihenfolge: wichtig vor unwichtig, dann Aufgaben, die schon oft gewandert sind, dann die, die die Lücke am besten füllt. Ohne gelernten Zeitfaktor zählt die Schätzung.
- **Ehrliche Bilanz:** „Flexibel offen ≈ 4 Std 10, frei ≈ 3 Std 20 – passt heute nicht ganz“ und welche Aufgabe in keine Lücke passt (teilen oder verlegen).
- **Nur Vorschläge:** Ein Klick wählt die Fokusaufgabe, der Timer startet erst auf Wunsch. Nichts wird automatisch verschoben, Gebete und andere feste Termine werden nie bewertet.
- Ein laufender Timer zählt bis zu seinem realistischen Ende als belegt. Für kommende Tage zeigt der Lotse die freie Zeit gesamt, vergangene Tage blenden ihn aus. Das Panel aktualisiert sich jede Minute.

### Wochen-Wetter: Prognose aus deinem eigenen Tempo

![Wochen-Wetter](docs/assets/screenshots/forecast.png)

- **Lernen:** `woche.` vergleicht bei erledigten Aufgaben mit Fokus-Timer die Schätzung mit der tatsächlichen Dauer. Daraus entsteht ein **persönlicher Zeitfaktor**, insgesamt und je Kategorie (z. B. „Arbeit ×1,3“).
- **Kapazität:** Aus den letzten acht Wochen ergibt sich, was ein guter Tag bei dir schafft (75. Perzentil).
- **Prognose:** Eine deterministische Simulation (400 Läufe) der offenen Aufgaben ergibt die Chance, dass der Wochenplan aufgeht („Heiter – über 95 %“ bis „Stürmisch“), dazu einen Zustand je Tag: passt, knapp, voll.
- **Verfügbarkeit:** Die Prognose startet nach 5 erledigten Aufgaben mit Timer. Im Aufgabendialog zeigt ein Hinweis die realistische Dauer („realistisch ≈ 59 Min“).
- **Auf heute holen** übernimmt liegengebliebene Aufgaben der laufenden Woche gesammelt.

### Schnellzeile: eine Aufgabe in einem Satz

![Schnellzeile](docs/assets/screenshots/quick-entry.png)

Über der Tagesliste und dem Board. `S` setzt den Cursor hinein. Erkannt werden:

| Baustein | Beispiele |
|---|---|
| Tag | `heute`, `morgen`, `übermorgen`, `freitag`, `fr.`, `24.11.` |
| Dauer mit Einheit | `45min`, `1,5h`, `1h30` |
| Feste Uhrzeit | `um 16:30`, `16:30 Uhr`, `16 Uhr`, `@16:30` (ohne Marker bleibt `1:30` im Titel) |
| Kategorie | `#finanzen`, auch abgekürzt (`#fin`) |
| Hohe Priorität | `!` |
| Frist | `bis fr`, `bis morgen`, `bis 30.11.` |

Ohne `#` schlägt `woche.` die Kategorie aus einem kleinen Wörterbuch und deinen eigenen früheren Titeln vor. Die erkannten Teile erscheinen sofort als Chips. `Enter` plant, `Strg+Enter` öffnet alle Felder, `Esc` leert.

### Fokus-Timer

<img src="docs/assets/screenshots/fokus-suche.png" alt="Fokus-Panel der Tagesansicht mit Suche nach heutigen Aufgaben" width="380" align="right">

- Startet für die ausgewählte Aufgabe (Fokus-Panel oder Play-Knopf an der Karte).
- **Auswahlfeld in Tag und Woche:** Beide Fokus-Panels haben dasselbe Auswahlfeld. In der Wochenansicht listet es die Aufgaben von heute, in der Tagesansicht **genau die Aufgaben des angezeigten Tages**, mit dem konkreten Termin jeder Serie an diesem Tag. Erledigte fehlen. Zeigt die Tagesansicht einen anderen Tag als heute, stehen dessen Aufgaben gesperrt da („nur heute startbar“), und ein Hinweis erklärt warum.
- **Nur für heute:** Auswählen und starten lassen sich ausschließlich offene Aufgaben, die für den heutigen Kalendertag geplant sind, auch heutige Serientermine und Termine, die auf heute verschoben wurden. Zukünftige und liegen gebliebene Aufgaben sind über keinen Weg startbar (Auswahl, Suche, Lückenlotse, Play-Knopf). Ein Hinweis bietet bei Einzelaufgaben **Auf heute legen** an, Liegengebliebenes geht dabei wie in der Weichenstellung. Ein Timer, der vor Mitternacht gestartet wurde, läuft weiter, bis du ihn stoppst. Die Regel steht in `js/focus-policy.js`.
- Läuft nach einem Neuladen oder Browser-Neustart weiter, weil nur der Startzeitpunkt gespeichert wird.
- Zeigt Fortschritt gegen die Schätzung und meldet Überzeit.
- Eine Session über Mitternacht wird beim Stoppen an der lokalen Mitternacht geteilt und jedem Tag korrekt zugeordnet.

<br clear="right">

### Zeiterfassung ohne Timer

Im Aufgabendialog lässt sich Zeit nachtragen (`45`, `1:30`, `1,5 h`), mit Arbeitsdatum und Notiz. Buchungen lassen sich korrigieren oder mit Rückgängig löschen.

Timer- und manuelle Buchungen zählen gleichberechtigt, und zwar an dem Tag, an dem gearbeitet wurde. Erledigtes ohne erfasste Zeit bietet „Zeit eintragen“ an.

### Automatischer Tageswechsel

Bleibt `woche.` über Mitternacht geöffnet, springt die App selbst auf den neuen Tag, ohne Neuladen:

- Tagesansicht, Heute-Markierungen, Kennzahlen und das Wetter werden neu berechnet.
- In der Nacht Sonntag → Montag wechselt die Wochenansicht in die neue KW.
- Ein bewusst gewählter anderer Tag bleibt stehen, nur die Heute-Markierung wandert.
- Offene Dialoge, angefangene Eingaben und ein laufender Timer bleiben unberührt.
- Was abends offen geblieben ist, erscheint morgens in der Weichenstellung.

### Weitere Funktionen

- **Aufgaben:** Titel, Notiz, Tag, Kategorie, Dauer, Priorität. Duplizieren und Löschen sind möglich.
- **Kategorien:** 15 feste, jede mit Farbe und Symbol. Der Schlüssel wird gespeichert und ändert sich nie, Bezeichnung und Farben sind nur Anzeige. Eine neue Kategorie ist eine Zeile in `js/state-model.js` plus ein Symbol `i-cat-<schlüssel>` in `index.html`.

  | Schlüssel | Bezeichnung | Farbe | Schrift | | Schlüssel | Bezeichnung | Farbe | Schrift |
  |---|---|---|---|---|---|---|---|---|
  | `arbeit` | Arbeit | `#e86c4b` | `#a94930` | | `gesundheit` | Gesundheit | `#4d9f76` | `#357554` |
  | `familie` | Familie & Kinder | `#d75f88` | `#a63c63` | | `glaube` | Glaube & Gebet | `#5866b8` | `#3c478f` |
  | `privat` | Privat | `#6d8fe4` | `#4968b3` | | `reisen` | Reisen & Ausflüge | `#1f9eb3` | `#14707f` |
  | `soziales` | Soziales | `#4f9fc7` | `#2d7492` | | `erholung` | Erholung | `#d1935d` | `#a36532` |
  | `haushalt` | Haushalt | `#4c9b87` | `#256b5b` | | `lernen` | Lernen | `#9575d3` | `#6d4dab` |
  | `finanzen` | Finanzen | `#7d8f5a` | `#5d6c3c` | | `kreativ` | Kreativ | `#b263ad` | `#803f7c` |
  | `verwaltung` | Behörden & Papiere | `#6f8296` | `#4a5a6b` | | `sonstiges` | Sonstiges | `#969187` | `#6b675e` |
  | `orga` | Orga | `#bd9551` | `#896428` | | | | | |

- **Fokus-Suche:** Im Fokus-Panel von Tages- und Wochenansicht filtert ein Suchfeld (`/`) die offenen Aufgaben des angezeigten Tages bzw. der angezeigten Woche sofort nach Titel, Kategorie, Notiz, Wochentag und Priorität (mehrere Wörter = alle müssen passen, Umlaute egal). Treffer von heute stehen oben, `Enter` oder Klick wählt sie als Fokusaufgabe. Treffer anderer Tage sind als „nicht heute“ markiert und öffnen die Details, `Esc` oder × setzt zurück. Der Suchbegriff bleibt beim Wechsel zwischen Tag und Woche stehen. Findet die Tagessuche nichts, sucht **In der ganzen Woche suchen** mit demselben Begriff weiter. Die Suche verändert keine Aufgabe.
- **Kategoriensuche mit `#`:** `#` steht für eine Kategorie, gefunden über ihre **Bezeichnung** oder ihren Schlüssel. Groß- und Kleinschreibung sind egal, Wortanfänge und Teilwörter zählen, Umlaute in beiden Schreibweisen. `#Gebe` findet *Glaube & Gebet*, `#behörde`, `#behoerde` und `#behorde` *Behörden & Papiere*, `#kinder` *Familie & Kinder*. Gefiltert wird nach der Kategorie, nicht nach dem Text. Die passenden Kategorien erscheinen als Chips, ein Klick macht den Filter eindeutig. Kombinierbar mit Wörtern (`#gebe bibel`). Gilt genauso in der Ideen-Suche und in der Schnellzeile.
- **Zeitliche Bindung:** Jede Aufgabe ist entweder **flexibel** (irgendwann am Tag) oder hat eine **feste Uhrzeit** (Beginn + Dauer, z. B. Karate 16:30–17:30, Gebete, Arzttermine). Die Priorität ist davon unabhängig: Sie sagt, wie wichtig etwas ist, nie, wann es stattfindet. Feste Termine stehen in jeder Liste zuerst und nach Uhrzeit sortiert, mit dunkler Uhrzeit-Marke; flexible folgen nach Priorität. Uhrzeiten werden als lokale Uhrzeit („16:30“) gespeichert und bleiben über die Zeitumstellung gleich.
- **Kalender** (`3`): Tag, Woche und Monat. Feste Termine stehen an ihrer Uhrzeit (Überschneidungen nebeneinander und rot markiert), flexible Aufgaben in der Zeile „Flexibel“. Klick auf eine freie Stelle plant einen festen Termin, Karten lassen sich auf eine Uhrzeit oder in die Flexibel-Zeile ziehen. Überfällige Einzelaufgaben sind rot markiert, im Monat werden tägliche Serien zu einer Zeile zusammengefasst. Gebetszeiten werden als feste (wiederkehrende) Termine mit manuell gesetzter Uhrzeit gepflegt; eine automatische Berechnung nach Standort ist bewusst nicht eingebaut (siehe Einschränkungen).
- **Wiederkehrende Aufgaben:** täglich, an bestimmten Wochentagen (z. B. Karate Mo + Fr), alle 2 Wochen, monatlich oder individuell (alle N Tage/Wochen/Monate), mit Startdatum, optionalem Enddatum und optionalem Zeitfenster. Jeder Termin wird einzeln abgehakt und zeitlich erfasst. Ein einzelner Termin lässt sich unabhängig ändern, verschieben (auch per Drag & Drop) oder überspringen; „Serie ab hier beenden“ lässt erledigte Termine stehen. Änderungen an der ganzen Serie schreiben erledigte Termine nicht um.
- **Verschieben per Drag & Drop** zwischen den Tagen im Wochenboard.
- **Export und Import als JSON** über das Menü `…`. Vor dem Import zeigt eine Vorschau Umfang und Zeitraum. Dort wählst du **Zusammenführen** (deine Daten bleiben, Neueres aus der Datei kommt dazu) oder **Alle Daten ersetzen**. Einmal pro Woche erinnert `woche.` an ein Backup.
- **Darstellung:** helle „Wochenblatt“-Gestaltung und dunkle „Nachtausgabe“. Folgt dem System oder wird über `…` → **Darstellung** fest eingestellt.
- **Beispielwoche** beim ersten Start. Entfernen über `…` → **Alle Daten löschen**.

### Mehrere Tabs und Browser: ein Datenstand, nichts geht verloren

- **Ein gemeinsamer Speicher für alle Browser:** Läuft `woche.` über den mitgelieferten Server, liegen die Daten zusätzlich in `%LOCALAPPDATA%\woche\state.json`. Chrome, Edge, Firefox und verschiedene Profile auf diesem Computer arbeiten damit auf demselben Stand. Jeder Tab holt die Datei beim Start, alle 4 Sekunden bei sichtbarem Fenster und beim Zurückkehren, und schreibt eigene Änderungen nach einem Augenblick zurück. Ist die Datei nicht erreichbar, arbeitet der Browser mit seinem eigenen Speicher weiter und reicht Änderungen nach. Den Status zeigt `…` → **Deine Daten**.
- **Zusammenführen statt Überschreiben:** Ändern zwei Tabs oder Browser verschiedene Felder derselben Aufgabe, bleiben beide Änderungen erhalten. Ändern beide dasselbe Feld, gilt die neuere Änderung, und die Seite, deren Änderung verworfen wurde, bekommt einen Hinweis.
- **Offene Aufgabendialoge sind geschützt:** Ändert ein anderer Tab die Aufgabe, während der Dialog offen ist, erscheint ein Hinweis. Beim Speichern bleiben die Änderungen von dort erhalten. Hast du dasselbe Feld geändert, wählst du je Feld *Deine Eingabe* oder *Anderer Tab*, oder du lädst die aktuelle Version.
- **Gelöschtes bleibt gelöscht:** Wurde die Aufgabe woanders gelöscht, legt der Dialog sie nicht wieder an. Du kannst verwerfen oder ausdrücklich **Wiederherstellen und speichern**, mit ihren Zeitbuchungen.
- **Laufender Timer und gewählter Fokus** gelten je Browser. Tabs desselben Browsers teilen sie, ein anderer Browser nicht.
- **Sicherungen:** Der Server sichert die gemeinsame Datei höchstens alle zehn Minuten vor dem Überschreiben (die letzten 30). Wiederherstellen über `…` → **Sicherungen der gemeinsamen Datei**.

Wie das technisch funktioniert, steht unter [Technische Architektur](#synchronisierung-revisionen-merge-und-gemeinsame-datei) und in [docs/synchronization-analysis.md](docs/synchronization-analysis.md).

### Tastatur

| Taste | Aktion |
|---|---|
| `S` | Schnellzeile |
| `N` | Neue Aufgabe |
| `←` / `→` | Tag (Tagesansicht) bzw. Woche wechseln |
| `T` | Heute |
| `1` / `2` / `3` / `4` / `5` | Tag / Woche / Kalender / Rückblick / Ideen |
| `I` | Idee parken (von überall) |
| `M` | Aufgabe sehend verschieben (Tag und Woche) |
| `/` | Fokus-Suche (Tag und Woche), mit `#` nach Kategorie |
| `Esc` | Dialog oder Menü schließen |
| `Alt` + `Q` | Fenster schließen: Aufgabendialog, Ideen-Dialog, Import-Vorschau, Sicherungen oder das Datenmenü |

`Esc` und `Alt+Q` verwerfen ungespeicherte Eingaben nie still. Der erste Druck fragt nach (*Weiter bearbeiten* / *Verwerfen und schließen*), ein zweiter Druck verwirft. Gespeichert, gelöscht oder geändert wird beim Schließen nie etwas. **Warum nicht `Strg+Q`?** Firefox unter Linux beendet damit den ganzen Browser, und eine Webseite kann das nicht verhindern. macOS beendet Programme mit `Cmd+Q`, Firefox unter Windows mit `Strg+Umschalt+Q`, einen Finger daneben. `Alt+Q` ist unter Windows frei. `AltGr+Q` (`@`) löst bewusst nichts aus.

---

## Installation und Start

### Voraussetzungen

| Für | Benötigt |
|---|---|
| Nutzung | Windows mit Windows PowerShell 5.1 (vorinstalliert) und ein aktueller Chrome, Edge oder Firefox |
| Entwicklung | zusätzlich Node.js (ESLint, Secret Scan) und Python 3.12+ (Tests mit Playwright) |

Es gibt **keine Abhängigkeiten zur Laufzeit**, **keine Umgebungsvariablen**, **keine Datenbank** und **keinen Build-Schritt**. Die App besteht aus statischen Dateien, die ein kleiner lokaler PowerShell-Server ausliefert.

### Starten

```text
start.bat doppelklicken
```

Der Server startet auf `http://127.0.0.1:4173/` und öffnet die App im Browser. Läuft er bereits, wird nur die App geöffnet. Ist Port 4173 belegt, weicht der Server auf den nächsten freien Port aus (siehe [Einschränkungen](#bekannte-einschränkungen)).

Manuell, z. B. mit anderem Port oder ohne Browserfenster:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\serve.ps1 -Port 4173 -NoBrowser
```

`index.html` lässt sich auch direkt öffnen. Für dauerhaft zuverlässiges Speichern ist der Start über den Server auf Port 4173 empfohlen, weil `localStorage` an die Adresse gebunden ist.

### Autostart (optional)

| Aktion | Befehl |
|---|---|
| Einrichten | `autostart-installieren.bat` doppelklicken |
| Entfernen | `autostart-entfernen.bat` doppelklicken |
| Status prüfen | `powershell -ExecutionPolicy Bypass -File .\autostart.ps1 -Action status` |

Nach der Einrichtung startet der Server bei jeder Windows-Anmeldung unsichtbar (`start-hidden.vbs`) und öffnet die App. Wird der Ordner verschoben, vorher den Autostart entfernen und danach neu einrichten.

### Beenden

- In der App: `…` → **App beenden**. Der Server stoppt, die Daten bleiben erhalten.
- Ohne geöffnete App: `beenden.bat` doppelklicken.
- Im Konsolenfenster: `Ctrl+C`. Das beendet den Server, nicht den bereits geladenen Browser-Tab.

---

## Benutzerhandbuch

**1. Die Woche planen**
1. Mit `2` in die Wochenansicht wechseln.
2. In die Schnellzeile tippen, z. B. `Präsentation donnerstag 2,5h #arbeit`, dann `Enter`. Für Notiz, Wiederholung oder eine genaue Dauer `N` oder **Neue Aufgabe** nutzen.
3. Karten bei Bedarf per Drag & Drop auf einen anderen Tag ziehen.
4. Sobald `woche.` genug gelernt hat, zeigt das **Wochen-Wetter**, ob der Plan realistisch ist und welcher Tag überbucht ist.

5. Muss etwas bis zu einem bestimmten Tag fertig sein, eine Frist setzen: im Dialog unter **Spätestens fertig** oder in der Schnellzeile mit `bis fr`.

**2. Den Tag beginnen**
1. `woche.` öffnet in der Tagesansicht von heute.
2. Liegt etwas von gestern, steht es unter **Liegen geblieben**. Ein Klick auf die Zeile öffnet alle Details. Pro Aufgabe *Heute*, den *Vorschlag*, *Erledigt* oder *Loslassen* wählen, oder **Alle nach Vorschlag verteilen**.
3. Taucht der Hinweis „gewandert“ auf, lohnt sich **Kleiner machen**: Schätzung verkleinern oder einen ersten Schritt daraus machen.
4. Erscheint **Fristen im Blick**, entscheidet sich heute oder morgen, ob eine Frist hält. *Heute anfangen* holt die Aufgabe auf heute.

**3. Arbeiten**
1. Im Fokus-Panel eine Aufgabe von heute wählen, per Liste, Suche (`/`) oder Vorschlag des Lückenlotsen. Dann **Fokus starten**, oder den Play-Knopf an der Aufgabe nutzen.
2. Mit dem Haken erledigen. Ein Toast bietet für ein paar Sekunden *Rückgängig* an.
3. Ohne Timer gearbeitet? Aufgabe öffnen → **Zeiterfassung** → Dauer und Datum eintragen.
4. Kommt ein Gedanke dazwischen: `I`, tippen, `Enter`. Weiterarbeiten.

**4. Ideen sichten**
1. Mit `5` die Ideen-Inbox öffnen. Ideen durchsuchen, bearbeiten (Klick auf die Zeile) oder archivieren.
2. Ist eine Idee reif: **Zur Aufgabe** öffnet den Aufgabendialog mit Titel, Notiz und Kategorie. Tag, Uhrzeit, Priorität und eine Frist dort wählen und speichern. Die Idee wandert ins Archiv.

**5. Zurückblicken**
1. Mit `4` den Rückblick öffnen: Quote, Fokuszeit pro Tag, Kategorien, alle Sessions.
2. Mit `←` / `→` frühere Wochen ansehen.

**6. Daten sichern und in mehreren Browsern arbeiten**
- `…` → **Daten exportieren** speichert eine JSON-Datei.
- `…` → **Daten importieren** zeigt eine Vorschau. **Zusammenführen** behält deine Daten und übernimmt Neueres aus der Datei, **Alle Daten ersetzen** stellt genau den Stand der Datei her.
- Läuft `woche.` über `start.bat`, öffnest du die App einfach in einem zweiten Browser unter `http://127.0.0.1:4173/`. Er übernimmt den gemeinsamen Stand. Unter `…` → **Deine Daten** steht, ob der gemeinsame Speicher aktiv ist.
- Etwas versehentlich überschrieben? `…` → **Sicherungen der gemeinsamen Datei** → einen Stand wählen → zusammenführen oder ersetzen.
- Meldet ein Aufgabendialog „Gleichzeitig in einem anderen Tab geändert“, je Feld wählen und **Auswahl speichern**, oder **Aktuelle Version laden**.

---

## Technische Architektur

### Technologien

| Bereich | Technik |
|---|---|
| Oberfläche | HTML, CSS (Custom Properties, `color-mix`, Hell/Dunkel), inline SVG-Icons |
| Logik | Vanilla JavaScript als ES-Module, kein Framework, kein Bundler |
| Persistenz | `localStorage` (`woche.tracker.v1` gemeinsames Dokument, `woche.device.v1` Timer und Fokus), gemeinsame Datei `%LOCALAPPDATA%\woche\state.json` über `serve.ps1`, JSON-Export/-Import |
| Synchronisierung | Revisionen und Zeitstempel je Feld, Grabsteine, feldbasierter Merge (`js/sync-merge.js`), ETag/If-Match gegen die Datei (`js/shared-store.js`) |
| Server | `serve.ps1`: lokaler Server auf `127.0.0.1` mit Datei-Whitelist, Sicherheits-Headern und der Zustands-API |
| Qualität | ESLint, Secretlint, PSScriptAnalyzer, pytest + Playwright (Edge/Chrome), axe |

### Aufbau

```mermaid
flowchart LR
  subgraph Browser
    UI["index.html + styles.css"]
    APP["js/app.js<br/>Controller: Rendering, Dialoge,<br/>Timer, Persistenz"]
    subgraph Reine Module ohne DOM
      SM["js/state-model.js<br/>Schema, Normalisierung, Seed"]
      TE["js/time-entries.js<br/>Buchungen, Tagesaufteilung"]
      IN["js/insights.js<br/>Zeitfaktor, Kapazität, Prognose"]
      LT["js/leftover-triage.js<br/>Weichenstellung"]
      QE["js/quick-entry.js<br/>Satz-Parser, Kategorievorschlag"]
      DC["js/day-clock.js<br/>Tageswechsel"]
      RC["js/recurrence.js / calendar.js<br/>Serien, feste Termine"]
      FT["js/free-time.js<br/>Lückenlotse"]
      DL["js/deadline.js<br/>Kipppunkt"]
      PI["js/plan-impact.js<br/>Sehendes Umplanen"]
      FP["js/focus-policy.js<br/>Fokus nur heute"]
      ID["js/ideas.js<br/>Ideen-Inbox"]
      CS["js/category-search.js<br/>#Kategorie finden"]
      SY["js/sync-merge.js<br/>Revisionen, Grabsteine, Merge"]
      DU["js/date-utils.js / utils.js"]
    end
    ST["js/shared-store.js<br/>GET/PUT /api/state"]
    LS[("localStorage<br/>Offline-Zwischenspeicher")]
  end
  SRV["serve.ps1<br/>127.0.0.1:4173"]
  FILE[("%LOCALAPPDATA%\woche\state.json<br/>+ backups/")]

  SRV -- statische Dateien aus js/ --> UI
  UI --> APP
  APP --> SM & TE & IN & LT & QE & DC & RC & FT & DL & PI & FP & ID & CS & SY
  LT --> IN
  DL --> FT & IN
  PI --> FT & IN & DL & RC & LT
  ID --> QE & CS
  QE --> CS
  APP <-- "storage-Ereignis, Merge" --> LS
  APP --> ST
  ST <-- "ETag / If-Match, 412 → Merge" --> SRV
  SRV <--> FILE
  APP -- "POST /__shutdown" --> SRV
```

**Prinzipien**

- **Ein Zustand, alles abgeleitet:** `state` (Aufgaben, Buchungen, Ideen, Timer) wird nach jeder Änderung gespeichert, danach rendert `renderAll()` die Ansichten neu. Kennzahlen, Zeitfaktor, Prognose, Lücken, Kipppunkte und Vorschläge werden nie gespeichert, sondern bei jedem Rendern aus dem Zustand berechnet. Das Rendern selbst schreibt nichts. Bis November 2026 speicherte `renderFocus()` dabei, siehe [Synchronisierungsanalyse](docs/synchronization-analysis.md).
- **Buchungen sind die Wahrheit:** `sessions` tragen den tatsächlichen Arbeitstag. `task.spent` wird daraus abgeleitet (`syncTrackedTime`).
- **Reine Module** enthalten die Fachlogik ohne DOM-Zugriff und sind dadurch direkt im Browser testbar. `js/app.js` legt sie für die Tests auf `window` ab.
- **Zeit ist lokal:** Tage sind ISO-Daten (`YYYY-MM-DD`) im lokalen Kalender. Datumsberechnungen laufen über die Mittagszeit, damit Sommer- und Winterzeit keine Tage verschieben.
- **Nichts wird blind überschrieben:** Jede Änderung wird beim Speichern gestempelt, und jeder Schreibvorgang führt vorher zusammen (siehe unten).
- **Tageswechsel ohne Polling:** `js/day-clock.js` stellt einen Timer auf die nächste lokale Mitternacht, höchstens eine Stunde im Voraus. Zusätzlich prüft es bei `visibilitychange`, `focus` und `pageshow`. Der Sekundentakt läuft nur, solange ein Fokus-Timer aktiv ist.

### Datenmodell

```jsonc
{
  "version": 1,
  "tasks": [{
    "id": "task-…", "title": "…", "notes": "", "day": "2026-11-18",
    "category": "arbeit", "priority": "normal", "estimate": 45,  // Minuten
    "spent": 0,               // abgeleitet aus sessions
    "done": false, "completedAt": null, "createdAt": 1763452800000,
    "deferrals": 0,           // wie oft von einem vergangenen Tag weitergeschoben
    "deadline": null,         // optional: spätestens fertig am (ISO), nur Einzelaufgaben
    "repeat": null            // oder { frequency: "daily", windowStart, windowEnd, occurrences }
  }],
  "sessions": [{
    "id": "session-…", "taskId": "task-…", "date": "2026-11-18",
    "seconds": 1800, "endedAt": "…Z", "source": "timer", "note": "", "createdAt": 0
  }],
  "ideas": [{
    "id": "idea-…", "title": "…", "notes": "", "category": null,  // Kategorie optional
    "archived": false, "convertedTo": null,  // oder { taskId, day } nach „Zur Aufgabe“
    "createdAt": 1763452800000, "updatedAt": 1763452800000
  }],
  "tombstones": { "tasks": { "task-…": 1763452800000 }, "sessions": {}, "ideas": {} }
}
// Jede Aufgabe, Buchung und Idee trägt zusätzlich:
"meta": { "rev": 3, "updatedAt": 1763452800000,
          "fields": { "title": 1763452800000, "day": 1763400000000 },  // wann jedes Feld zuletzt geändert wurde
          "occ": { "2026-11-18": 1763452800000 },                      // nur Serien: je Termin
          "restoredAt": 1763452900000 }                                // nur nach ausdrücklichem Wiederherstellen

// Gerätelokal, eigener Schlüssel woche.device.v1 (nie in der gemeinsamen Datei):
{ "activeTimer": { "taskId": "task-…", "startedAt": 1763452800000 }, "focusTaskId": "task-…" }
```

`normalizeState()` prüft beim Laden und Import jedes Feld und ergänzt fehlende Felder mit sicheren Standardwerten. **Unbekannte Felder bleiben erhalten**, an Aufgaben, Buchungen, Ideen und auf oberster Ebene, damit eine ältere Version Felder einer neueren nicht löscht. Ältere Exporte bleiben lesbar. Daten ohne `meta` gelten als „älter als jede echte Änderung“. Der Export enthält zusätzlich Timer und Fokus. Wiederholungen sind eine Regel an einer Aufgabe (`repeat`: `frequency`, `interval`, `weekdays`, `monthDay`, `until`, optional `windowStart`/`windowEnd`). Die Termine werden pro Tag abgeleitet (`js/recurrence.js`, rechnet in ganzen Kalendertagen und ist damit sommerzeitfest) und haben die stabile ID `serienId~YYYY-MM-DD` (das Datum, das die Regel erzeugt hat). Gespeichert wird ein Termin nur, wenn etwas mit ihm passiert ist: erledigt, gebuchte Zeit, übersprungen (`skipped`), verschoben (`day`) oder einzeln geändert (`title`, `estimate` …). Erledigte Termine merken sich ihre Werte (`snapshot`). Alte tägliche Serien mit Zeitfenster bleiben unverändert gültig. Exporte mit den neuen Regeln lassen sich in ältere Versionen nicht verlustfrei importieren.

### Synchronisierung: Revisionen, Merge und gemeinsame Datei

Umgesetzt sind die Stufen 0 bis 2 aus [docs/synchronization-analysis.md](docs/synchronization-analysis.md).

1. **Stempeln:** `saveState()` vergleicht den Zustand mit dem zuletzt synchronisierten Stand (*Baseline*). Geänderte Felder und Serientermine bekommen den aktuellen Zeitstempel, neue Datensätze werden ganz gestempelt, verschwundene hinterlassen einen Grabstein. Keine Stelle im Code muss selbst stempeln.
2. **Zusammenführen (`mergeStates`):** Datensätze werden über die ID vereinigt, Felder einzeln verglichen, und der neuere Stempel gewinnt. Mit gemeinsamem Vorfahren (der Baseline) wird erkannt, wenn beide Seiten dasselbe Feld geändert haben. Das wird gemeldet. Ein Grabstein schlägt jede Kopie, außer sie wurde danach ausdrücklich wiederhergestellt (`restoredAt`). Buchungen einer gelöschten Aufgabe gehen mit. `spent` wird danach neu aus den Buchungen berechnet.
3. **Tabs:** `saveState()` liest vor dem Schreiben neu und führt zusammen. Das `storage`-Ereignis führt zusammen statt zu ersetzen und schreibt nur dann einmal zurück, wenn dieser Tab etwas hat, das dem anderen fehlt. Der Merge ist symmetrisch, deshalb kommen beide Tabs nach einer Runde zur Ruhe.
4. **Gemeinsame Datei:** `GET /api/state` liefert die Datei mit `ETag`. `PUT` schreibt nur mit passendem `If-Match`, sonst gibt es `412` mit dem aktuellen Stand. Der Client führt dann zusammen und versucht es erneut (höchstens 4 Versuche). `localStorage` bleibt der Zwischenspeicher, wenn die Datei nicht erreichbar ist.
5. **Aufgabendialog:** merkt sich beim Öffnen seinen Ausgangsstand und gleicht beim Speichern mit demselben Feldvergleich ab: woanders geänderte Felder übernehmen, gleiche Felder entscheiden lassen, gelöschte Aufgaben nie neu anlegen.

### Server-Endpunkte

| Pfad | Zweck |
|---|---|
| `GET /`, freigegebene Dateien | Auslieferung der App (Whitelist in `serve.ps1`, Module nur unter `js/`) |
| `GET /__health` | Lebenszeichen, damit ein zweiter Start den laufenden Server erkennt |
| `POST /__shutdown` | Beenden aus der App, nur mit passendem Origin und Header |
| `GET /api/state` | gemeinsamer Datenstand mit `ETag`. `If-None-Match` → `304`. Ohne Datei `null` mit ETag `"empty"` |
| `PUT /api/state` | schreibt atomisch (`.tmp` + `File.Replace`). Pflicht: `If-Match` (`428`), `application/json` (`415`), `Content-Length` (`411`) ≤ 10 MB (`413`), gültiges woche.-Dokument (`400`). Veraltet → `412` mit aktuellem Stand |
| `GET /api/backups`, `GET /api/backups/<name>` | Liste und Inhalt der Sicherungen |

Alle `/api`-Aufrufe brauchen den Header `X-Woche-Client: 1` und, falls vorhanden, den eigenen `Origin` und `Sec-Fetch-Site: same-origin`. Schreiben braucht den `Origin` immer. Eine fremde Webseite kann den Header nicht ohne CORS-Preflight senden, und den beantwortet der Server nie. Fremde `Host`-Header lehnt er mit `421` ab. Das schützt vor Webseiten (CSRF, DNS-Rebinding), nicht vor Programmen, die unter deinem Windows-Konto laufen: Sie könnten die Datei ohnehin direkt lesen. `WOCHE_DATA_DIR` verlegt den Datenordner, `WOCHE_SHARED_STATE=off` schaltet die API ab.

### Projektstruktur

```text
index.html              Oberfläche und SVG-Icons
styles.css              Layout, Typografie, Hell/Dunkel, responsive Ansichten
js/                     Anwendungscode (ES-Module, ohne Build)
  app.js                Controller: Rendering, Interaktion, Timer, Persistenz, Import/Export
  state-model.js        Kategorien, Schema, normalizeState, Beispielwoche
  sync-merge.js         Revisionen, Grabsteine, feldbasierter Merge
  shared-store.js       Client für die gemeinsame lokale Datei (/api/state)
  category-search.js    Kategorien über Bezeichnung und Schlüssel finden (#Gebe)
  recurrence.js         Wiederholungsregeln: Validierung, Termine pro Zeitraum, Beschreibung
  calendar.js           Zeitliche Bindung, Kalender-Layout (Spalten bei Überschneidung, Monatsraster)
  free-time.js          Lückenlotse: freie Lücken, Vorschläge, Tagesbilanz
  focus-policy.js       Fokus-Regel: nur Aufgaben von heute sind fokussierbar
  ideas.js              Ideen-Inbox: Erfassen, Suche, Archiv, Umwandlung in Aufgaben
  deadline.js           Fristen mit Kipppunkt: nutzbare Zeit pro Tag, Rückwärtsplanung
  plan-impact.js        Sehendes Umplanen: gemeinsamer Planungskontext, Kollision, Lücken, Frist-Domino, Alternativtag
  date-utils.js         Kalender- und Formatierungsfunktionen
  utils.js              escapeHtml, clamp, uid
  time-entries.js       Zeitbuchungen: Aufteilung über Mitternacht, Validierung, Summen
  insights.js           Wochen-Wetter: Zeitfaktor, Tageskapazität, Monte-Carlo-Prognose
  leftover-triage.js    Weichenstellung: Liegengebliebenes, Tageslast, Vorschläge, Wanderer
  quick-entry.js        Schnellzeile: Satz-Parser und lernender Kategorievorschlag
  day-clock.js          Automatischer Tageswechsel
serve.ps1               lokaler Server: statische Dateien, Health, Shutdown, Zustands-API mit Sicherungen
start.bat               sichtbarer Starter
start-hidden.vbs        unsichtbarer Starter für den Autostart
autostart.ps1           Autostart einrichten / entfernen / prüfen
autostart-*.bat         Doppelklick-Helfer für den Autostart
beenden.bat / .ps1      Server beenden
docs/assets/screenshots Screenshots dieser README
tests/                  pytest + Playwright, ESLint-Konfiguration, Audit, Befundbericht
.github/                Qualitäts-Workflow und Dependabot
```

---

## Entwicklung

### Einrichten

```powershell
npm ci                                            # ESLint und Secretlint
python -m venv .venv
.venv\Scripts\pip install -r tests\requirements.txt
```

Die Tests nutzen das installierte Microsoft Edge. Ein Browser-Download ist nicht nötig. Mit `$env:WOCHE_BROWSER = "chrome"` laufen sie in Chrome.

### Prüfen

```powershell
npm run lint                                      # ESLint über alle Browser-Module
npm run secret-scan                               # Secretlint über alle Textquellen
cd tests
..\.venv\Scripts\python -m pytest                 # gesamte Suite (startet serve.ps1 auf Port 4321)
..\.venv\Scripts\python -m pytest test_triage.py  # einzelne Datei
..\.venv\Scripts\python audit.py                  # axe, Performance mit 1 Jahr Daten -> tests/reports/
..\.venv\Scripts\python readme_screenshots.py     # Screenshots dieser README neu erzeugen
```

Die Suite (rund 510 Tests) steuert die echte App im Browser, auch mit zwei Tabs und mit zwei echten Browsern (Edge und Chrome gegen eine gemeinsame Datei in einem Testordner). Zeitabhängiges wie Mitternacht, Sommer- und Winterzeit, Zeitzonen und schlafende Tabs prüft sie mit Playwrights Fake-Clock.

Tests mit `xfail(strict=True)` beschreiben bekannte, noch offene Befunde aus [tests/BERICHT.md](tests/BERICHT.md). Ist ein Befund behoben, meldet pytest `XPASS`. Dann die Markierung entfernen. Mehr dazu in [tests/README.md](tests/README.md).

Es gibt **kein TypeScript und keinen Produktions-Build**. Ausgeliefert werden die Quelldateien.

### CI

`.github/workflows/quality.yml` führt bei Pull Requests auf Windows ESLint, Secret Scan, PSScriptAnalyzer (`serve.ps1`) und die gesamte pytest/Playwright-Suite aus. Dependabot hält npm-, pip- und Actions-Abhängigkeiten aktuell.

### Erweitern

- **Fachlogik** gehört als reine Funktion in ein Modul ohne DOM, nach dem Vorbild von `js/insights.js` oder `js/leftover-triage.js`. `js/app.js` bindet sie nur an.
- **Ein neues Modul** kommt nach `js/` und braucht nur einen Eintrag: `$allowedModules` in `serve.ps1`, sonst liefert der Server es nicht aus. Lint, ESLint-Konfiguration und CI erfassen `js/` automatisch. `tests/test_server.py` prüft, dass beides übereinstimmt.
- **Ein neues Aufgabenfeld** gehört in `normalizeState()` (`js/state-model.js`), damit es validiert wird. Unbekannte Felder bleiben zwar erhalten, aber ungeprüft. Gemergt wird es automatisch feldweise.
- **Nach Zustandsänderungen** `saveState()` und `renderAll()` aufrufen. Für destruktive Aktionen das vorhandene Muster *Toast mit Rückgängig* nutzen.
- **Für Tests** neue Funktionen in `js/app.js` am Ende über `Object.assign(window, …)` freigeben und im Browser über `page.evaluate` prüfen.

---

## Daten und Backup

Alle Aufgaben, Zeiten, Buchungen und Ideen liegen an zwei Orten auf deinem Rechner:

- in der **gemeinsamen Datei** `%LOCALAPPDATA%\woche\state.json`, sobald `woche.` über den Server läuft, mit Sicherungen unter `%LOCALAPPDATA%\woche\backups\`,
- im `localStorage` jedes Browsers als Zwischenspeicher. Er hängt an der Adresse `http://127.0.0.1:4173`, die gemeinsame Datei nicht.

Ein Neustart von Windows oder Browser löscht nichts. Das Löschen der Website-Daten im Browser kostet nichts mehr, solange die Datei existiert: Der Browser holt beim nächsten Start den gemeinsamen Stand. Regelmäßig `…` → **Daten exportieren** bleibt trotzdem sinnvoll, zum Beispiel für ein Backup außerhalb des Rechners. `woche.` erinnert wöchentlich daran.

Es werden keine Daten an Dritte übertragen. Die App lädt keine externen Ressourcen. Keine Funktion nutzt KI- oder Online-Dienste. Zeitfaktor, Prognose, Lückenlotse und Kipppunkt sind deterministische Rechnungen auf deinen lokalen Daten.

**Mehrere Browser auf diesem Computer** teilen sich die Datei. **Mehrere Geräte** (zweiter PC, Handy) teilen nichts: Der Server ist absichtlich nur lokal erreichbar. Analyse, Umsetzungsstand und mögliche nächste Stufe stehen in [docs/synchronization-analysis.md](docs/synchronization-analysis.md).

---

## Bekannte Einschränkungen

Diese Punkte sind im Code oder in [tests/BERICHT.md](tests/BERICHT.md) belegt:

- **Ein Gerät.** Die gemeinsame Datei verbindet Browser und Profile auf *einem* Windows-Rechner, keine Geräte. Für mehrere Geräte bleibt Export/Import mit *Zusammenführen*.
- **Ausweich-Port (B12):** Ist 4173 belegt, startet der Server auf einem anderen Port und warnt nur in der Konsole. Die Daten kommen dank gemeinsamer Datei trotzdem an, nur Ansicht, Theme und Tagesrahmen des Browsers hängen weiter an der Adresse.
- **Kein Live-Push zwischen Browsern:** Ein anderer Browser sieht Änderungen nach höchstens etwa 4 Sekunden (bei sichtbarem Fenster), ein Hintergrund-Tab beim Zurückkehren. Tabs desselben Browsers sehen sie sofort.
- **Gleichzeitig dasselbe Feld:** Außerhalb des Aufgabendialogs (z. B. per Drag & Drop in zwei Browsern im selben Moment) gilt die neuere Änderung, und es gibt einen Hinweis, aber kein Rückgängig für die verworfene Fassung. Im Dialog entscheidest du selbst.
- **Grabsteine laufen nach 90 Tagen ab.** Ein Browser, der länger als 90 Tage nicht geöffnet wurde und eine damals gelöschte Aufgabe noch kennt, kann sie zurückbringen. Ebenso eine sehr alte `woche.`-Version, die noch keine Grabsteine schreibt.
- **Timer und Fokus gelten je Browser.** Ein in Chrome laufender Timer ist in Firefox nicht zu sehen.
- **Firefox** ist automatisiert nicht getestet. Für Playwright ist hier kein Firefox installiert, die Mehrbrowser-Tests laufen mit Edge und Chrome. Die App nutzt nur Standard-APIs (`fetch`, `storage`-Ereignis, `<dialog>`).
- **`Alt+Q` auf dem Mac** erzeugt mit `Option+Q` normalerweise ein Sonderzeichen. Dort bleibt `Esc` der Weg. Die App ist ohnehin auf Windows ausgelegt.
- **Kipppunkt:** rechnet nur 21 Tage voraus, nur für Einzelaufgaben, und ohne gelernte Kapazität mit den freien Lücken allein (eher optimistisch). Ein älterer Build verwirft Fristen und Ideen beim Laden.
- **Der Server braucht Windows** (PowerShell 5.1). Auf anderen Systemen lässt sich `index.html` direkt öffnen, mit den genannten Speicher-Nachteilen.
- **Verschieben per Drag & Drop** funktioniert mit der Maus; für Tastatur und Touch gibt es jetzt direkt **Sehendes Umplanen** (`M` bzw. den Verschieben-Knopf an jeder offenen Aufgabe), den Aufgabendialog und die Weichenstellung.
- **Gebetszeiten** werden nicht automatisch nach Datum und Standort berechnet. Das bräuchte den Standort (Datenschutz), eine Berechnungsmethode (z. B. MWL, Umm al-Qura) und eine astronomische Bibliothek oder einen Online-Dienst – beides passt nicht zur bisherigen Architektur ohne Abhängigkeiten und ohne Netz. Heute: feste Uhrzeit pro Serie, bei Bedarf einzelne Termine anpassen.
- **Wiederholungen:** „Dieser und alle folgenden Termine“ ändern ist nicht vorgesehen (nur ein Termin oder die ganze Serie; Serie beenden und neu anlegen geht). Offene Termine vergangener Tage erscheinen nicht in der Weichenstellung – der nächste Termin ersetzt sie.
- **Das Wochen-Wetter** braucht 5 erledigte Aufgaben mit Timer, die Kapazität 5 Tage mit erfasster Arbeit. Die Wahrscheinlichkeit bewertet die gesamte Woche, Verschieben innerhalb der Woche ändert nur die Tageszustände.
- **Löschen** im Aufgabendialog fragt per Bestätigungsdialog und bietet kein Rückgängig (B15). *Loslassen* in der Weichenstellung hat eines.
- **Darstellung:** Im Dunkelmodus ist die Beschriftung „Stoppen“ des Fokus-Buttons zu kontrastarm. (Der über den Rand ragende Knopf „Änderungen speichern“ ist behoben, die Aktionsleiste bricht jetzt um.)
- **Weitere offene Befunde** stehen als `xfail`-Tests in [tests/BERICHT.md](tests/BERICHT.md), z. B. B06 (beschädigte Daten im `localStorage` werden ohne Sicherung überschrieben; die gemeinsame Datei wird vor dem Ersetzen dagegen immer gesichert) und B08 (Timer älter als 7 Tage wird verworfen). B16 (gelöschte Aufgabe wird von einem zweiten Tab neu angelegt) ist behoben.

## Mögliche Erweiterungen

Das vollständige Ideen-Backlog steht in [docs/feature-ideas.md](docs/feature-ideas.md). Es enthält alle Ideen aus einer Analyse mit fünf spezialisierten Agents (Produkt, UX, Architektur, Innovation, Review) mit Bewertungsmatrix und Status. Als nächste Schritte empfohlen:

- **Wochenfahrplan:** „Woche durchplanen“ legt die flexiblen Aufgaben in die echten freien Lücken aller kommenden Tage, fristbewusst und nur als Vorschlag. Die Bausteine (nutzbare Zeit pro Tag, Kipppunkt) sind vorhanden.
- **Tagesdrehbuch:** Der Lückenlotse spielt den Tag durch und sagt „Feierabend realistisch 19:40“.
- **Wiedereinstiegs-Zettel:** Beim Stoppen ohne Erledigt optional den nächsten Schritt notieren, damit der Wiedereinstieg schneller geht.
- **Sync Stufe 3 (nur bei Bedarf):** mehrere Windows-Geräte über einen synchronisierten Ordner mit einer Datei je Gerät, die Merge-Logik ist vorhanden. Für das Handy bräuchte es ein eigenes Backend, also eine bewusste Abkehr von „alles lokal“ (siehe Analyse).

Aus früheren Analysen, weiterhin offen: lernende Dauer in der Schnellzeile (Median früherer ähnlicher Titel) und ein Rückblick mit Handlung (Offengebliebenes gezielt in die nächste Woche übernehmen).

## Änderungen

Alle Änderungen seit der ersten Version stehen in [CHANGELOG.md](CHANGELOG.md). Neue Einträge kommen dort zuerst unter **Unreleased**.
