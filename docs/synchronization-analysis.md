# Synchronisierung: Analyse und Empfehlung

> **Stand der Analyse:** 2026-11-23, Codebasis `develop` (`e385247`) plus der PR-Stapel dieses Projekts (Weichenstellung, Fokus nur heute, Suche, Ideen-Inbox, Fristen). Die Ideen-Inbox ergänzt `state.ideas`, die Fristen `task.deadline`. Beide werden wie alle anderen Daten über den gemeinsamen Schlüssel `woche.tracker.v1` gespeichert und unterliegen denselben Regeln. **Zweck:** Entscheidungsgrundlage für eine mögliche spätere Umsetzung. **Umfang:** nur Analyse. In diesem Projekt wurde **keine** Synchronisierungsinfrastruktur gebaut und nichts an Server oder Speicherformat geändert. Einzige Ausnahme ist ein Fehler aus Abschnitt 3.1, den der Branch `fix/focus-mode-today-only` behebt, weil er den Fokusmodus direkt betrifft: Die App speicherte beim Rendern.
>
> **Methode:** Agent 3 (Software Architect & Data Engineer) hat den Code gelesen, Agent 5 (Critical Reviewer) hat die Kernaussagen stichprobenartig gegengeprüft. Ich habe die wichtigsten Stellen danach selbst verifiziert: `saveState`, den `storage`-Handler, `saveTaskFromForm`, `serve.ps1`. Funktionsnamen statt Zeilennummern, weil sich Zeilen mit jedem PR verschieben. **Ausgeführt** wurde ein Mehr-Tab-Szenario (T6, siehe unten). Wo ein Verhalten nur aus dem Code abgeleitet ist, steht *abgeleitet*.

---

## Umsetzungsstand (2026-11-23, zweiter Teil)

Die Empfehlung ist bis einschließlich **Stufe 2** umgesetzt. Diese Datei bleibt die Entscheidungsgrundlage, die Abschnitte 1 bis 5 beschreiben den Stand *vor* der Umsetzung. Die Befunde T1 bis T7 sind dort als Ist-Zustand stehen geblieben.

| Stufe | Branch / Modul | Stand |
|---|---|---|
| 0: Dialoge absichern, Rückgängig über IDs, Schreiben koordinieren | `fix/task-dialog-concurrency` (`js/app.js`) | **umgesetzt.** T1–T4 und B16 behoben und getestet (`tests/test_dialog_concurrency.py`). Warnung bei Ausweich-Port (B12) nicht gebaut: Die gemeinsame Datei macht die Daten vom Port unabhängig. |
| 1: Revisionen und Merge | `feat/revision-based-merge` (`js/sync-merge.js`) | **umgesetzt.** Zeitstempel je Feld und je Serientermin, Grabsteine (90 Tage), feldbasierter Merge, unbekannte Felder bleiben erhalten, Import mit *Zusammenführen*, Timer und Fokus gerätelokal (`woche.device.v1`). |
| 2: lokale Datei über `serve.ps1` | `feat/local-shared-state-api` (`serve.ps1`, `js/shared-store.js`) | **umgesetzt.** `GET/PUT /api/state` mit ETag/If-Match, `412` → zusammenführen → erneut schreiben, atomisches Schreiben, Sicherungen mit Wiederherstellung, Validierung, Längenlimit, Origin-, Host- und Header-Prüfung. |
| 3: mehrere Geräte | – | nicht umgesetzt, nur bei echtem Bedarf (siehe 5). |

**Bewusste Abweichungen von der Empfehlung**

- **Fehlende Zeitstempel = 0, nicht Ladezeitpunkt.** Abschnitt 5 schlug „fehlende Zeitstempel = Ladezeitpunkt“ vor. Dann hielte aber jeder Browser beim ersten Laden seine eigene Kopie für die neueste. 0 bedeutet „älter als jede echte Änderung“: Beim Umstieg entsteht kein Scheinkonflikt, und jede echte Änderung gewinnt.
- **Kein Web Lock.** Statt „lesen → zusammenführen → schreiben“ in einem Web Lock (asynchron, hätte alle 31 synchronen Aufrufer von `saveState` verändert) ist der Merge **konvergent**. `saveState` liest unmittelbar vor dem Schreiben neu. Verliert ein Tab trotzdem ein Rennen (T7), bemerkt er das am `storage`-Ereignis des anderen, führt zusammen und schreibt genau einmal zurück. Ein Zähler begrenzt das auf 5 Schreibvorgänge in 2 Sekunden. `tests/test_sync_merge.py` misst, dass zwei Tabs nach gleichzeitigen Änderungen zur Ruhe kommen.
- **Gleichzeitig dasselbe Feld außerhalb des Dialogs:** Der neuere Stempel gewinnt, die andere Seite bekommt einen Hinweis. Ein Rückgängig für die verworfene Fassung gibt es nicht. Im Aufgabendialog entscheidet dagegen der Nutzer je Feld.
- **Gelöscht gegen geändert:** Automatisch gewinnt immer die Löschung, nie die Wiederbelebung. Wer seine Änderung behalten will, wählt ausdrücklich *Wiederherstellen*, im Dialog oder im Hinweis. Das setzt `meta.restoredAt`, das den Grabstein überall schlägt.
- **Sicherheitsmodell der API:** Geschützt wird gegen Webseiten (CSRF, DNS-Rebinding: eigener Header, der einen CORS-Preflight erzwingt, Origin- und Host-Prüfung), nicht gegen Programme unter demselben Windows-Konto. Die könnten die Datei ohnehin direkt lesen und schreiben.
- **Firefox:** Die Mehrbrowser-Tests laufen mit Edge und Chrome, weil für Playwright hier kein Firefox installiert ist. Die App nutzt nur Standard-APIs.

---

## Kurzfassung

| Szenario | Gemeinsame Daten? | Wann sichtbar? | Größtes Risiko heute |
|---|---|---|---|
| Mehrere Tabs, gleicher Browser und gleiches Profil | **Ja**, ein `localStorage` je Origin | sofort, über das `storage`-Ereignis | Ein offener Aufgabendialog überschreibt Änderungen des anderen Tabs oder legt eine dort gelöschte Aufgabe neu an |
| Chrome und Firefox auf demselben Rechner | **Nein** | nie | Export/Import *ersetzt* den Zielstand, Arbeit im Zielbrowser geht verloren |
| Zwei Browserprofile | **Nein** | nie | wie oben |
| Zwei Geräte | **Nein** | nie | wie oben. Der Server ist absichtlich nur lokal erreichbar |

**Empfehlung:** Erst härten (Stufe 0, ca. 1–2 PT). Dann Revisionen pro Datensatz mit Merge (Stufe 1, 3–5 PT). Danach optional eine lokale Datei als Speicher über `serve.ps1` (Stufe 2, 3–4 PT). Diese Stufe löst Browserwechsel, Profile und das Port-Problem B12 auf einmal, ohne Cloud. Ein eigenes Backend mit Konto lohnt sich erst, wenn das Handy wirklich mitplanen soll. CRDT-Bibliotheken sind für eine Person überdimensioniert.

---

## 1. Wo und wie Daten heute gespeichert werden

### 1.1 Speicherorte

| Ebene | Befund |
|---|---|
| **In-Memory** | Ein einziges globales Objekt `state` (`app.js`, `let state = loadState()`). Abgeleitete Indizes (`tasksByDate`, Kategorien, Wochen) baut `prepareTaskIndex` bei jedem `renderAll()` neu. Flüchtiger UI-Zustand (`ui.editingId`, offene Dialoge, Rückgängig-Puffer) liegt im Objekt `ui` und wird nie gespeichert. |
| **localStorage** | 7 Schlüssel, alle Klartext-JSON. Siehe 1.2. |
| **sessionStorage, IndexedDB, Cookies, Service Worker, Cache API** | **Nicht verwendet.** Der einzige Netzwerkaufruf der App ist `POST /__shutdown`. |
| **Server (`serve.ps1`)** | **Keine Datenhaltung.** Er liefert eine Whitelist statischer Dateien per GET/HEAD aus, beantwortet `/__health` und das abgesicherte `POST /__shutdown`. Request-Bodies liest er nicht. Er bindet nur an `127.0.0.1` und lehnt fremde `Host`-Header mit 421 ab. |
| **Export/Import** | Eine JSON-Datei, die der Nutzer selbst ablegt. Der Import **ersetzt** den gesamten Bestand nach einer Vorschau. Ein Zusammenführen gibt es nicht. |

### 1.2 localStorage-Schlüssel

| Schlüssel | Inhalt | Im `storage`-Sync? |
|---|---|---|
| `woche.tracker.v1` | **Gesamter Datenbestand**: `version`, `tasks`, `sessions`, `ideas`, `focusTaskId`, `activeTimer`, `isDemo` | ja |
| `woche.view.v1` | zuletzt gewählte Ansicht | nein (pro Tab) |
| `woche.calendar.mode.v1` | Kalendermodus Tag/Woche/Monat | nein |
| `woche.dayframe.v1` | Tagesrahmen des Lückenlotsen | nein |
| `woche.theme.v1` | Darstellung Hell/Dunkel/System | nein |
| `woche.backup.exportedAt.v1`, `woche.backup.reminderAt.v1` | Backup-Erinnerung | nein |

### 1.3 Wie geschrieben und gelesen wird

- `saveState()` schreibt **immer den vollständigen Zustand** (`JSON.stringify(state)`). Vorher liest es nicht neu. Es gibt **keine Revision, kein `updatedAt`, keine Sperre**. Im Code gibt es 31 Aufrufer.
- `loadState()` liest einmal beim Start. `normalizeState()` prüft jedes Feld und **verwirft unbekannte Felder**, auch unbekannte Listen auf oberster Ebene. Der Import akzeptiert nur `version: 1`.
- Löschungen entfernen Datensätze physisch. Es gibt **keine Grabsteine** (Tombstones), also keine Spur, *dass* etwas gelöscht wurde.
- `activeTimer` (laufender Timer) und `focusTaskId` stehen im fachlichen Zustand, obwohl sie eigentlich gerätelokale Laufzustände sind.

---

## 2. Aktuelles Verhalten je Szenario

### 2.1 Mehrere Tabs im selben Browser und Profil

**Mechanismus.** Jeder Tab hält eine eigene Kopie von `state` im Speicher. Schreibt Tab B, feuert der Browser in allen *anderen* Tabs desselben Origins das `storage`-Ereignis. Der Handler in `app.js`:

```js
window.addEventListener("storage", (event) => {
  if (event.key !== STORAGE_KEY || !event.newValue) return;
  state = normalizeState(JSON.parse(event.newValue));
  renderAll();
  showToast("Daten aus einem anderen Tab aktualisiert.");
});
```

**Was gut funktioniert**

- Änderungen sind in den anderen Tabs **praktisch sofort** sichtbar, auch in Hintergrund-Tabs.
- Ein laufender Timer erscheint in allen Tabs, weil `activeTimer` Teil des Zustands ist. Er lässt sich überall stoppen.
- Angefangene Eingaben in der Schnellzeile und in Formularen bleiben stehen, weil sie nur im DOM liegen und `renderAll()` sie nicht anfasst.

**Wo Daten verloren gehen oder falsch entstehen können**

| # | Situation | Ergebnis | Beleg |
|---|---|---|---|
| T1 | Tab A hat den **Aufgabendialog offen**, Tab B ändert dieselbe Aufgabe (z. B. den Titel oder den Tag), dann speichert A | A überschreibt mit `Object.assign` **alle Formularfelder** (Titel, Notiz, Tag, Kategorie, Priorität, Schätzung, Uhrzeit, Wiederholung). Die Änderung aus B ist weg (Lost Update). `done` und Buchungen bleiben erhalten. | `saveTaskFromForm` |
| T2 | Tab B **löscht** die Aufgabe, deren Dialog in A offen ist, dann speichert A | `taskById` liefert `null`, und der Code legt eine **neue Aufgabe mit neuer ID** an. Die gelöschte Aufgabe ist ohne ihre Buchungen „wieder da“. | `saveTaskFromForm`, Zweig `else` |
| T3 | Wie T2, aber A klickt im Dialog auf *Löschen* | Bricht stumm ab | `deleteEditingTask` |
| T4 | Tab A bietet nach *Loslassen* „Rückgängig“ an, während B die Aufgabe ändert | Rückgängig setzt das **alte** Objekt wieder ein | `letGoTask` |
| T5 | Beide Tabs stoppen den Timer fast gleichzeitig | Der letzte Schreiber gewinnt. Doppelte Buchungen sind unwahrscheinlich, aber nicht ausgeschlossen (*abgeleitet*) | `stopTimer`, `createTimerEntries` |
| T6 | Tab A und Tab B zeigen **verschiedene Wochen** | Bis `develop` hat `renderFocus()` beim Rendern einen neuen `focusTaskId` gewählt und **gespeichert**. Jeder Tab löst damit im anderen ein `storage`-Ereignis aus, das wieder rendert und wieder speichert: ein Hin und Her ohne Ende. **Nachgewiesen** mit `tests/test_focus_today.py::test_two_tabs_on_different_weeks_do_not_write_back_and_forth`: Mit dem `app.js` aus `develop` schrieb *ein* Tab nach einem einzigen Start und Stopp des Timers in gut einer Sekunde **169-mal** den kompletten Bestand. Schon in einem Tab änderte das bloße Blättern den gespeicherten Fokus. **Behoben in `fix/focus-mode-today-only`:** Der Fokus wird beim Rendern nur noch abgeleitet, nie gespeichert. Der Test zählt jetzt genau die 2 echten Schreibvorgänge. | `renderFocus` |
| T7 | Zwischen `setItem` in B und dem Ereignis in A speichert A | Der ältere Gesamtstand überschreibt den neueren. Das Zeitfenster liegt im Millisekundenbereich und ist selten. | `saveState` |

Theme, Ansicht, Kalendermodus und Tagesrahmen werden bewusst **nicht** zwischen Tabs abgeglichen. Jeder Tab behält seine Ansicht.

### 2.2 Chrome und Firefox auf demselben Rechner

Jeder Browser hat seinen **eigenen** `localStorage`. Daten teilen sie nicht, und keine Änderung wird je im anderen Browser sichtbar. Beim Start zeigt der zweite Browser die Beispielwoche.

Der einzige Weg von einem Browser zum anderen ist **Export → Import**. Der Import ersetzt den Zielstand vollständig. Alles, was im Zielbrowser seit dem letzten Abgleich passiert ist, geht verloren. Einen Hinweis oder einen Konfliktvergleich gibt es nicht.

### 2.3 Zwei Browserprofile

Wie 2.2: Jedes Profil hat einen eigenen Speicher, auch bei identischer Adresse `http://127.0.0.1:4173`.

### 2.4 Zwei Geräte

Wie 2.2. Zusätzlich ist der Server **absichtlich** nicht im Netz erreichbar: Er bindet an Loopback und prüft den `Host`-Header. Ein Handy im WLAN kommt nicht an die App.

### 2.5 Ein Sonderfall: Daten hängen am Port (Origin)

Der Browser trennt Speicher nach *Origin* (Schema + Host + Port):

- `http://127.0.0.1:4173` ist die Heimat der Daten.
- `http://localhost:4173` lehnt der Server mit 421 ab. Ein zweiter, versehentlicher Origin entsteht so nicht. Das ist gut.
- **Port-Ausweichen (B12):** Ist 4173 belegt, startet `serve.ps1` auf 4174 usw. Das ist ein **neuer Origin mit leerem Speicher**, und die App zeigt die Beispielwoche. Gewarnt wird nur in der Konsole. Zusätzlich prüft `Test-ExistingWocheServer` nur den Basisport, ein zweiter Start kann also einen dritten Origin erzeugen.
- `index.html` per `file://` ist ein weiterer Origin. In Chrome laden ES-Module dort ohnehin nicht.

Die Daten sind in diesen Fällen nicht kaputt, sie sind nur **unsichtbar**, bis die App wieder über 4173 läuft.

---

## 3. Einschränkungen heute (zusammengefasst)

1. Nur ein Browser und ein Profil auf einem Gerät teilen Daten.
2. Zwischen Tabs gibt es **keinen Merge**, nur „ganzen Zustand ersetzen“. Offene Dialoge und Rückgängig-Puffer arbeiten mit veralteten Daten (T1–T4).
3. Es gibt keine Revisionen, Zeitstempel je Datensatz oder Grabsteine. Ein späterer Merge hat also nichts, woran er erkennen kann, was neuer ist oder was gelöscht wurde.
4. Der Import ersetzt alles und kann nicht zusammenführen.
5. Das Schema verwirft unbekannte Felder: Ein älterer Tab oder ein Rollback löscht neue Felder beim nächsten Speichern.
6. `activeTimer` und `focusTaskId` sind gerätelokal, liegen aber im gemeinsamen Zustand.
7. Origin-Bindung (B12) und das 5-MB-Kontingent von `localStorage` sind Obergrenzen. Bei der Messung in `tests/reports/perf.json` ergaben etwa 1900 Aufgaben und 1400 Sessions rund 0,6 MB. Hochgerechnet wird das Kontingent etwa im dritten Nutzungsjahr knapp (*Schätzung von Agent 3*).

---

## 4. Optionen

Aufwand in Personentagen (PT) für jemanden, der den Code kennt, inklusive Tests.

### A. Tabs härten (storage-Ereignis, BroadcastChannel)

- **Inhalt:**
  - Beim Rendern nicht speichern (erledigt).
  - Der Dialog merkt sich beim Öffnen den Stand der Aufgabe. Wurde sie inzwischen geändert oder gelöscht, zeigt er einen Hinweis („in einem anderen Tab geändert: übernehmen / meine Version behalten“) und legt **keine** gelöschte Aufgabe neu an.
  - Rückgängig arbeitet über IDs statt über alte Objekte.
- **BroadcastChannel:** bringt gegenüber `storage` kaum etwas, weil Reichweite und Origin gleich sind. Nützlich ist er nur für flüchtige Meldungen wie „Timer läuft in einem anderen Tab“.
- **Bewertung:** 1–2 PT · 0 € Betrieb · niedrige Komplexität · hilft nur innerhalb eines Browsers.

### B. Web Locks

- **Inhalt:** `navigator.locks.request("woche-state", …)` serialisiert „lesen → ändern → schreiben“ über Tabs hinweg. Löst T7, aber nicht T1–T4. Sinnvoll erst zusammen mit „vor dem Schreiben neu lesen“ (C).
- **Bewertung:** +0,5–1 PT · 0 € · niedrig.

### C. Revisionen pro Datensatz und Merge

- **Inhalt:**
  - Jede Aufgabe, jede Session und jeder Serientermin bekommt `updatedAt` (und optional `rev`).
  - Löschungen hinterlassen Grabsteine `{ id, deletedAt }`, die nach etwa 90 Tagen ablaufen.
  - `saveState` wird zu „neu lesen → je Datensatz zusammenführen → schreiben“, innerhalb eines Web Locks.
  - `normalizeState` muss die neuen Felder erhalten **und** künftig unbekannte Felder durchreichen.
  - Der Import kann dann **zusammenführen** statt ersetzen.
- **Konfliktregeln, passend zu den Daten von `woche.`:**
  - **Sessions** sind fachlich ein Anhänge-Protokoll: Vereinigung über die ID, Löschung über Grabstein. Ein echter Konflikt ist fast ausgeschlossen.
  - **Aufgaben:** Merge **pro Feld** mit Feld-Zeitstempeln. Ändert A den Titel und B den Tag, bleiben beide Änderungen erhalten. Nur wenn *dasselbe Feld* auf beiden Seiten geändert wurde, gewinnt der neuere Stand, und die App zeigt einen Hinweis mit dem verworfenen Wert und *Rückgängig*. Kein blindes Last-Write-Wins auf ganze Datensätze.
  - **Löschen gegen Ändern:** Die Änderung nach der Löschung gewinnt nicht automatisch. Die App fragt einmal nach („In einem anderen Fenster gelöscht, hier geändert: wiederherstellen?“), weil beide Richtungen Datenverlust bedeuten können.
  - **Serien:** Merge pro Termin (`occurrences[key]`). Regeländerungen an der Serie zählen als ein Feld.
  - **`done`/`completedAt`:** Der frühere Abschluss bleibt bestehen, „wieder geöffnet“ ist eine bewusste, neuere Änderung.
  - **`activeTimer`/`focusTaskId`:** raus aus dem gemeinsamen Dokument in einen gerätelokalen Schlüssel oder mit `deviceId` führen. Sonst stoppt Gerät B den Timer von Gerät A.
- **Bewertung:** 3–5 PT · 0 € · mittlere Komplexität · hohe Zuverlässigkeit bei guter Testabdeckung. **Das ist die Grundlage für alle weiteren Optionen.**

### D. Lokale Datei als Speicher über `serve.ps1`

- **Inhalt:**
  - `GET /api/state` und `PUT /api/state` lesen bzw. schreiben `%LOCALAPPDATA%\woche\state.json`, mit `ETag`/`If-Match`. Geschrieben wird atomar über `.tmp` + Umbenennen, dazu kommen einige rotierende Sicherungen.
  - Bei `412 Precondition Failed`: neu laden, nach C zusammenführen, erneut schreiben.
  - `localStorage` bleibt Offline-Cache und Rückfallebene.
  - Der Server muss dafür Request-Bodies lesen (Längenlimit), Origin und eigenen Header wie bei `/__shutdown` prüfen und die CSP beibehalten (`connect-src 'self'` erlaubt das bereits).
- **Löst:** Chrome gegen Firefox, Profile und das Port-Problem B12, weil die Daten nicht mehr am Origin hängen. Nebenbei auch B06: Beschädigte Daten werden heute ohne Sicherung überschrieben.
- **Bewertung:** 3–4 PT (+ C für saubere Konflikte) · 0 € · mittlere Komplexität · hohe Zuverlässigkeit auf einem Rechner. Der Server arbeitet single-threaded, Schreibvorgänge sind dadurch automatisch nacheinander.
- **Datenschutz:** Klartext-Datei im Benutzerprofil. Sie ist robuster als `localStorage`, das „Website-Daten löschen“ mitnimmt. Die Daten verlassen den Rechner nicht.

### E. Mehrere Geräte über einen synchronisierten Ordner (OneDrive, Syncthing), aufbauend auf D

- **Inhalt:** **Eine Datei je Gerät** (`devices/<id>.json`), keine gemeinsame Datei. Beim Lesen werden alle Gerätedateien nach den Regeln aus C zusammengeführt. Eine einzige gemeinsame Datei würde OneDrive bei gleichzeitigem Schreiben in Konfliktkopien (`state-PCNAME.json`) zerlegen.
- **Bewertung:** +2–3 PT · 0 € mit einem vorhandenen Dienst · mittlere bis hohe Komplexität · mäßige Zuverlässigkeit (Latenz im Minutenbereich, Abhängigkeit vom Sync-Client).
- **Datenschutz:** Die Daten liegen bei Microsoft, bei Syncthing bleiben sie Peer-to-Peer.
- **Einschränkung:** Nur Windows, das Handy ist nicht erreichbar.

### F. Eigenes Backend (z. B. kleiner Node- oder Go-Server mit SQLite, REST und Server-Sent Events)

- **Inhalt:**
  - Revisionen je Datensatz auf dem Server und Delta-Abgleich `?since=rev`.
  - Grabsteine und Live-Push per SSE oder WebSocket.
  - Login, TLS und Backups.
- **Bewertung:** 10–15 PT · 0–5 € im Monat (kleiner VPS) plus laufende Wartung (Updates, Zertifikate, Backups) · hohe Komplexität · hohe Zuverlässigkeit, *wenn* er betrieben wird.
- **Bringt:** echte Mehrgeräte-Nutzung inklusive Handy.
- **Datenschutz:** Die Daten verlassen den Rechner. Das widerspricht dem bisherigen Grundsatz „kein Konto, keine Cloud“ und bräuchte eine bewusste Entscheidung.

### G. CRDT-Bibliothek (Automerge, Yjs)

- **Inhalt:** automatischer Merge pro Feld mit Historie.
- **Bewertung:** 8–12 PT · 0 € · hohe Komplexität. Bricht mit „keine Abhängigkeiten, kein Build“, die Historie wächst, und Export/Import sowie Fehlersuche werden schwerer.
- **Für eine Person mit seltenen echten Gleichzeitigkeiten überdimensioniert.**

### Vergleich

Skala 1–5, 5 = günstig, also geringer Aufwand, geringe Kosten, geringe Komplexität bzw. hohe Zuverlässigkeit.

| Option | Entwicklungsaufwand | Betriebskosten | Komplexität | Zuverlässigkeit | Reichweite |
|---|---|---|---|---|---|
| A Tabs härten | 5 | 5 | 5 | 3 | Tabs |
| B Web Locks | 5 | 5 | 4 | 3 | Tabs |
| C Revisionen + Merge | 3 | 5 | 3 | 4 | Tabs, Import |
| D Lokale Datei | 3 | 5 | 3 | 5 | Browser, Profile, Port |
| E Ordner-Sync | 2 | 4 | 2 | 3 | Windows-Geräte |
| F Backend | 1 | 2 | 1 | 4 | alle Geräte inkl. Handy |
| G CRDT | 1 | 5 | 1 | 4 | je nach Transport |

---

## 5. Empfehlung

**Stufe 0: Härten (1–2 PT, sofort sinnvoll)**
1. ✅ Beim Rendern nicht speichern. Umgesetzt in `fix/focus-mode-today-only`.
2. Den Aufgabendialog gegen veraltete Daten absichern: den Stand beim Öffnen merken und beim Speichern vergleichen. Bei Änderung einen Hinweis zeigen, eine gelöschte Aufgabe **nie** neu anlegen (T1–T3).
3. Rückgängig über IDs (T4).
4. Im Browser warnen, wenn die App nicht auf Port 4173 läuft (B12). `Test-ExistingWocheServer` prüft alle Kandidatenports.
5. Ein Playwright-Test mit zwei Seiten im selben Browserkontext.

**Stufe 1: Revisionen und Merge (3–5 PT)**
Schema mit `updatedAt` je Datensatz und Feld sowie Grabsteinen. `saveState` wird zu „neu lesen → zusammenführen → schreiben“ im Web Lock. `normalizeState` reicht unbekannte Felder durch. Der Import bietet „Zusammenführen“ neben „Ersetzen“ an. `activeTimer` und `focusTaskId` werden gerätelokal.

**Stufe 2: Lokale Datei über `serve.ps1` (3–4 PT)**
Damit sind Browserwechsel, Profile und Port-Ausweichen gelöst, ohne Konto, ohne Cloud und ohne neue Laufzeit-Abhängigkeit.

**Stufe 3: optional, nur bei echtem Bedarf**
Für mehrere Windows-Geräte E (eine Datei je Gerät). Soll das Handy mitplanen, ist F der einzige saubere Weg, als bewusste Abkehr vom Grundsatz „alles lokal“.

**Nicht empfohlen:** G (CRDT) sowie Last-Write-Wins auf ganze Datensätze ohne Hinweis.

### Technische Voraussetzungen im Überblick

| Stufe | Voraussetzungen |
|---|---|
| 0 | keine |
| 1 | Schema-Erweiterung, Migration beim Laden (fehlende Zeitstempel = Ladezeitpunkt), Web Locks (alle aktuellen Browser) |
| 2 | Body-Parsing und atomisches Schreiben in PowerShell 5.1, Pfad im Benutzerprofil, Sicherheitsprüfungen wie bei `/__shutdown`, neue Tests für `test_server.py` |
| 3E | Sync-Client auf allen Geräten, Geräte-ID |
| 3F | Server, Domain/TLS, Authentifizierung, Backup-Konzept, Betriebsverantwortung |

### Risiken der Umsetzung

- **Migration:** Bestehende Daten haben keine Zeitstempel. Die erste Version muss sie beim Laden setzen, ohne Konflikte vorzutäuschen.
- **Rückwärtskompatibilität:** Ein alter Build verwirft neue Felder. Deshalb zuerst „unbekannte Felder durchreichen“ ausliefern, erst danach Felder hinzufügen.
- **Uhrzeit-Drift** zwischen Geräten verfälscht `updatedAt`. Für Stufe 3 sind ein Lamport-Zähler oder serverseitige Revisionen robuster.
- **Testaufwand:** Mehr-Tab- und Mehrgeräte-Szenarien brauchen eigene Playwright-Fixtures.
- **Größe:** Grabsteine und Zeitstempel vergrößern den Bestand. Grabsteine sollten ablaufen.
