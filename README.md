# `woche.`

**Ein ruhiger, lokaler Wochen-Tracker für alles, was du vorhast, und alles, was du geschafft hast.**

`woche.` plant deine Woche auf einem Blatt, misst nebenbei, wie lange Dinge bei dir wirklich dauern, und sagt dir ehrlich, ob dein Plan aufgeht. Liegengebliebenes rutscht nicht still weiter: Jede offene Aufgabe von gestern bekommt eine bewusste Entscheidung. Kein Konto, keine Cloud, kein Build-Schritt. Alles bleibt in deinem Browser.

![Tagesansicht mit laufendem Fokus-Timer und der Weichenstellung für liegengebliebene Aufgaben](docs/assets/screenshots/day-view.png)

<sub>Tagesansicht: Fokus-Timer, Tagesleiste, Schnellzeile und darunter die **Weichenstellung** für drei liegengebliebene Aufgaben. Alle Screenshots stammen aus der laufenden App mit erfundenen Beispieldaten.</sub>

---

## Inhalt

- [Überblick](#überblick)
- [Ansichten im Bild](#ansichten-im-bild)
- [Funktionen](#funktionen)
- [Installation und Start](#installation-und-start)
- [Benutzerhandbuch](#benutzerhandbuch)
- [Technische Architektur](#technische-architektur)
- [Entwicklung](#entwicklung)
- [Daten und Backup](#daten-und-backup)
- [Bekannte Einschränkungen](#bekannte-einschränkungen)
- [Mögliche Erweiterungen](#mögliche-erweiterungen)

---

## Überblick

**Wofür?** `woche.` ist ein persönliches Werkzeug für eine einzelne Person, die ihre Woche bewusst planen und am Ende sehen möchte, was daraus geworden ist: Arbeit, Familie, Haushalt, Gesundheit, Lernen.

**Welches Problem löst es?** Die meisten To-do-Listen kennen nur „offen“ und „erledigt“. Sie wissen nicht, dass eine „30-Minuten-Aufgabe“ bei dir meist 40 Minuten dauert. Sie merken auch nicht, dass der Donnerstag längst überbucht ist oder dass dieselbe Aufgabe seit zwei Wochen von Tag zu Tag weitergeschoben wird. `woche.` lernt aus deinen eigenen Zeitbuchungen und macht genau diese Lücke zwischen Plan und Wirklichkeit sichtbar, ohne zu belehren.

**Für wen?** Für Menschen, die privat und beruflich in Wochen denken, ihre Daten lokal behalten wollen und eine ruhige Oberfläche einer Funktionsfülle vorziehen. Die Oberfläche ist deutschsprachig.

**Typische Szenarien**

| Moment | Was `woche.` tut |
|---|---|
| Sonntagabend oder Montagmorgen | Woche im Board planen, per Schnellzeile in einem Satz: `Steuer morgen 1,5h #finanzen !` |
| Morgens beim Öffnen | Tagesansicht von heute. Liegengebliebenes von gestern wartet oben auf eine Entscheidung. |
| Während der Arbeit | Fokus-Timer starten. Er läuft auch nach einem Neuladen weiter und bucht über Mitternacht korrekt. |
| Mitten in der Woche | Das Wochen-Wetter zeigt, wie wahrscheinlich der Plan aufgeht und welcher Tag überbucht ist. |
| Freitag / Sonntag | Im Rückblick sehen, was geschafft wurde, wie viel Fokuszeit pro Tag und in welchen Kategorien. |

---

## Ansichten im Bild

| Wochenansicht mit Wochen-Wetter | Rückblick |
|---|---|
| ![Wochenansicht](docs/assets/screenshots/week-view.png) | ![Rückblick](docs/assets/screenshots/review.png) |
| **Weichenstellung** | **Aufgabendialog mit Zeiterfassung** |
| ![Weichenstellung](docs/assets/screenshots/weichenstellung.png) | ![Aufgabendialog](docs/assets/screenshots/task-dialog.png) |
| **Nachtausgabe (Dunkelmodus)** | **Handy: Tag und Woche** |
| ![Wochenansicht dunkel](docs/assets/screenshots/week-dark.png) | <img src="docs/assets/screenshots/mobile-day.png" alt="Tagesansicht auf dem Handy" width="48%"> <img src="docs/assets/screenshots/mobile-week.png" alt="Wochenansicht auf dem Handy" width="48%"> |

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

**Bedienung:** Mit Maus, Touch oder Tastatur. Nach jeder Entscheidung bleibt der Fokus in der Liste, sodass `Enter` die nächste Aufgabe entscheidet. Alle Knöpfe haben vollständige Screenreader-Beschriftungen.

### Ideen-Inbox: festhalten, ohne zu planen

Nicht jeder Gedanke ist schon eine Aufgabe. Wer „Familienausflug an den See“ sofort mit Tag und Dauer planen muss, plant ihn entweder zu früh oder vergisst ihn. Der **Ideenparkplatz** nimmt solche Gedanken auf, ohne etwas zu verlangen.

- **In Sekunden erfasst:** `I` öffnet von jeder Ansicht aus ein kleines Feld, `Enter` parkt die Idee, und du bist zurück, wo du warst. In der Ansicht **Ideen** (`5`) steht das Feld immer oben. Nur der Titel ist Pflicht, Notiz und Kategorie (`#kategorie` wie in der Schnellzeile) sind optional. Datum, Dauer, Priorität oder Uhrzeit fragt die Inbox nie ab.
- **Getrennt von der Planung:** Ideen erscheinen nicht im Fokus, blockieren keine Kalenderzeit und zählen weder zur Wochenlast noch zum Wochen-Wetter, zur Weichenstellung oder zum Lückenlotsen. Am Reiter zeigt eine Zahl, wie viele offen sind.
- **Später entscheiden:** Ideen lassen sich durchsuchen, bearbeiten, archivieren und löschen (mit *Rückgängig*). **Zur Aufgabe** öffnet den normalen Aufgabendialog mit Titel, Notiz und Kategorie der Idee. Dort wählst du Tag, Uhrzeit und Priorität. Erst wenn die Aufgabe gespeichert ist, wandert die Idee ins Archiv und merkt sich „→ Aufgabe am …“.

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

- Startet für die ausgewählte Aufgabe (Fokus-Panel oder Play-Knopf an der Karte).
- **Nur für heute:** Auswählen und starten lassen sich ausschließlich offene Aufgaben, die für den heutigen Kalendertag geplant sind, auch heutige Serientermine und Termine, die auf heute verschoben wurden. Zukünftige und liegen gebliebene Aufgaben sind über keinen Weg startbar (Auswahl, Suche, Lückenlotse, Play-Knopf). Ein Hinweis bietet bei Einzelaufgaben **Auf heute legen** an, Liegengebliebenes geht dabei wie in der Weichenstellung. Ein Timer, der vor Mitternacht gestartet wurde, läuft weiter, bis du ihn stoppst. Die Regel steht in `focus-policy.js`.
- Läuft nach einem Neuladen oder Browser-Neustart weiter, weil nur der Startzeitpunkt gespeichert wird.
- Zeigt Fortschritt gegen die Schätzung und meldet Überzeit.
- Eine Session über Mitternacht wird beim Stoppen an der lokalen Mitternacht geteilt und jedem Tag korrekt zugeordnet.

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

- **Aufgaben:** Titel, Notiz, Tag, Kategorie (15 feste, jede mit Farbe und Symbol: Arbeit, Familie & Kinder, Privat, Soziales, Haushalt, Finanzen, Behörden & Papiere, Orga, Gesundheit, Glaube & Gebet, Reisen & Ausflüge, Erholung, Lernen, Kreativ, Sonstiges; neue Kategorien sind eine Zeile in `state-model.js` plus ein Symbol), Dauer, Priorität. Duplizieren und Löschen sind möglich.
- **Fokus-Suche:** Im Fokus-Panel von Tages- und Wochenansicht filtert ein Suchfeld (`/`) die offenen Aufgaben des angezeigten Tages bzw. der angezeigten Woche sofort nach Titel, Kategorie, Notiz, Wochentag und Priorität (mehrere Wörter = alle müssen passen, Umlaute egal). Treffer von heute stehen oben, `Enter` oder Klick wählt sie als Fokusaufgabe. Treffer anderer Tage sind als „nicht heute“ markiert und öffnen die Details, `Esc` oder × setzt zurück. Der Suchbegriff bleibt beim Wechsel zwischen Tag und Woche stehen. Findet die Tagessuche nichts, sucht **In der ganzen Woche suchen** mit demselben Begriff weiter. Die Suche verändert keine Aufgabe.
- **Zeitliche Bindung:** Jede Aufgabe ist entweder **flexibel** (irgendwann am Tag) oder hat eine **feste Uhrzeit** (Beginn + Dauer, z. B. Karate 16:30–17:30, Gebete, Arzttermine). Die Priorität ist davon unabhängig: Sie sagt, wie wichtig etwas ist, nie, wann es stattfindet. Feste Termine stehen in jeder Liste zuerst und nach Uhrzeit sortiert, mit dunkler Uhrzeit-Marke; flexible folgen nach Priorität. Uhrzeiten werden als lokale Uhrzeit („16:30“) gespeichert und bleiben über die Zeitumstellung gleich.
- **Kalender** (`3`): Tag, Woche und Monat. Feste Termine stehen an ihrer Uhrzeit (Überschneidungen nebeneinander und rot markiert), flexible Aufgaben in der Zeile „Flexibel“. Klick auf eine freie Stelle plant einen festen Termin, Karten lassen sich auf eine Uhrzeit oder in die Flexibel-Zeile ziehen. Überfällige Einzelaufgaben sind rot markiert, im Monat werden tägliche Serien zu einer Zeile zusammengefasst. Gebetszeiten werden als feste (wiederkehrende) Termine mit manuell gesetzter Uhrzeit gepflegt; eine automatische Berechnung nach Standort ist bewusst nicht eingebaut (siehe Einschränkungen).
- **Wiederkehrende Aufgaben:** täglich, an bestimmten Wochentagen (z. B. Karate Mo + Fr), alle 2 Wochen, monatlich oder individuell (alle N Tage/Wochen/Monate), mit Startdatum, optionalem Enddatum und optionalem Zeitfenster. Jeder Termin wird einzeln abgehakt und zeitlich erfasst. Ein einzelner Termin lässt sich unabhängig ändern, verschieben (auch per Drag & Drop) oder überspringen; „Serie ab hier beenden“ lässt erledigte Termine stehen. Änderungen an der ganzen Serie schreiben erledigte Termine nicht um.
- **Verschieben per Drag & Drop** zwischen den Tagen im Wochenboard.
- **Export und Import als JSON** über das Menü `…`. Vor dem Import zeigt eine Vorschau Umfang und Zeitraum. Einmal pro Woche erinnert `woche.` an ein Backup.
- **Darstellung:** helle „Wochenblatt“-Gestaltung und dunkle „Nachtausgabe“. Folgt dem System oder wird über `…` → **Darstellung** fest eingestellt.
- **Mehrere Tabs** bleiben über das `storage`-Ereignis synchron.
- **Beispielwoche** beim ersten Start. Entfernen über `…` → **Alle Daten löschen**.

### Tastatur

| Taste | Aktion |
|---|---|
| `S` | Schnellzeile |
| `N` | Neue Aufgabe |
| `←` / `→` | Tag (Tagesansicht) bzw. Woche wechseln |
| `T` | Heute |
| `1` / `2` / `3` / `4` / `5` | Tag / Woche / Kalender / Rückblick / Ideen |
| `I` | Idee parken (von überall) |
| `/` | Fokus-Suche (Tag und Woche) |
| `Esc` | Dialog oder Menü schließen |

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

**2. Den Tag beginnen**
1. `woche.` öffnet in der Tagesansicht von heute.
2. Liegt etwas von gestern, steht es oben unter **Liegen geblieben**. Pro Aufgabe *Heute*, den *Vorschlag*, *Erledigt* oder *Loslassen* wählen, oder **Alle nach Vorschlag verteilen**.
3. Taucht der Hinweis „gewandert“ auf, lohnt sich **Kleiner machen**: Schätzung verkleinern oder einen ersten Schritt daraus machen.

**3. Arbeiten**
1. Im Fokus-Panel die Aufgabe wählen und **Fokus starten**, oder den Play-Knopf an der Karte nutzen.
2. Mit dem Haken erledigen. Ein Toast bietet für ein paar Sekunden *Rückgängig* an.
3. Ohne Timer gearbeitet? Aufgabe öffnen → **Zeiterfassung** → Dauer und Datum eintragen.

**4. Zurückblicken**
1. Mit `3` den Rückblick öffnen: Quote, Fokuszeit pro Tag, Kategorien, alle Sessions.
2. Mit `←` / `→` frühere Wochen ansehen.

**5. Daten sichern**
- `…` → **Daten exportieren** speichert eine JSON-Datei.
- `…` → **Daten importieren** stellt sie nach einer Vorschau wieder her.

---

## Technische Architektur

### Technologien

| Bereich | Technik |
|---|---|
| Oberfläche | HTML, CSS (Custom Properties, `color-mix`, Hell/Dunkel), inline SVG-Icons |
| Logik | Vanilla JavaScript als ES-Module, kein Framework, kein Bundler |
| Persistenz | `localStorage` (``woche.`tracker.v1`), JSON-Export/-Import |
| Server | `serve.ps1`: lokaler Static-Server auf `127.0.0.1` mit Datei-Whitelist und Sicherheits-Headern |
| Qualität | ESLint, Secretlint, PSScriptAnalyzer, pytest + Playwright (Edge/Chrome), axe |

### Aufbau

```mermaid
flowchart LR
  subgraph Browser
    UI["index.html + styles.css"]
    APP["app.js<br/>Controller: Rendering, Dialoge,<br/>Timer, Persistenz"]
    subgraph Reine Module ohne DOM
      SM["state-model.js<br/>Schema, Normalisierung, Seed"]
      TE["time-entries.js<br/>Buchungen, Tagesaufteilung"]
      IN["insights.js<br/>Zeitfaktor, Kapazität, Prognose"]
      LT["leftover-triage.js<br/>Weichenstellung"]
      QE["quick-entry.js<br/>Satz-Parser, Kategorievorschlag"]
      DC["day-clock.js<br/>Tageswechsel"]
      DU["date-utils.js / utils.js"]
    end
    LS[("localStorage")]
  end
  SRV["serve.ps1<br/>127.0.0.1:4173"]

  SRV -- statische Dateien --> UI
  UI --> APP
  APP --> SM & TE & IN & LT & QE & DC
  LT --> IN
  APP <--> LS
  APP -- "POST /__shutdown" --> SRV
```

**Prinzipien**

- **Ein Zustand, alles abgeleitet:** `state` (Aufgaben, Buchungen, Timer) wird nach jeder Änderung gespeichert, danach rendert `renderAll()` alle Ansichten neu. Kennzahlen, Zeitfaktor, Prognose und Vorschläge werden nie gespeichert, sondern bei jedem Rendern aus dem Zustand berechnet.
- **Buchungen sind die Wahrheit:** `sessions` tragen den tatsächlichen Arbeitstag. `task.spent` wird daraus abgeleitet (`syncTrackedTime`).
- **Reine Module** enthalten die Fachlogik ohne DOM-Zugriff und sind dadurch direkt im Browser testbar. `app.js` legt sie für die Tests auf `window` ab.
- **Zeit ist lokal:** Tage sind ISO-Daten (`YYYY-MM-DD`) im lokalen Kalender. Datumsberechnungen laufen über die Mittagszeit, damit Sommer- und Winterzeit keine Tage verschieben.
- **Tageswechsel ohne Polling:** `day-clock.js` stellt einen Timer auf die nächste lokale Mitternacht, höchstens eine Stunde im Voraus. Zusätzlich prüft es bei `visibilitychange`, `focus` und `pageshow`. Der Sekundentakt läuft nur, solange ein Fokus-Timer aktiv ist.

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
  "focusTaskId": null,
  "activeTimer": { "taskId": "task-…", "startedAt": 1763452800000 }
}
```

`normalizeState()` prüft beim Laden und Import jedes Feld und ergänzt fehlende Felder mit sicheren Standardwerten. Unbekannte Felder werden verworfen. Ältere Exporte bleiben dadurch lesbar. Wiederholungen sind eine Regel an einer Aufgabe (`repeat`: `frequency`, `interval`, `weekdays`, `monthDay`, `until`, optional `windowStart`/`windowEnd`). Die Termine werden pro Tag abgeleitet (`recurrence.js`, rechnet in ganzen Kalendertagen und ist damit sommerzeitfest) und haben die stabile ID `serienId~YYYY-MM-DD` (das Datum, das die Regel erzeugt hat). Gespeichert wird ein Termin nur, wenn etwas mit ihm passiert ist: erledigt, gebuchte Zeit, übersprungen (`skipped`), verschoben (`day`) oder einzeln geändert (`title`, `estimate` …). Erledigte Termine merken sich ihre Werte (`snapshot`). Alte tägliche Serien mit Zeitfenster bleiben unverändert gültig. Exporte mit den neuen Regeln lassen sich in ältere Versionen nicht verlustfrei importieren.

### Server-Endpunkte

| Pfad | Zweck |
|---|---|
| `GET /`, freigegebene Dateien | Auslieferung der App (Whitelist in `serve.ps1`) |
| `GET /__health` | Lebenszeichen, damit ein zweiter Start den laufenden Server erkennt |
| `POST /__shutdown` | Beenden aus der App, nur mit passendem Origin und Header |

### Projektstruktur

```text
index.html              Oberfläche und SVG-Icons
styles.css              Layout, Typografie, Hell/Dunkel, responsive Ansichten
app.js                  Controller: Rendering, Interaktion, Timer, Persistenz, Import/Export
state-model.js          Kategorien, Schema, normalizeState, Beispielwoche
recurrence.js           Wiederholungsregeln: Validierung, Termine pro Zeitraum, Beschreibung
calendar.js             Zeitliche Bindung, Kalender-Layout (Spalten bei Überschneidung, Monatsraster)
free-time.js            Lückenlotse: freie Lücken, Vorschläge, Tagesbilanz
focus-policy.js         Fokus-Regel: nur Aufgaben von heute sind fokussierbar
ideas.js                Ideen-Inbox: Erfassen, Suche, Archiv, Umwandlung in Aufgaben
deadline.js             Fristen mit Kipppunkt: nutzbare Zeit pro Tag, Rückwärtsplanung
date-utils.js           Kalender- und Formatierungsfunktionen
utils.js                escapeHtml, clamp, uid
time-entries.js         Zeitbuchungen: Aufteilung über Mitternacht, Validierung, Summen
insights.js             Wochen-Wetter: Zeitfaktor, Tageskapazität, Monte-Carlo-Prognose
leftover-triage.js      Weichenstellung: Liegengebliebenes, Tageslast, Vorschläge, Wanderer
quick-entry.js          Schnellzeile: Satz-Parser und lernender Kategorievorschlag
day-clock.js            Automatischer Tageswechsel
serve.ps1               lokaler Static-Server mit Health- und Shutdown-Endpunkt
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

Die Suite (rund 260 Tests) steuert die echte App im Browser. Zeitabhängiges wie Mitternacht, Sommer- und Winterzeit, Zeitzonen und schlafende Tabs prüft sie mit Playwrights Fake-Clock.

Tests mit `xfail(strict=True)` beschreiben bekannte, noch offene Befunde aus [tests/BERICHT.md](tests/BERICHT.md). Ist ein Befund behoben, meldet pytest `XPASS`. Dann die Markierung entfernen. Mehr dazu in [tests/README.md](tests/README.md).

Es gibt **kein TypeScript und keinen Produktions-Build**. Ausgeliefert werden die Quelldateien.

### CI

`.github/workflows/quality.yml` führt bei Pull Requests auf Windows ESLint, Secret Scan, PSScriptAnalyzer (`serve.ps1`) und die gesamte pytest/Playwright-Suite aus. Dependabot hält npm-, pip- und Actions-Abhängigkeiten aktuell.

### Erweitern

- **Fachlogik** gehört als reine Funktion in ein Modul ohne DOM, nach dem Vorbild von `insights.js` oder `leftover-triage.js`. `app.js` bindet sie nur an.
- **Ein neues Modul** braucht vier Einträge:
  - die Whitelist `$allowedStaticFiles` in `serve.ps1`, sonst liefert der Server es nicht aus
  - das `lint`-Skript in `package.json`
  - `tests/eslint.config.mjs`
  - die Pfadliste in `.github/workflows/quality.yml`
- **Ein neues Aufgabenfeld** muss in `normalizeState()` (`state-model.js`) ergänzt werden, sonst geht es beim nächsten Laden verloren.
- **Nach Zustandsänderungen** `saveState()` und `renderAll()` aufrufen. Für destruktive Aktionen das vorhandene Muster *Toast mit Rückgängig* nutzen.
- **Für Tests** neue Funktionen in `app.js` am Ende über `Object.assign(window, …)` freigeben und im Browser über `page.evaluate` prüfen.

---

## Daten und Backup

Alle Aufgaben, Zeiten und Sessions liegen im `localStorage` des Browsers, gebunden an die Adresse `http://127.0.0.1:4173`. Ein Neustart von Windows oder Browser löscht sie nicht. Damit sie erhalten bleiben:

- `woche.` möglichst immer über Port **4173** öffnen,
- die Website-Daten für `127.0.0.1` nicht löschen,
- regelmäßig `…` → **Daten exportieren** nutzen. `woche.` erinnert wöchentlich daran.

Es werden keine Daten an Dritte übertragen. Die App lädt keine externen Ressourcen.

---

## Bekannte Einschränkungen

Diese Punkte sind im Code oder in [tests/BERICHT.md](tests/BERICHT.md) belegt:

- **Daten hängen am Port.** Ist 4173 belegt, startet der Server auf einem anderen Port. Das ist für den Browser eine andere Herkunft mit leerem Speicher, und die App warnt nicht davor (B12).
- **Nur lokal und ein Gerät.** Keine Synchronisierung zwischen Geräten. Der Weg dorthin ist Export und Import.
- **Der Server braucht Windows** (PowerShell 5.1). Auf anderen Systemen lässt sich `index.html` direkt öffnen, mit den genannten Speicher-Nachteilen.
- **Verschieben per Drag & Drop** funktioniert mit der Maus, nicht per Touch oder Tastatur. Dort bleiben der Aufgabendialog und die Weichenstellung.
- **Gebetszeiten** werden nicht automatisch nach Datum und Standort berechnet. Das bräuchte den Standort (Datenschutz), eine Berechnungsmethode (z. B. MWL, Umm al-Qura) und eine astronomische Bibliothek oder einen Online-Dienst – beides passt nicht zur bisherigen Architektur ohne Abhängigkeiten und ohne Netz. Heute: feste Uhrzeit pro Serie, bei Bedarf einzelne Termine anpassen.
- **Wiederholungen:** „Dieser und alle folgenden Termine“ ändern ist nicht vorgesehen (nur ein Termin oder die ganze Serie; Serie beenden und neu anlegen geht). Offene Termine vergangener Tage erscheinen nicht in der Weichenstellung – der nächste Termin ersetzt sie.
- **Das Wochen-Wetter** braucht 5 erledigte Aufgaben mit Timer, die Kapazität 5 Tage mit erfasster Arbeit. Die Wahrscheinlichkeit bewertet die gesamte Woche, Verschieben innerhalb der Woche ändert nur die Tageszustände.
- **Löschen** im Aufgabendialog fragt per Bestätigungsdialog und bietet kein Rückgängig (B15). *Loslassen* in der Weichenstellung hat eines.
- **Darstellung:** Im Dialog einer erledigten Aufgabe ragt „Änderungen speichern“ bei schmaler Dialogbreite über den Rand. Im Dunkelmodus ist die Beschriftung „Stoppen“ des Fokus-Buttons zu kontrastarm.
- **Weitere offene Befunde** stehen als `xfail`-Tests in [tests/BERICHT.md](tests/BERICHT.md), z. B. B06 (beschädigte Daten werden ohne Sicherung überschrieben) und B08 (Timer älter als 7 Tage wird verworfen).

## Mögliche Erweiterungen

Diese Ideen stammen aus der Analyse, die zur Weichenstellung geführt hat. Sie bauen auf vorhandenen Daten auf und sind **nicht umgesetzt**:

- **Gelingens-Rhythmus:** Aus den Timer-Buchungen erkennen, an welchen Wochentagen und zu welcher Tageszeit welche Kategorie bei dir gelingt, und das in die Vorschläge einfließen lassen.
- **Wetter umplanen:** Überbuchte Tage mit einem Klick entlasten. Der Verteilungskern `planLeftovers` ist dafür bereits vorhanden.
- **Lernende Dauer in der Schnellzeile:** Ohne Dauerangabe den Median früherer Aufgaben mit ähnlichem Titel vorschlagen.
- **Rückblick mit Handlung:** Offen gebliebene Aufgaben im Rückblick auflisten und gezielt in die nächste Woche übernehmen.
