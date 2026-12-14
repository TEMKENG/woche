---
name: woche-sync-debug
description: Sync-Fehlersuche für woche.
---

# Sync-Fehlersuche

1. Zwei Kopien eines synthetischen Dokuments mit identischer Basis anlegen. Offline-Änderungen in beiden Reihenfolgen mit `js/sync-merge.js` reproduzieren.
2. Bei abweichenden Werten `meta.fields`, `occ`-Zeitstempel pro Tag, Tombstones und Normalisierung vergleichen. Gerätefelder getrennt prüfen.
3. Bei Transportfehlern in `js/shared-store.js` ETag vor dem Schreiben, Konflikt, erneutes Lesen, Merge und Retry verfolgen. HTTP in `serve.ps1` mit IPC in `src-tauri/src/storage.rs` vergleichen.
4. Regression in `tests/test_sync_merge.py` sichern. Nur temporäre Daten nutzen; bei Kernänderungen `python -m pytest tests -q`.

[Projektverträge](../../docs/developer/vertraege.md)
