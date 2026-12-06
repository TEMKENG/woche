# objects — belegte Begriffe kartieren

## Inputs
- Working (this run): `core/`
- Reference (every run): `../_meta/schema.md`
- Reference (every run): `../_templates/object.md`

Nicht den gesamten Quellbaum laden; nur Quellen zur betroffenen Karte lesen.

## Process
1. Bei fehlenden Eingaben stoppen; die betroffene Quelldatei und direkte Aufrufer prüfen.
2. Vorlage kopieren oder Karte nachführen; Datum, Revision, Zeilen und erste Auswirkungen belegen.
3. Aus der Repositorywurzel `python3 -I map/_tools/index.py map/objects/core` ausführen.

## Outputs
- `core/` enthält Karten und den generierten Index.

## Check
Eine Person vergleicht die geänderte Karte einschließlich Hits und Does not hit mit den zitierten Quellen, bevor sie als verifiziert gilt.
