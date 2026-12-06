# effects — Karten für Änderungen auswählen

| Änderung | Karten zuerst öffnen | Nicht automatisch betroffen |
|---|---|---|
| Schema, Aufgabenfeld, Ideen/Ziele | [Gemeinsames Dokument](../objects/core/gemeinsames-dokument.md), [Synchronisieren](../processes/synchronisieren.md) | [Gerätetimer](../objects/core/geraet.md) ist kein gemeinsames Feld. |
| Timer, Fokus, Reload | [Gerät](../objects/core/geraet.md), [Gemeinsames Dokument](../objects/core/gemeinsames-dokument.md) | [Store](../objects/core/store.md) speichert keinen laufenden Gerätetimer. |
| ETag, Tombstones, Konflikte, Backups | [Synchronisieren](../processes/synchronisieren.md), [Store](../objects/core/store.md), [Gemeinsames Dokument](../objects/core/gemeinsames-dokument.md) | Darstellung ist keine zweite Merge-Implementierung. |
| Andere Bereiche | `agent.md` und `docs/developer/system-map.md` im Repository-Root | Aus dieser Teilkarte keine Vollständigkeit ableiten. |

Rückwärtsrichtung: externe absolute Pfade, Tasks, Agentenkonfigurationen und andere Repositories sind aus diesem Repository nicht belegbar. Vor einem Umzug Eigentümer fragen und bestätigte Verbraucher auf der betroffenen Karte dokumentieren; keine Verschiebung allein auf Basis dieses Index.
