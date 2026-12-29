# Agenten-Restrukturierungsbericht (`woche.`)

Dieser Bericht dokumentiert die gezielte Restrukturierung von `woche.` für schnelleres, tokenoptimiertes und konfliktfreies paralleles Arbeiten von Coding-Agenten.

## 1. Umgesetzte Maßnahmen

1. **Aufteilung von `src/app/23-ziele-system.js` (45.594 B → 3 fokussierte Module, max. 27.0 KB):**
   - `src/app/23a-ziele-markup.js` (26.989 B) — Ziel-Lookups, Selects, Ideen→Ziel-Konvertierung, Runway-Markup, `moveGoalToParent`, `goalRowMarkup`, `goalCardMarkup`, `renderGoals`, `selectGoal`
   - `src/app/23b-ziele-dialoge-vorrat.js` (9.985 B) — `renderGoalDialogRunway`, Vorrats-Dialog, `openGoalDialog`, `closeGoalDialog`, `saveGoalFromDialog`, `deleteGoal`
   - `src/app/23c-ziele-events.js` (9.602 B) — Event-Verdrahtung (`goalsIndex` Drag & Drop/Einklappen, `goalsList`, `goalForm`, `goalDialog`, globale Ziel-/Ideen-Klicks)
2. **Aufteilung von `src/app/01-zustand-speicher-kern.js` (31.929 B → 2 Module, max. 27.1 KB):**
   - `src/app/01a-dom-und-ui-zustand.js` (27.091 B) — Speicher-Schlüssel, `dom`-Referenzen, `ui`-Zustand, Theme-Helfer
   - `src/app/01b-speicher-und-zustand.js` (4.838 B) — `loadState`, `settleDeviceFields`, `mergeStoredState`, `writeDeviceState`, `saveState`
3. **Erweiterter Symbolindex in `scripts/build-bundles.mjs` → `src/INDEX.md`:**
   - Neue Spalte **Größe** für alle Teile unter `src/app/` und `src/styles/`.
   - Neue Tabelle **`js/` — Fachmodule** mit Zeilen, Größe und allen `export`-Symbolen.
   - Neue Tabelle **`index.html` — Sektions- & Dialog-Anker** mit exakten Zeilenbereichen (`start–end`), damit Agenten `index.html` (88.195 B) nie pauschal laden müssen.
4. **Ankerpflege in `map/`:** Veraltete Verweise auf `01-zustand-speicher-kern.js` in `map/processes/synchronisieren.md` und `map/objects/core/geraet.md` auf `01b-speicher-und-zustand.js` aktualisiert.

Die Verkettung zu `js/app.js` ist zu 100 % byte-identisch geblieben (kein Verhaltensrisiko).

## 2. Vorher/Nachher-Kennzahlen

| Kennzahl | Vorher | Nachher | Veränderung |
|---|---:|---:|---:|
| Größter Controller-Teil in `src/app/` | 45.594 B (`23-ziele-system.js`) | 27.091 B (`01a-dom-und-ui-zustand.js`) | **−40,6 %** |
| Zweitgrößter Teil in `src/app/` | 31.929 B (`01-zustand-speicher-kern.js`) | 26.989 B (`23a-ziele-markup.js`) | **−15,5 %** |
| Controller-Teile > 30 KB | 2 | 0 | **−100 %** |
| `js/`-Exporte im Index | nicht enthalten | vollständig indiziert | sofort auffindbar |
| `index.html`-Anker im Index | nicht enthalten | exakte Zeilenbereiche | kein Voll-Read nötig |

*(Token-Schätzung: ≈ Bytes / 4.)*

## 3. Szenarien-Vergleich

### Szenario A — Drag-&-Drop-Bug in der Zielliste beheben
- **Vorher:** `src/app/23-ziele-system.js` komplett lesen (**45.594 B / ~11.399 Tokens**).
- **Nachher:** `src/app/23c-ziele-events.js` lesen (**9.602 B / ~2.401 Tokens**).
- **Einsparung:** **−78,9 %** (~8.998 Tokens pro Durchgang).

### Szenario B — `saveState()` / Speicher-Migration prüfen
- **Vorher:** `src/app/01-zustand-speicher-kern.js` lesen (**31.929 B / ~7.982 Tokens**).
- **Nachher:** `src/app/01b-speicher-und-zustand.js` lesen (**4.838 B / ~1.210 Tokens**).
- **Einsparung:** **−84,8 %** (~6.773 Tokens pro Durchgang).

### Szenario C — Dialog-Struktur in `index.html` + passendes `js/`-Modul finden
- **Vorher:** `index.html` komplett oder per mehrfachem Suchen laden (**88.195 B / ~22.049 Tokens**) plus Suche in `js/`.
- **Nachher:** Blick in `src/INDEX.md` (Anker `start–end` + Exportliste) → gezielt ~60 Zeilen lesen (**~3.500 B / ~875 Tokens**).
- **Einsparung:** **~−96 %**.

### Szenario D — Drei Coding-Agenten arbeiten parallel
| Agent | Zuständigkeit | Exklusive Dateien | Konfliktrisiko |
|---|---|---|---|
| Agent 1 (Ziele-UI) | Drag & Drop / Ziel-Events | `src/app/23c-ziele-events.js`, `tests/test_goals.py` | 0 |
| Agent 2 (Vorrat / Dialog) | Ziel-Dialog & Vorrats-Allokator | `src/app/23b-ziele-dialoge-vorrat.js` | 0 |
| Agent 3 (Speicher / Sync) | Persistenz & Schema | `src/app/01b-speicher-und-zustand.js`, `js/state-model.js` | 0 |

Vor der Aufteilung hätten Agent 1 und Agent 2 dieselbe Datei (`23-ziele-system.js`) bearbeitet und Merge-Konflikte erzeugt. Jetzt sind alle drei Aufgaben sauber dateigetrennt.

## 4. Verifikation

- `npm run build && npm run build:check` → Bündel aktuell, `js/app.js` nach dem Split byte-identisch.
- `python -m pytest tests/test_goals.py -q -x` → 5 passed.
- `python -m pytest tests/test_system_map.py -q -x` → 5 passed.
- Pre-Commit-Hook (`eslint`, `secretlint`, fokussierte `pytest`-Suite) → 81 passed, 2 xfailed.
