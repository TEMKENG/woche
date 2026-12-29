# docs — Dokumentation pflegen

## Inputs
- Working (this run): `./` (nur die vom Auftrag betroffenen Seiten und Assets).
- Reference (nur bei Bedarf): `../AGENTS.md`
- Reference (nur bei Bedarf): `../agent.md`
- Reference (nur bei Bedarf): `decisions/index.md`

Nicht alle Screenshots, generierten Referenzen, Handbücher oder die ausführlichen User-Seiten in `features/` pauschal laden (`features/` ist ausdrücklich nur für menschliche Leser gedacht).

## Process
1. Bei fehlenden Eingaben stoppen; Zielgruppe und maßgebliche Quelle der betroffenen Aussage bestimmen.
2. Benutzeranleitungen in `user/`, technische Inhalte in `developer/`, Entscheidungen im vorgesehenen Entscheidungsbereich pflegen; alte Analysen nicht ungeprüft als aktuellen Stand ausgeben.
3. Navigation in `zensical.toml` bei veröffentlichten Seiten prüfen; generierte `developer/code-reference/` und Screenshots nur gezielt über ihre Werkzeuge erneuern. `agent.md` und `CHANGELOG.md` nach Repository-Regeln aktualisieren.

## Outputs
- Betroffene Seiten unter `docs/`, ggf. Navigation und Repository-Dokumentation; keine generierten Artefakte ohne passenden Auftrag.

## Check
Eine Person prüft die geänderten Aussagen gegen ihre Quellen und die Links; nach Möglichkeit zusätzlich aus dem Repository-Root `zensical build --strict --clean` ausführen und ausgeführte sowie ausgelassene Prüfungen berichten.
