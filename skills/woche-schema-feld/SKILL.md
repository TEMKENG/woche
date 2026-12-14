---
name: woche-schema-feld
description: Neues Feld / Schema für woche.
---

# Neues Feld / Schema

1. Feldtyp, Standardwert und Löschwert festlegen. In `js/state-model.js` TASK_FIELDS/IDEA_FIELDS, normalizeState und prepareImport auf Altbestände und unbekannte Werte prüfen.
2. In `src/app/` DIALOG_FIELDS, ggf. OCCURRENCE_DIALOG_FIELDS, Formular in beide Richtungen und Konflikt-Labels abgleichen. Vererbung in `js/goals.js` festlegen.
3. In `js/sync-merge.js` Feldrevisionen prüfen. Import, Merge in beiden Richtungen, explizites null und Alt-Client-Write-back mit passThrough testen.
4. `npm run build`, `python -m pytest tests -q`, `cargo test --manifest-path src-tauri/Cargo.toml --lib storage`.

Beispiel `cancelledAt`: explizites null reaktiviert; `done` und Storno nach Merge anhand der Zeitpunkte auflösen. Termine nutzen `skipped`.

Beispiel `icon`: nur Schlüsselformat normalisieren, unbekannte Schlüssel erhalten, nur bekannte Symbole rendern. Beim Anlegen aus Idee oder Ziel einmal kopieren, nie zur Renderzeit nachschlagen.

[Projektverträge](../../docs/developer/vertraege.md)
