# Tests für `woche.`

Die vollständige technische Dokumentation zu Testsuite, Fixtures, Mehr-Tab-/Mehrbrowser-Tests, `xfail`-Konvention, Linting, Secret-Scanning, CI/CD und Screenshot-Erzeugung befindet sich zentral in:

👉 **[`docs/developer/testing-and-ci.md`](../docs/developer/testing-and-ci.md)**

## Schnellstart

```powershell
# Im Projektstamm:
npm run lint
npm run secret-scan
python -m pytest tests -q

# Screenshots neu erzeugen (-> docs/user/assets/screenshots/):
cd tests
python readme_screenshots.py
```

Historische Audit-Befunde (B01–B22) stehen unverändert in [BERICHT.md](BERICHT.md).
