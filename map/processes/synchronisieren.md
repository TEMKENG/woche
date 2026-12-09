---
type: process
status: verified
consumes: [../objects/core/gemeinsames-dokument.md, ../objects/core/store.md]
produces: [../objects/core/gemeinsames-dokument.md]
---
# Synchronisieren — gemeinsames Dokument abgleichen

Der Controller gleicht lokale und entfernte Änderungen über einen ETag-geschützten Store ab.

## Input → Movement → Output

Eingabe sind lokaler Fachzustand und Store-Snapshot. Änderungen werden zusammengeführt und bei Konflikt erneut versucht. Ergebnis ist ein abgeglichener gemeinsamer Zustand; Gerätefelder bleiben lokal.

## Why this shape

Blindes Überschreiben würde konkurrierende Änderungen und Löschungen verlieren.

## Steps

1. Lokalen Zustand speichern und Änderungen stempeln: `src/app/01-zustand-speicher-kern.js:599` (`saveState`), `js/sync-merge.js:195` (`stampChanges`).
2. Zusammenführen, lokale Gerätewerte behalten: `js/sync-merge.js:362` (`mergeStates`), `js/sync-merge.js:440` (`result.activeTimer`).
3. Über `state_push` oder HTTP mit `If-Match` übertragen: `js/shared-store.js:86` (`invoke("state_push"`), `js/shared-store.js:95` (`"If-Match"`); Konfliktbehandlung: `src/app/02-shared-local-file.js:7` (`A 412 means someone else wrote first`).

Verifiziert: 2026-12-06, Branch `docs/icm-system-map`, Codebasis `b44f56d`.

## If you change this

- **Hits:** [Dokument](../objects/core/gemeinsames-dokument.md), [Store](../objects/core/store.md), Sync- und Adaptertests.
- **Does not hit:** [Gerätetimer](../objects/core/geraet.md) wird nicht Teil des Shared-Dokuments.

## Surfaces

| Surface | Rolle |
|---|---|
| Controller | koordiniert Speichern, Merge und Retry |
| HTTP/Tauri | transportiert und speichert |

## See

- Objects: [Dokument](../objects/core/gemeinsames-dokument.md), [Store](../objects/core/store.md)
- Source: [app.js](../../js/app.js)
