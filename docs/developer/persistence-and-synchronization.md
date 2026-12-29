# Persistenz & Synchronisierung

`woche.` verfolgt eine Local-First-Architektur mit drei umgesetzten Ausbaustufen (Stufen 0 bis 2):

1. **Stufe 0:** Geschützte Aufgabendialoge gegen veraltete Stände, ID-basiertes Rückgängig, kein Speichern beim Rendern.
2. **Stufe 1 (`js/sync-merge.js`):** Revisionen, feld- und instanzgenaue Zeitstempel, Grabsteine (90 Tage TTL) und konvergenter Merge.
3. **Stufe 2 (`js/shared-store.js` + `serve.ps1`):** Eine gemeinsame lokale JSON-Datei (`%LOCALAPPDATA%\woche\state.json`) für alle Browser und Profile auf demselben Windows-Rechner samt automatischer Backup-Rotation.

---

## Speicherorte im Zusammenspiel

```mermaid
sequenceDiagram
  participant TabA as Browser A (Tab 1)
  participant LS as localStorage (Browser A)
  participant SRV as serve.ps1 (/api/state)
  participant File as state.json + backups/
  participant TabB as Browser B

  TabA->>TabA: saveState(): stampChanges(state, baseline)
  TabA->>LS: neu lesen → mergeStates → schreiben
  TabA->>SRV: PUT /api/state (If-Match: ETag)
  alt ETag passt
    SRV->>File: Backup (≤ 1× / 10 Min) + atomisch (.tmp → File.Replace)
    SRV-->>TabA: 200 OK (neuer ETag)
  else Veralteter ETag (Browser B war schneller)
    SRV-->>TabA: 412 Precondition Failed + aktueller Stand + neuer ETag
    TabA->>TabA: mergeStates(local, remote, baseline)
    TabA->>SRV: erneut PUT /api/state (max. 4 Versuche)
  end
  TabB->>SRV: GET /api/state (If-None-Match: ETag, alle 4 s / Focus)
  SRV-->>TabB: 200 OK (neuer Stand) oder 304 Not Modified
```

- **`localStorage` (`woche.tracker.v1`):** Schneller Offline-Zwischenspeicher und Sofort-Sync zwischen Tabs desselben Browsers über das `storage`-Event.
- **Gemeinsame Datei (`%LOCALAPPDATA%\woche\state.json`):** Verbindet Chrome, Edge, Firefox und unterschiedliche Browserprofile auf demselben Rechner und entkoppelt die Daten vom Port (`B12`).
- **Offline-Fallback:** Ist `/api/state` nicht erreichbar (`offline` oder `404`), arbeitet der Browser normal im `localStorage` weiter und synchronisiert beim nächsten erfolgreichen Kontakt nach.

---

## Feldbasierter Merge (`js/sync-merge.js`)

### 1. Automatisches Stempeln (`stampChanges`)
Kein UI-Handler muss Zeitstempel manuell pflegen. `saveState()` vergleicht den aktuellen `state` gegen den zuletzt synchronisierten Snapshot (`baseline`):
- Geänderte Felder erhalten `meta.fields[field] = now`, `meta.rev += 1`, `meta.updatedAt = now`.
- Geänderte Serientermine erhalten `meta.occ[ruleKey] = now`.
- Neue Datensätze werden vollständig gestempelt.
- Verschwundene Datensätze hinterlassen einen Grabstein in `state.tombstones[collection][id] = now`.

### 2. Zusammenführen (`mergeStates` & `mergeRecord`)
- **Sammlungen:** `COLLECTIONS = ["tasks", "sessions", "ideas"]` werden einzeln über ihre ID vereinigt.
- **Feldvergleich:** Jedes Feld wird über seinen Feld-Zeitstempel verglichen (neuerer Stempel gewinnt; bei Millisekunden-Gleichstand deterministischer Tie-Breaker über `stableStringify`). Ändern zwei Seiten unterschiedliche Felder derselben Aufgabe, bleiben beide erhalten.
- **Konflikterkennung:** Liegt ein gemeinsamer Vorfahre (`base`) vor und beide Seiten haben dasselbe Feld unterschiedlich geändert, wird ein Konflikt gemeldet (der neuere Wert gewinnt, der andere Tab zeigt einen Hinweis).
- **Serien:** Regeländerungen (`repeat` ohne `occurrences`) und einzelne Termine (`occurrences[key]`) werden getrennt gemergt.
- **Grabsteine (`tombstones`, TTL 90 Tage):** Eine Löschung schlägt jede ältere oder gleichzeitig geänderte Kopie (keine stille Wiederbelebung). Nur eine ausdrückliche Wiederherstellung setzt `meta.restoredAt > deletedAt` und schlägt damit den Grabstein. Buchungen (`sessions`) einer gelöschten Aufgabe werden konsistent mitentfernt.
- **Abgeleitete Werte:** Nach jedem Merge berechnet `syncTrackedTime()` `task.spent` neu aus `sessions`. `activeTimer` und `focusTaskId` bleiben lokal aus `local`.

### 3. Mehr-Tab-Konvergenz im selben Browser
- `saveState()` liest vor dem Schreiben `localStorage` neu und führt zusammen.
- Der `storage`-Event-Handler führt zusammen statt zu ersetzen und schreibt nur dann einmal zurück, wenn dieser Tab neuere Daten hält, die dem anderen fehlen. Ein Schutz (`echoWrites`, max. 5 Schreibvorgänge in 2 Sekunden) verhindert Endlosschleifen.

---

## Geschützte Aufgabendialoge (Stufe 0)

Beim Öffnen merkt sich `#taskDialog` den Ausgangszustand (`ui.dialogBase`).
- **Woanders geändert (andere Felder):** Beim Speichern werden die fremden Änderungen übernommen und nur die im Dialog editierten Felder geschrieben.
- **Dasselbe Feld beidseitig geändert:** Der Dialog speichert nicht blind, sondern zeigt pro Konfliktfeld die Wahl (*Deine Eingabe* / *Anderer Tab*) oder *Aktuelle Version laden*.
- **Woanders gelöscht:** Die Aufgabe wird **nie** still neu angelegt; der Dialog bietet *Verwerfen* oder ausdrücklich *Wiederherstellen und speichern* (setzt `restoredAt` inklusive zugehöriger Sessions).

---

## Gemeinsamer Speicher (`js/shared-store.js`) & Backups

- **Abruf:** Beim Start, alle 4 Sekunden bei sichtbarem Tab (`If-None-Match` → `304`) sowie bei `focus` / `visibilitychange`.
- **Schreiben:** Nach Mutationen leicht gebündelt (~0,4 s) per `PUT /api/state` mit `If-Match`. Bei `412` erfolgt automatisch *Merge → erneutes Schreiben* (bis zu 4 Versuche).
- **Beispielwoche:** Ein frischer Browser mit unberührter Beispielwoche (`isDemo: true`) übernimmt die gemeinsame Datei, statt die Demo hineinzumischen.
- **Atomisches Schreiben & Backups (`serve.ps1`):** Schreibvorgänge gehen über `state.json.tmp` und `File.Replace`. Vor dem Überschreiben legt der Server höchstens alle 10 Minuten ein Backup unter `%LOCALAPPDATA%\woche\backups\` an (Rotation auf die letzten 30 Dateien). Eine beschädigte `state.json` wird vor dem Ersetzen immer gesichert.

---

## Handyzugriff

Die Desktop-App startet den HTTP-Dienst erst nach Auswahl von **QR-Code anzeigen**. `src-tauri/src/phone.rs` liefert die eingebetteten Dateien `phone.html` und `phone.js`. Die Sitzung ist auf 60 Minuten begrenzt und an die erste autorisierte IP-Adresse gebunden. Der Browser entfernt das QR-Fragment aus der Adresszeile. Der Dienst arbeitet über unverschlüsseltes HTTP im vertrauenswürdigen lokalen Netz. Die App richtet keine Firewallregel ein.

Über einen Tauri-IPC-Kanal prüft `src/app/30-handysitzung.js` Lese- und Änderungsanfragen. Bei der Bearbeitung schickt das Handy den ursprünglichen Stand und die neuen Feldwerte. Nach `syncSharedNow()` behält der Desktop zwischenzeitliche Änderungen anderer Felder bei und meldet gleichzeitige abweichende Änderungen desselben Felds an das Handy zurück. Gelöschte oder bereits abgeschlossene Aufgaben stehen nicht mehr zur Bearbeitung. Eine wiederholte Übermittlung derselben Änderungs-ID erzeugt in der Sitzung kein Duplikat.

Die Bestätigung erfolgt erst nach dem Abgleich mit dem gemeinsamen Speicher. Der Handybrowser führt keinen unabhängigen Offline-Plan und erhält keine Zeitbuchungen, Timer, Backups oder Tombstones. Die [Schnittstellen und Speicherverträge](vertraege.md#persistenz-und-synchronisierung) beschreiben die Grenzen der Freigabe.

## Bewusste Architekturgrenzen

- **Unabhängige Installationen** gleichen ihre Daten weiterhin über Export und Import ab. Der temporäre Handyzugriff bearbeitet den Plan des laufenden PCs. *(Stufe 3 – geräteübergreifende Cloud-Synchronisierung – ist bewusst nicht umgesetzt; fehlende Zeitstempel zählen beim Import als `0`, d. h. älter als jede echte Änderung, und gelöschte Datensätze siegen immer außer bei explizitem `restoredAt > deletedAt`.)*
- **Top-Level-Felder außerhalb `COLLECTIONS`:** Neue fachliche Daten sollten als skalare Felder an bestehenden Records (`tasks`, `sessions`, `ideas`) oder abgeleitet umgesetzt werden; unregistrierte Top-Level-Listen werden von `mergeStates` nicht recordweise zusammengeführt.

---

**Weiterlesen:** [Lokale Server-API (`serve.ps1`)](api-reference.md)
