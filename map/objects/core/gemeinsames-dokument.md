---
type: object
cluster: core
universe: live
status: verified
entity: js/state-model.js
---
# Gemeinsames Dokument — Schema und Merge

Das gemeinsame Dokument enthält Aufgaben, Buchungen und Ideen; Ziele sind Ideen und keine separate Sammlung.

## Why this shape

Schema v1 und feldweiser Merge erhalten ältere Daten und ermöglichen parallele Änderungen, ohne Geräte-Timer zu teilen.

## Shape

- `version: 1` und Normalisierung: `js/state-model.js:249` (`createEmptyState`), `js/state-model.js:262` (`normalizeState`), `js/state-model.js:417` (`version: 1`).
- Merge-Collections und unbekannte Felder: `js/sync-merge.js:21` (`COLLECTIONS`), `js/sync-merge.js:94` (`passThrough`); Gerätefelder werden bei `sharedDocument` ausgeschlossen: `js/sync-merge.js:490` (`DEVICE_FIELDS`).
- Verifiziert: 2026-12-06, Branch `docs/icm-system-map`, Codebasis `b44f56d`.

## Connected to

- **owns:** Tasks, Sessions, Ideas und Löschmarkierungen.
- **owned-by:** Controller `js/app.js`.
- **joins:** [Store](store.md) über [Synchronisieren](../../processes/synchronisieren.md).
- **looks-like-but-is-not:** [Gerät](geraet.md); Ziele sind `ideas`, keine Top-Level-Collection.

## If you change this

- **Hits:** Normalisierung, Merge und je nach Feld Dialoge, Import/Export und passende Tests.
- **Does not hit:** der Gerätetimer wird nicht allein durch ein gemeinsames Schemafeld zu Shared State.

## Surfaces

| Surface | Rolle |
|---|---|
| Controller | liest und mutiert Fachzustand |
| Browser/Tauri-Store | transportiert bzw. speichert gemeinsames Dokument |

## See

- Source: [state-model.js](../../../js/state-model.js)
