# src — Quellteile von Controller und Styles pflegen

## Inputs
- Working (this run): nur der betroffene Teil in `app/` oder `styles/`.
- Reference (nur bei Bedarf): `INDEX.md` (Symbol → Teil), `../agent.md` (Aufgaben-Router), `../docs/developer/vertraege.md` bei Zustand/Sync/Dialogen.

Nie `../js/app.js` oder `../styles.css` lesen oder bearbeiten: beide sind generiert.

## Process
1. Teil über `INDEX.md` oder `grep -n` finden, nur den Bereich um den Treffer lesen.
2. Im Teil ändern. Neue Teile mit zweistelliger Nummer (Reihenfolge = Ladereihenfolge; JS-Teile teilen einen Modul-Scope, Importe nur in `app/00-kopf.js`).
3. `npm run build` schreibt `../js/app.js`, `../styles.css` und `INDEX.md`.

## Outputs
- Geänderte Teile plus neu gebaute Bündel und Index im selben Commit.

## Check
`npm run build:check` (auch Pre-Commit und CI), `npm run lint`, der Befehl aus `npm run test:affected`. Ausgeführte und ausgelassene Prüfungen berichten.
