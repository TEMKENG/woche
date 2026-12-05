# Performance-Bericht (Branch `perf/app-performance-optimization`)

> **Stand:** 2026-11-27. Gemessen auf einem Windows-11-Rechner mit Microsoft Edge 158 (Playwright), ohne CPU-Drosselung.
> Die Rohdaten liegen in `tests/reports/performance-*.json`. Die Werte sind Beobachtungen auf einem Rechner und keine CI-Schwellen.

## Messaufbau

- **Werkzeug:** [`tests/performance_benchmark.py`](https://github.com/TEMKENG/woche/blob/develop/tests/performance_benchmark.py). Es öffnet nie die echten Nutzerdaten: Der Testserver läuft mit `WOCHE_SHARED_STATE=off` und einem leeren Datenordner.
- **Datensatz:** ein Jahr Historie plus 21 Tage Planungshorizont mit festem Zufalls-Seed. Das sind **2317 Aufgaben, 2186 Zeitbuchungen und 1,2 MB** im `localStorage`, dazu eine tägliche Serie, Fristen und feste Termine.
- **Ablauf:** 7 frische Browser-Kontexte. Im letzten Kontext laufen pro Messgröße 5 Aufwärmrunden und 31 gemessene Wiederholungen (bei Speichern und Merge 15). Angegeben ist der **Median**.
- **Zwei Uhren:**
  - `--clock fixed` friert `Date` auf den 25.11.2026 ein. Das ist reproduzierbar, aber Playwrights Fake-`Date` verteuert jedes `new Date()` spürbar.
  - `--clock real` nutzt die echte Uhr und öffnet die Woche per `?week=`. Die Tabelle unten nutzt diese Variante.
- **Vergleichbarkeit:** Vorher und nachher liefen **abwechselnd** (vorher, nachher, vorher, nachher) mit demselben Skript, ohne andere Last auf dem Rechner.
  - Der Vorher-Stand wurde aus einem eigenen Git-Worktree auf `9f329dd` gemessen.
  - Ein früherer Lauf, der parallel zu einer Rust-Kompilierung lief, wurde verworfen.

## Ergebnis

Angegeben ist der Mittelwert der Mediane aus zwei Läufen mit Echtzeituhr. Die Werte mit fester Uhr stehen in `performance-before.json` / `performance-after.json` und zeigen dieselbe Tendenz.

| Messgröße | Vorher | Nachher | Veränderung |
|---|---:|---:|---:|
| Initiale Ladezeit (Modul geladen, erster Render fertig) | 988 ms | 904 ms | −8 % |
| First Contentful Paint | 501 ms | 467 ms | −7 % |
| `renderAll()`, Tagesansicht aktiv | 30,6 ms | 5,9 ms | **−81 %** |
| Tagesansicht (`renderAll`, Tag aktiv, Benchmark-Schleife) | 35,9 ms | 6,4 ms | **−82 %** |
| Wochenansicht (`renderAll`, Woche aktiv) | 47,9 ms | 34,8 ms | −27 % |
| Kalender / Rückblick / Ideen aktiv | 31,6 / 31,7 / 23,2 ms | 6,6 / 6,0 / 4,1 ms | −79 bis −82 % |
| Fokusmodus (laufender Timer, `renderAll`) | 36,5 ms | 5,9 ms | **−84 %** |
| `buildPlanningContext()` | 7,6 ms | 3,0 ms | −61 % |
| Kalibrierung / Tageskapazität | 4,1 / 2,4 ms | 2,1 / 0,6 ms | −49 % / −75 % |
| Wochen-Wetter (`currentForecast`, 400× Monte-Carlo) | 8,9 ms | 5,1 ms | −43 % |
| Kipppunkt-Modell | 9,1 ms | 3,8 ms | −58 % |
| Speichern (`saveState`, ohne Push) | 42,8 ms | 30,7 ms | −28 % |
| `stampChanges` ohne Änderung | 27,8 ms | 10,8 ms | −61 % |
| 4-s-Abgleich bei unveränderter Datei (304) | 52 ms | 3 ms | **−94 %** |
| Ansichtswechsel Tag → Woche → Tag | 41,6 ms | 41,8 ms | ± 0 |
| `mergeStates` (Zustand mit sich selbst) | 53,7 ms | 49,9 ms | −7 % (im Rauschen) |
| JS-Heap nach GC | 6,58 MB | 6,54 MB | −0,6 % |

**Alle Zeilen sind mit dem 1-Jahres-Datenbestand gemessen.**

**Abhaken einer Aufgabe:** Speichern plus Render kostete vorher rund 73 ms und jetzt rund 37 ms, in der Tagesansicht also etwa die Hälfte. Der Wert ist aus den beiden Teilmessungen addiert und nicht als eigener Ablauf gemessen.

**Lesehinweise:**
- Die Zeile „4-s-Abgleich“ vergleicht den alten Algorithmus (kanonischer Fingerabdruck beider Seiten) mit dem neuen (Textvergleich). Beide Varianten sind im Benchmark nachgebaut. Der Ersatz passiert in `holdsUnsentChanges()`.
- Der Ansichtswechsel wird nicht schneller. Er wird von dem Layout dominiert, das `window.scrollTo` für die neu sichtbare Ansicht erzwingt. Wichtig ist, dass er trotz des Renderns nur der aktiven Ansicht nicht langsamer wird (siehe Generationszähler).
- `mergeStates` profitiert nur vom `===`-Kurzschluss. Der Unterschied liegt im Rauschen. Der Merge selbst wurde bewusst nicht umgebaut (Konvergenzregeln).

## Engpässe und Maßnahmen

| # | Befund (gemessen, Agent 4) | Maßnahme | Wirkung |
|---|---|---|---|
| 1 | `renderAll()` zeichnete immer Tag, Woche (mit rund 1000 Board-Knoten), Wochen-Wetter und Rückblick, auch wenn sie ausgeblendet waren. In der Tagesansicht gingen rund 22 von 42 ms in unsichtbare Ansichten. | `renderViewContent(view)` zeichnet nur die aktive Ansicht. `applyView()` zeichnet eine Ansicht beim Einblenden, aber nur, wenn sie nicht schon aus dem letzten Render-Durchlauf stammt (`ui.renderGeneration` / `ui.drawnGeneration`). Für Tests gibt es `renderAll({ allViews: true })`. | Render −80 % in allen Ansichten außer der Woche |
| 2 | `renderBoard` las und schrieb `scrollLeft` und erzwang dadurch ein synchrones Layout, auch für das unsichtbare Board. | Nur bei sichtbarer Woche lesen und schreiben. | Weniger erzwungene Layouts |
| 3 | `completedEntries()` lief pro Planungskontext zweimal (Kalibrierung und Kapazität). `isISODate` baute pro Datum zwei `Date`-Objekte und war mit 8,9 % Self-Time der größte Self-Hotspot. | Einträge werden einmal gesammelt und durchgereicht (`buildCalibration(tasks, entries)`, `dailyCapacity(…, entries)`). `isISODate` prüft rein arithmetisch, auch Jahre < 100 bleiben wie bisher ungültig. | Planungskontext −61 % |
| 4 | `stampChanges` verglich bei jedem Speichern jedes Feld jedes Datensatzes über zwei `stableStringify`. `baseline = clone(state)` serialisierte den ganzen Zustand ein zweites Mal. | `same()` mit `===`-Kurzschluss. Pro Datensatz beweist ein gleicher `JSON.stringify` mit identischer Schlüsselreihenfolge „unverändert“, sonst greift der unveränderte Feld-für-Feld-Pfad. Die Baseline entsteht aus dem eben geschriebenen Text (`JSON.parse(raw)`). | `saveState` −28 %, `stampChanges` −61 % |
| 5 | Der 4-s-Poll berechnete bei unveränderter Datei (304) zwei kanonische Fingerabdrücke über 1,2 MB, etwa alle 4 s ein Long Task von 55 bis 87 ms. | `holdsUnsentChanges()` vergleicht zuerst den Klartext des zuletzt synchronisierten Dokuments (`sharedSync.baseRaw`). Nur wenn er abweicht, läuft die kanonische Prüfung, und deren Ergebnis „gleich“ wird gemerkt. | −94 % pro Poll |
| 6 | Beim Start renderte `applyView()` die Tagesansicht vor `renderAll()` ein zweites Mal, inklusive Planungskontext und Weichenstellungs-Kalibrierung. | Neues `showView()` beim Init (nur Sichtbarkeit, Tabs, Titel), danach ein einziger `renderAll()`. | Start −8 %, FCP −7 % |

## Was bewusst unverändert blieb

- **Fachformeln:** Zeitfaktor, P75-Kapazität, der Seed des Monte-Carlo und Kipppunkt sind unverändert. Die gesamte Testsuite inklusive `test_insights.py`, `test_deadline.py` und `test_plan_impact.py` ist grün.
- **Speicherfolge:** `stampChanges` → `settleTombstones` → erneutes Lesen und Mergen → Schreiben bleibt in dieser Reihenfolge. Es gibt keinen Debounce beim Speichern.
- **Merge-Konvergenz:** `stableStringify` und die Gleichstand-Regel (`newerSide`) bleiben unverändert. Die Schnellpfade beweisen nur Gleichheit und lassen jede Abweichung auf dem alten Weg laufen.
- **„Rendern speichert nie“** gilt weiter.

## Offene Potenziale (gemessen, nicht umgesetzt)

- **Übernahme einer fremden Änderung (`adoptSharedDoc`): rund 720 ms Long Task** bei 1,2 MB, mit zweimal `stampChanges`, Merge, Clone und Fingerabdruck. Das braucht einen zentralen Revisionszähler, siehe Vorschlag von Agent 5 in [feature-ideas.md](../feature-ideas.md).
- **Wochen-Board:** rund 1000 Knoten pro Render. Ein Diff pro Tagesspalte würde helfen, erfordert aber Änderungen an Drag & Drop und Fokus-Wiederherstellung.
- **Datenwachstum:** rund 1,2 MB `localStorage` pro Jahr bei sehr aktiver Nutzung. Archivierung alter Wochen ist ein eigenes Thema (Quote, Rückwärtskompatibilität).

## Reproduzieren

```bash
python tests/performance_benchmark.py before --clock real   # auf dem Ausgangsstand
python tests/performance_benchmark.py after  --clock real   # auf dem neuen Stand
```

Vorher und nachher auf demselben Rechner abwechselnd laufen lassen und keine parallele Last (Builds, Indexer) zulassen.
