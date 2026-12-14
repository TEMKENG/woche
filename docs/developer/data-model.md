# Datenmodell & Migrationen

Das gesamte Fachmodell wird in `js/state-model.js` normalisiert und validiert. Die Schema-Version ist stabil bei `version: 1` (erzwungen von `serve.ps1` und `js/sync-merge.js`).

---

## Gemeinsames Dokument (`woche.tracker.v1` / `state.json`)

```jsonc
{
  "version": 1,
  "tasks": [{
    "id": "task-…",
    "title": "…",                // max. 120 Zeichen
    "notes": "",                 // max. 500 Zeichen
    "day": "2026-11-18",         // ISO-Datum (lokaler Kalender)
    "category": "arbeit",        // Schlüssel aus CATEGORIES
    "priority": "normal",        // "high" | "normal" | "low"
    "estimate": 45,              // Minuten (1..600)
    "spent": 0,                  // abgeleitet aus sessions via syncTrackedTime()
    "done": false,
    "cancelledAt": null,
    "icon": "book",
    "completedAt": null,         // Epoch-ms oder null
    "createdAt": 1763452800000,  // Epoch-ms
    "deferrals": 0,              // Anzahl Weiterverschiebungen von vergangenen Tagen (0..999)
    "time": null,                // "HH:MM" (fester Termin) oder null (flexibel)
    "deadline": null,            // optional: "YYYY-MM-DD", nur Einzelaufgaben (repeat === null)
    "repeat": null,              // oder { frequency, interval, weekdays, monthDay, until, windowStart, windowEnd, occurrences }
    "dependsOn": ["task-…"],     // optional: IDs, auf denen die Aufgabe aufbaut (max. 24, ohne sich selbst,
                                 // unbekannte IDs fallen bei der Normalisierung weg; fehlt, solange nie gesetzt)
    "meta": {
      "rev": 3,
      "updatedAt": 1763452800000,
      "fields": { "title": 1763452800000, "day": 1763400000000 },
      "occ": { "2026-11-18": 1763452800000 },   // nur Serien: Zeitstempel je Termin
      "restoredAt": 1763452900000               // nur nach ausdrücklichem Wiederherstellen
    }
  }],
  "sessions": [{
    "id": "session-…",
    "taskId": "task-…",          // oder "<seriesId>~YYYY-MM-DD" bei Serienterminen
    "date": "2026-11-18",        // tatsächlicher Arbeitstag (ISO)
    "seconds": 1800,             // > 0
    "endedAt": "2026-11-18T11:00:00.000Z",
    "source": "timer",           // "timer" | "manual"
    "note": "",                  // max. 200 Zeichen
    "createdAt": 1763452800000,
    "meta": { "rev": 1, "updatedAt": 1763452800000, "fields": { /* … */ } }
  }],
  "ideas": [{
    "id": "idea-…",
    "title": "…",                // max. 120 Zeichen
    "notes": "",                 // max. 500 Zeichen
    "category": null,            // Schlüssel aus CATEGORIES oder null
    "archived": false,
    "convertedTo": null,         // oder { "taskId": "task-…", "day": "2026-11-20" }
    "createdAt": 1763452800000,
    "updatedAt": 1763452800000,
    "meta": { "rev": 1, "updatedAt": 1763452800000, "fields": { /* … */ } }
  }],
  "isDemo": false,
  "tombstones": {
    "tasks": { "task-…": 1763452800000 },
    "sessions": {},
    "ideas": {}
  }
}
```

### Aufgabenstatus und Stornierung

| Zustand | Gespeicherte Werte | Wirkung |
|---|---|---|
| Offen | `done: false`, `cancelledAt: null` | Kann eingeplant werden; blockiert abhängige Aufgaben. |
| Erledigt | `done: true`, `cancelledAt: null` | Zählt als Erfolg und gibt Nachfolger frei. |
| Storniert | `done: false`, `completedAt: null`, `cancelledAt` in Epoch-Millisekunden | Gibt Nachfolger frei, zählt aber weder als Erfolg noch zur offenen Last. |

`isOpen` steuert Planung und Fokus, `isSettled` die Freigabe und `isCancelled` die Stornoanzeige. Bei konkurrierenden Änderungen gewinnt der spätere Zeitstempel von `completedAt` und `cancelledAt`, bei Gleichstand der Abschluss. Reaktivieren schreibt ausdrücklich `cancelledAt: null` mit Feldrevision. Anders als beim Löschen entsteht kein Tombstone. Bereits gebuchte Zeit bleibt in `sessions`. Im Zielverlauf schrumpft die Gesamtzahl ab der Stornierung.

### Icons für Aufgaben, Ideen und Ziele

`icon` ist `null` oder ein Schlüssel im Format `^[a-z0-9-]{1,40}$`. Unbekannte gültige Schlüssel bleiben erhalten, erzeugen aber kein SVG. Idee und daraus entstandenes Ziel verwenden denselben Datensatz. Neue Aufgaben kopieren den Schlüssel einmal; spätere Änderungen am Ziel ändern bestehende Aufgaben nicht. Termine verwenden das Symbol der Serie ohne eigenen Override.

### Gerätelokaler Laufzustand (`woche.device.v1`)

Der Filter „Stornierte ausblenden“ hat einen separaten lokalen Schlüssel `woche.hideCancelled` und wird nicht synchronisiert.

Laufender Timer und gewählter Fokus liegen getrennt vom gemeinsamen Dokument, damit ein Browser keinen fremden Timer stoppt:

```json
{
  "activeTimer": { "taskId": "task-…", "startedAt": 1763452800000 },
  "focusTaskId": "task-…"
}
```

Weitere rein browserlokale UI-Einstellungen liegen unter eigenen Schlüsseln: `woche.view.v1`, `woche.calendar.mode.v1`, `woche.dayframe.v1`, `woche.theme.v1`, `woche.triage.collapsed.v1`, `woche.backup.exportedAt.v1`, `woche.backup.reminderAt.v1`, `woche.rhythm.v1`.

### Wiederkehr-Gedächtnis (`woche.rhythm.v1`, gerätelokal)

Das Wiederkehr-Gedächtnis (`js/rhythm-memory.js`) **speichert nichts im gemeinsamen Dokument**. Seine Vorschläge werden bei jedem Render aus `tasks` und `sessions` abgeleitet. Ein angenommener Vorschlag wird eine ganz normale Aufgabe bzw. eine Serie mit vorhandener Regel (`daily`/`weekly`/`monthly`). Es gibt keinen neuen Enum-Wert und kein `version`-Bump.

Nur „Später“ und „Nicht mehr vorschlagen“ liegen bewusst **browserlokal** unter `woche.rhythm.v1`:

```json
{ "privat|haare schnei": { "until": "2026-11-25" }, "finanzen|kfz steuer": { "until": "never" } }
```

- **Schlüssel:** die Signatur eines Clusters, `kategorie|wortstämme`, gebildet aus normalisierten 6-Zeichen-Stämmen und ohne vollen Titel.
- **`until`:** ein ISO-Tag (ausgeblendet bis ausschließlich dieses Tages) oder `"never"`.
- **Bereinigung:** `normalizeDismissals` verwirft abgelaufene, kaputte und überzählige Einträge (höchstens 500) beim Lesen.
- **Warum gerätelokal:** Eine neue Top-Level-Collection wäre für ältere Clients nicht mergebar (siehe Runde 3 in [feature-ideas.md](../feature-ideas.md)). Der Preis ist, dass man pro Gerät einzeln ablehnt. Das sagt auch die Oberfläche.

---

## Wiederkehrende Aufgaben (`repeat`)

Wiederholungen sind als Regel direkt an der Aufgabe gespeichert (`js/recurrence.js`). Einzelne Termine werden pro Zeitraum dynamisch abgeleitet und tragen die stabile ID **`<seriesId>~YYYY-MM-DD`** (wobei das Datum der ursprüngliche `ruleKey` ist).

In `repeat.occurrences[ruleKey]` wird ein Eintrag **nur** persistiert, wenn etwas mit diesem Termin geschehen ist:
- `done` / `completedAt` / `spent`
- `skipped: true` (stornierter Einzeltermin, nicht die gesamte Serie; kein eigenes `cancelledAt`)
- `day: "YYYY-MM-DD"` (verschobener Einzeltermin)
- Überschriebene Einzelfelder (`OVERRIDE_FIELDS`: `title`, `notes`, `estimate`, `priority`, `category`, `time`)
- `snapshot`: speichert beim Abhaken die damaligen Werte, sodass spätere Änderungen an der Serienregel die historische Kalibrierung nicht umschreiben.

---

## Kategorien (`DEFAULT_CATEGORIES`, `CATEGORIES`, `categoryDefinitions`)

Der Schlüssel wird gespeichert und bleibt beim Umbenennen unverändert. `DEFAULT_CATEGORIES` enthält die bisherigen Identitäten/Farben; `CATEGORIES` ist der daraus und aus dem aktuellen Dokument abgeleitete Anzeigekatalog. Eigene Kategorien verwenden stabile `cat-*`-IDs, neutrale Farbe und das Sonstiges-Icon.

Die optionale Schema-v1-Collection `categoryDefinitions: [{id, label, archived, meta}]` speichert eigene Kategorien sowie Namens-/Archivierungsüberschreibungen der Standardkategorien. Sie nimmt an feldweisem Merge, Tombstones, Import/Export und beiden Speicheradaptern teil. Alte Dokumente ohne Collection benötigen keine Migration. Archivieren entfernt keine Referenzen, `sonstiges` bleibt aktiv. Unbekannte valide `cat-*`-Zuordnungen werden erhalten; sonstige ungültige Kategorien fallen weiterhin zurück. `configureCategories(state)` aktualisiert ausschließlich die Anzeige aus dem Live-Zustand, nicht beim Normalisieren einer Importvorschau. Suche und Schnellaufnahme lesen den aktuellen Katalog; neue Zuweisungen vermeiden archivierte Kategorien.

Alte App-Versionen kennen diese Collection und eigene Kategorie-Schlüssel noch nicht; paralleles Bearbeiten mit einem älteren Build ist für neue Kategorien nicht verlustfrei. Vor dem Wechsel sichern und alle verwendeten Clients aktualisieren.

| Schlüssel | Bezeichnung | Farbe | Schrift (`ink`) | | Schlüssel | Bezeichnung | Farbe | Schrift (`ink`) |
|---|---|---|---|---|---|---|---|---|
| `arbeit` | Arbeit | `#e86c4b` | `#a94930` | | `gesundheit` | Gesundheit | `#4d9f76` | `#357554` |
| `familie` | Familie & Kinder | `#d75f88` | `#a63c63` | | `glaube` | Glaube & Gebet | `#5866b8` | `#3c478f` |
| `privat` | Privat | `#6d8fe4` | `#4968b3` | | `reisen` | Reisen & Ausflüge | `#1f9eb3` | `#14707f` |
| `soziales` | Soziales | `#4f9fc7` | `#2d7492` | | `erholung` | Erholung | `#d1935d` | `#a36532` |
| `haushalt` | Haushalt | `#4c9b87` | `#256b5b` | | `lernen` | Lernen | `#9575d3` | `#6d4dab` |
| `finanzen` | Finanzen | `#7d8f5a` | `#5d6c3c` | | `kreativ` | Kreativ | `#b263ad` | `#803f7c` |
| `verwaltung` | Behörden & Papiere | `#6f8296` | `#4a5a6b` | | `sonstiges` | Sonstiges | `#969187` | `#6b675e` |
| `orga` | Orga | `#bd9551` | `#896428` | | | | | |

---

## Normalisierung, Vorwärtskompatibilität & Migrationen

- **Zod Mini:** `src/validation.js` definiert die Grundformen für Aufgaben, Ideen und Ziele sowie Buchungen. `prepareImport` prüft zusätzlich die Exporthülle, Version und Listen und meldet ungültige Aufgaben oder Buchungen vor der Übernahme. Ältere Exporte dürfen optionale Listen weglassen. Die Schemaprüfung ersetzt nicht die Originaldaten durch reduzierte Objekte.
- **Normalisierung:** `normalizeState(raw)` läuft beim Laden aus `localStorage`, beim Abruf aus `/api/state` und beim JSON-Import. Ungültige Aufgaben oder Sessions ohne zugehörige Aufgabe werden sicher verworfen; fehlende Felder erhalten definierte Standardwerte.
- **Vorwärtskompatibilität (`passThrough`):** Unbekannte Felder an Aufgaben, Buchungen, Ideen und auf oberster Ebene werden von `passThrough()` (`js/sync-merge.js`) unverändert durchgereicht, damit ein älterer Tab keine Felder einer neueren Version löscht.
- **Legacy-Migration `task.spent` → `sessions`:** Enthält ein alter Export `task.spent > 0` ohne deckende Buchungen, erzeugt `normalizeState()` automatisch eine manuelle Ausgleichsbuchung (`LEGACY_ENTRY_NOTE`) und gleicht `spent` danach über `syncTrackedTime()` ab.
- **Migration ohne `meta`:** Datensätze älterer Exporte ohne `meta`-Block erhalten beim Merge implizit den Zeitstempel `0` (*„älter als jede echte Änderung“*), sodass beim Umstieg keine Scheinkonflikte entstehen.
- **Abwärtskompatibilität:** `ideas`, `deadline`, `meta` und `tombstones` sind abwärtskompatibel beim Einlesen älterer Exporte (sie starten leer bzw. mit `null`/`0`). Ein sehr alter Build vor Einführung von `passThrough` verwirft neuere Felder beim Speichern.

---

**Weiterlesen:** [Persistenz & Synchronisierung](persistence-and-synchronization.md)

## Zielcockpit: abgeleitete Sicht ohne eigene Daten

`js/goal-dashboard.js` leitet für ein Ziel oder eine Idee Kennzahlen, Verlauf, Historie und den Abhängigkeitsgraphen rein aus `tasks`, `sessions` und `meta` ab; `js/goal-dashboard-view.js` erzeugt daraus das Markup. Es gibt keine neue Collection und keinen Schema-Bump. Historie: `createdAt` (Angelegt), erste Buchung in `sessions` (Begonnen), `meta.updatedAt` mit den gleichzeitig gestempelten `meta.fields` (Geändert, nur der letzte Stand) und `completedAt` (Erledigt). Ungültige oder widersprüchliche Zeitpunkte zählen als Lücke statt als Ereignis. Einzige Mutation ist `task.dependsOn` (Feld-LWW wie jedes andere Aufgabenfeld; ältere Clients erhalten es über `passThrough`).
