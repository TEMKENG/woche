# System Map — Umfang und Vorgehen

Kartiert sind zunächst die besonders schützenswerten Grenzen von gemeinsamem Dokument, Gerät und Store sowie deren Synchronisierung. Andere Bereiche sind nicht als vollständig geprüft behauptet; `agent.md` im Repository-Root bleibt deren Einstieg. Die wiederkehrende Arbeitseinheit ist eine Änderung am Repository, kein Produktionslauf.

`live` bezeichnet belegte aktuelle Wege; `leftover` noch vorhandene Nebenwege; `ghost` nicht verdrahtete Namen. Nicht untersuchte Bereiche sind weder als `ghost` noch als `dead` klassifiziert. Stand und Status stehen auf jeder Karte. Namen und Kartentypen: [_meta/schema.md](_meta/schema.md).

Abweichungen: Die bestehende Repositorywurzel und `agent.md` bleiben wegen der vorhandenen Sicherheits- und Pflegeverträge erhalten, statt sie in einen reinen ICM-Router umzuwandeln. Laufzeitordner werden nicht umbenannt oder nummeriert: sie sind kein sequenzieller Produktionsprozess. Die Karte selbst verschiebt keine Quelldateien. Externe Verbraucher sind unbekannt; vor jeder späteren Verschiebung Eigentümer nach absoluten Pfaden, Jobs und Agentenkonfigurationen fragen.

Neue Karten aus `_templates/` kopieren, Quellen und erste Auswirkungen prüfen, dann Index mit `python3 -I map/_tools/index.py map/objects/core` aus der Repositorywurzel regenerieren (unter Windows `python` statt `python3`). Keine Indizes von Hand ändern. Map-Links mit `python3 -I map/_tools/links.py map` prüfen. Bei Drift Karte aktualisieren, nicht den Code nach der Karte verbiegen.

Zitate haben die Form `pfad:zeile` (`Anker`); der Anker ist ein wörtlicher Ausschnitt der zitierten Zeile und der stabile Bezug. `tests/test_system_map.py` prüft Links, den generierten Index und dass jedes Zitat einen Anker hat, der in der Quelle noch vorkommt (fehlender Anker = Fehler, verschobene Zeile = Warnung mit neuer Zeilennummer). Bei einer Warnung die Zeile im Zitat nachführen.
