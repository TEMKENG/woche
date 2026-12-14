---
type: object
cluster: core
universe: live
status: verified
entity: js/sync-merge.js
---
# Gerät — lokaler Timer und Fokus

`activeTimer` und `focusTaskId` gehören zum Gerät, obwohl der Controller sie zusammen mit dem Fachzustand verwendet.

## Why this shape

Ein laufender Timer auf einem Gerät darf nicht durch ein anderes Gerät überschrieben werden.

## Shape

- Gerätedaten werden lokal serialisiert: `src/app/01-zustand-speicher-kern.js:588` (`activeTimer: state.activeTimer || null`); Merge behält lokale Werte: `js/sync-merge.js:362` (`mergeStates`), `js/sync-merge.js:440` (`result.activeTimer = local.activeTimer`).
- Shared-Dokument entfernt die Gerätefelder: `js/sync-merge.js:490` (`DEVICE_FIELDS`).
- Verifiziert: 2026-12-06, Branch `docs/icm-system-map`, Codebasis `b44f56d`.

## Connected to

- **owns:** aktiven Timer und Fokus-ID.
- **owned-by:** lokaler Controller.
- **joins:** [gemeinsames Dokument](gemeinsames-dokument.md) für Aufgabenreferenzen.
- **looks-like-but-is-not:** abgeschlossene Zeitbuchungen in `sessions`.

## If you change this

- **Hits:** lokales Speichern/Laden, Merge-Abgrenzung, Timer- und Tageswechseltests.
- **Does not hit:** laufender Timer wird nicht im gemeinsamen [Store](store.md) geführt.

## Surfaces

| Surface | Rolle |
|---|---|
| Browsergerät | liest und schreibt lokale Timer-/Fokuswerte |

## See

- Source: [sync-merge.js](../../../js/sync-merge.js)
