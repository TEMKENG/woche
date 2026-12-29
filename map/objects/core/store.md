---
type: object
cluster: core
universe: live
status: verified
entity: js/shared-store.js
---
# Store — HTTP und Tauri als Transport

`shared-store.js` vermittelt das gemeinsame Dokument an den HTTP- oder Tauri-Store.

## Why this shape

Ein gemeinsamer Transportvertrag ermöglicht beide Betriebswege, ohne die fachliche Merge-Logik in jedem Adapter zu verdoppeln.

## Shape

- Tauri `state_pull`/`state_push`: `js/shared-store.js:59` (`invoke("state_pull"`), `js/shared-store.js:86` (`invoke("state_push"`); HTTP mit `If-Match`: `js/shared-store.js:95` (`"If-Match"`).
- PowerShell-Datenverzeichnis: `windows/serve.ps1:164` (`$env:WOCHE_DATA_DIR`); nativer Adapter: `src-tauri/src/storage.rs`.
- Verifiziert: 2026-12-06, Branch `docs/icm-system-map`, Codebasis `b44f56d`.

## Connected to

- **owns:** Transportzustand einschließlich ETag.
- **owned-by:** Controller.
- **joins:** [gemeinsames Dokument](gemeinsames-dokument.md), beide Speicheradapter.
- **looks-like-but-is-not:** Merge-Engine `js/sync-merge.js`.

## If you change this

- **Hits:** HTTP-/IPC-Ergebnisformen, PowerShell- und Rust-Parität, Konflikt- und Backuptests.
- **Does not hit:** [Gerät](geraet.md) bleibt vom gemeinsamen Dokument getrennt.

## Surfaces

| Surface | Rolle |
|---|---|
| Browser/PowerShell | HTTP-Transport und lokaler Store |
| Tauri/Rust | IPC-Transport und nativer Store |

## See

- Source: [shared-store.js](../../../js/shared-store.js)
