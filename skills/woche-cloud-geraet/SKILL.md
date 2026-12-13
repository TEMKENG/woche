---
name: woche-cloud-geraet
description: Am woche.-Repository auf dem Windows-Gerät (C:\GitHub\woche) aus einer Cloud-Sitzung arbeiten, ohne teure Voll-Übertragungen und ohne den Arbeitsbaum der Nutzerin/des Nutzers zu stören.
---

# Cloud ↔ Gerät

Ziel: wenige, kleine Übertragungen. Jede Werkzeugausgabe bleibt bis Thread-Ende im Kontext und wird bei jedem weiteren Schritt erneut gelesen.

1. **Direkt in der Geräte-VM arbeiten** (`device_bash`): `git clone -q ~/mnt/GitHub/woche ~/w` (lokaler Klon, Sekunden statt Bundle-Minuten). Dort sind `git`, `node`, `python3`; Lint, `npm run build:check`, Map- und Changelog-Tests laufen dort.
2. Browser-Tests (Playwright) nur, wenn die Änderung sie braucht: entweder per Remote-Control-Sitzung unter Windows (`python -m pytest <Dateien> -q -x`) oder im Cloud-Container. Für den Container nur ein **inkrementelles** Bundle übertragen: `git bundle create out.bundle develop..<branch>`.
3. Ergebnis zurück: aus dem VM-Klon `git -C ~/mnt/GitHub/woche fetch ~/w <branch>:<branch>` – kein Checkout, der Arbeitsbaum bleibt unberührt. Git braucht dafür Löschrecht im verbundenen Ordner (Lock-Dateien); ohne es den Fetch in der Remote-Control-Sitzung ausführen.
4. Push nur über die Remote-Control-Sitzung auf dem Gerät und nur nach Zustimmung (Cloud und VM bekommen von GitHub 403).
5. Ausgaben klein halten: `| tail -40`, `--stat`, `-q`. Keine Screenshots, Bundles oder Diffs der generierten Bündel in den Kontext holen.

[Projektverträge](../../docs/developer/vertraege.md)
