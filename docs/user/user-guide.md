# Alltag mit `woche.`

Diese Seite zeigt dir, wie die einzelnen Teile von `woche.` zusammenspielen und wie du die App durch deine Woche hindurch nutzt.

---

## Wie alles zusammenhängt

`woche.` trennt bewusst **vier Fragen**, die klassische To-do-Listen oft in einem einzigen Feld vermischen:

| Frage | Wo sie beantwortet wird | Was dabei *nicht* passiert |
|---|---|---|
| **Will ich das überhaupt?** | **Ideen-Inbox**: Gedanken ohne Tag, Dauer oder Priorität | Ideen zählen nicht zur Wochenlast, blockieren keine Kalenderzeit und erscheinen nicht im Fokus. |
| **Wann habe ich es vor?** | **Planungstag** einer Aufgabe (Board, Schnellzeile, Dialog) | Der Tag ist ein Vorhaben, keine Pflicht. Liegengebliebenes landet in der Weichenstellung statt still weiterzurutschen. |
| **Wann *muss* es fertig sein?** | optionale **Frist** → **Kipppunkt** | Die Frist verschiebt nichts von selbst – sie zeigt dir nur rechtzeitig, ab wann es eng wird. |
| **Wann *passiert* es?** | **feste Uhrzeit** (Termine, Gebete, Abholzeiten, auch als Serie) | Die Priorität sagt nie, wann etwas stattfindet, sondern nur, wie wichtig es ist. |

So wandert ein Gedanke bis zur erledigten Aufgabe:

```mermaid
flowchart LR
  I["💡 Idee<br/>(Inbox, ohne Termin)"] -- "Zur Aufgabe" --> T["Aufgabe<br/>Tag · Dauer · Priorität<br/>optional Frist / Uhrzeit"]
  T -- "Planungstag ist heute" --> F["Fokus<br/>nur Aufgaben von heute"]
  F -- "Timer / Nachtrag" --> Z["Zeiterfassung<br/>(Buchungen am Arbeitstag)"]
  Z -- "lernt" --> K["Zeitfaktor und Kapazität"]
  K --> W["Wochen-Wetter"] & L["Lückenlotse"] & P["Kipppunkt"] & S["Weichenstellung"] & U["Sehendes Umplanen"]
  C["Feste Termine und Serien"] --> L & P & U
  T -- "Tag vorbei, offen" --> S
  P -- "Heute anfangen" --> F
```

- **Zeiterfassung ist das Fundament:** Jede Buchung (ob mit Timer oder nachgetragen) merkt sich den Tag, an dem du wirklich gearbeitet hast. Daraus lernt `woche.` deinen **persönlichen Zeitfaktor** (z. B. „Arbeit ×1,3“) und deine übliche **Tageskapazität**. Davon leben Wochen-Wetter, Weichenstellung, Lückenlotse, Kipppunkt und Sehendes Umplanen.
- **Feste Termine strukturieren deinen Tag:** Einmalige Termine und wiederkehrende Routinen stehen im Kalender an ihrer festen Uhrzeit. Der Lückenlotse, der Kipppunkt und das Sehende Umplanen berücksichtigen genau diese belegten Blöcke.
- **Der Fokus gehört dem Heute:** Im Fokusmodus lassen sich immer nur Aufgaben starten, die für heute geplant sind.

---

## Dein Wochenablauf Schritt für Schritt

### 1. Sonntagabend oder Montagmorgen: Die Woche planen

1. Wechsle mit dem Reiter **Woche** (oder Taste `2`) in die Wochenansicht.
2. Tippe Aufgaben direkt in die **Schnellzeile** (`S`), zum Beispiel:
   - `Präsentation donnerstag 2,5h #arbeit`
   - `Steuer bis fr 2h #finanzen !`
   - `Karate freitag 16:30 Uhr 1h #familie`
   Drücke `Enter` zum sofortigen Planen – oder `Strg+Enter`, wenn du zusätzlich Notizen oder eine Wiederholung eintragen möchtest.
3. Prüfe oben im **Wochen-Wetter**, ob dein Plan realistisch ist und ob einzelne Tage überbucht sind.
   Darunter erinnert das **Wiederkehr-Gedächtnis** an Dinge, die nach deinem eigenen Rhythmus wieder anstehen, etwa Friseur, Pflanzen oder Jahrespflichten. Ein Klick auf **Einplanen** genügt.
4. Wenn ein Tag zu voll ist, klicke auf den Tag im Wochen-Wetter, um direkt zu seiner Spalte zu springen, nutze den **Wochenfahrplan** (**Woche durchplanen**) oder **Sehendes Umplanen** (Taste `M`, Verschieben-Symbol oder Ziehen mit der Maus), um Aufgaben auf einen luftigeren Tag zu legen.
5. In allen Notizfeldern (Aufgaben, Ideen, Ziele) formatiert der **Tiptap-Editor** Markdown live beim Tippen (`#` für Überschrift, `-` für Liste, `[ ]` für Checkliste, `**fett**`, `_kursiv_`, `~~durchgestrichen~~`).

### 2. Morgens: Den Tag beginnen

1. `woche.` öffnet standardmäßig in der **Tagesansicht** von heute (`1`).
2. Ist von den letzten Tagen etwas offen geblieben, erscheint oben die **Weichenstellung („Liegen geblieben“)**:
   - Entscheide für jede Aufgabe: **Heute**, den vorgeschlagenen Tag, **Erledigt** oder **Loslassen** – oder klicke **Alle nach Vorschlag verteilen**.
   - Wenn du die Liste kurz ausblenden möchtest, klappe sie rechts im Kopf über **Einklappen** zusammen.
   - Taucht der Hinweis „gewandert“ auf, hilft **Kleiner machen**, die Aufgabe realistischer zu schneiden.
3. Erscheint **Fristen im Blick**, siehst du genau die Aufgaben, bei denen heute oder morgen die Entscheidung fällt, ob die Frist noch zu halten ist. Mit **Heute anfangen** holst du eine Aufgabe bewusst auf heute.

### 3. Tagsüber: Fokussiert arbeiten

1. Schau in den **Lückenlotsen**: Er zeigt dir deine nächste freie Lücke zwischen festen Terminen und schlägt bis zu drei flexible Aufgaben vor, die realistisch hineinpassen.
2. Klicke auf einen Vorschlag (oder wähle im Fokus-Panel per Liste oder Suche `/`) und starte den **Fokus-Timer**.
3. Wenn zwischendurch ein neuer Gedanke auftaucht: Drücke **`I`**, tippe die Idee kurz ein, drücke `Enter` – und arbeite ungestört weiter.
4. Bist du fertig, hake die Aufgabe ab. Hast du ohne Timer gearbeitet, kannst du die Dauer direkt im Aufgabendialog unter **Zeiterfassung** nachtragen.

### 4. Zwischendurch oder am Wochenende: Ideen sichten

1. Öffne die **Ideen-Inbox** (`5`).
2. Durchsuche deine geparkten Gedanken oder wähle eine reife Idee und klicke auf **Zur Aufgabe**.
3. Lege im Aufgabendialog Tag, Dauer und ggf. Uhrzeit oder Frist fest. Erst mit dem Speichern wandert die Idee ins Archiv.

### 5. Freitagabend oder Sonntag: Zurückblicken

1. Öffne den **Rückblick** (`4`).
2. Schau dir an, was du geschafft hast: Erledigungsquote, Fokuszeit pro Tag (geplant gegen erfasst), deinen stärksten Tag, die Verteilung nach Kategorien und alle Fokussessions. Ein Klick auf eine erledigte Aufgabe öffnet sie mit Beschreibung und Details.
3. Mit `←` und `→` kannst du auch frühere Wochen ansehen.

---

**Weiterlesen:** [Alle Planungsfunktionen, Kalender & Assistenten im Detail](planning-and-calendar.md)
