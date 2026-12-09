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

## Aufgabenverwaltung und Themes

`python -m pytest tests/test_task_management_ux.py tests/test_ideas.py tests/test_categories.py tests/test_category_search.py tests/test_goals.py tests/test_sync_merge.py -q` prüft ungeplante Standards, explizites Einplanen, Kategorien inklusive Mehrtab-/Merge-Verhalten, große Zielgruppen und Titelkopie (echte Zwischenablage plus Fallback). Die UX-Suite prüft zusätzlich Desktop-/Handybreiten und axe-Kontraste aller sechs Ansichten sowie Aufgaben-/Kategoriendialoge in beiden Themes.

Die optionale `categoryDefinitions`-Liste wird außerdem in `tests/test_shared_state.py` und den nativen `storage.rs`-Tests auf Transportparität geprüft. Alle Speicherprüfungen verwenden temporäre Testdaten, niemals die Nutzerdatei.
