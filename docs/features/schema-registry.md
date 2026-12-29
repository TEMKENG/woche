# Schema-Registry & Vorwärtskompatibilität

Die zentrale **Schema-Registry** (`js/schema-registry.js`) schützt deine Aufgaben, Ideen/Ziele und Zeitbuchungen vor Datenverlust beim Export, Import und Sync zwischen verschiedenen App-Versionen.

## Funktionen
- **Einheitliche Felddefinition:** Beschreibt alle bekannten Felder für Aufgaben (`TASK_FIELD_REGISTRY`), Ideen/Ziele (`IDEA_FIELD_REGISTRY`) und Zeitbuchungen (`SESSION_FIELD_REGISTRY`) samt Typ, Standardwert und Sync-Strategie (`lww`, `immutable`, `derived`, `identity`, `meta`).
- **Konsistente Konflikt-Labels:** Liefert für alle Felder einheitliche deutsche Bezeichnungen (z. B. **Titel**, **Frist**, **Priorität**, **Dauer**, **Nächster Schritt**, **Ziel-Status**) für Dialoge und Konfliktanzeigen.
- **Unbekannte Felder bleiben erhalten:** Reicht Felder aus neueren Versionen über `preserveUnknownFields` unverändert durch, statt sie beim Speichern oder Synchronisieren zu verwerfen.
- **Saubere Serien-Trennung:** Hält virtuelle Felder expandierter Serien-Instanzen (`seriesId`, `occurrenceKey`, `isOccurrence`) getrennt von gespeicherten Aufgaben.

## Bedienung
1. Die Registry arbeitet automatisch im Hintergrund beim Speichern, Laden und Synchronisieren.
2. Öffne bei Datenabgleich das **Datenmenü** für Export, Import oder Sync.
3. Prüfe im Konfliktdialog die angezeigten deutschen Feldbezeichnungen aus der Registry.
4. Ältere Clients bewahren unbekannte Felder künftiger Versionen unverändert beim nächsten Sync.

![Datenmenü für Export, Import und Sync](../user/assets/screenshots/datenmenue.png)
