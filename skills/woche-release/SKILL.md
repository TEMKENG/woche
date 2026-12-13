---
name: woche-release
description: Release für woche.
---

# Release

1. `git status -sb` und Stand von develop prüfen. Keine fremden Änderungen übernehmen. Eigener Release-Branch aus develop.
2. `npm run changelog:day -- --dry-run` (`scripts/changelog-day.mjs`); für die Tagesversion dem [Tagesabschluss](../woche-tagesabschluss/SKILL.md) folgen. `scripts/bump-version.mjs` nur für ausdrücklich geplante Versionswechsel, kein zweiter Bump beim Veröffentlichen.
3. Version in `package.json`, Cargo und Lockdatei-Diff abgleichen. `npm run build:check`, `npm run lint`, `npm run secret-scan` und `python -m pytest tests/test_changelog_day.py -q -x`.
4. Zielbranch, Version und CI bestätigen. Commit, Push, Merge, Tag und Veröffentlichung nur auf Auftrag.

[Projektverträge](../../docs/developer/vertraege.md)
