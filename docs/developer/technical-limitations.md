# Technische Einschränkungen & offene Befunde

Diese Seite dokumentiert bekannte technische Grenzen der aktuellen Architektur sowie offene, per `xfail` abgesicherte Befunde aus [tests/BERICHT.md](https://github.com/TEMKENG/woche/blob/develop/tests/BERICHT.md).

---

## Architektur- & Systemgrenzen

| Bereich | Einschränkung / Bewusste Entscheidung |
|---|---|
| **Gerätegrenze (Stufe 3 offen)** | `serve.ps1` bindet ausschließlich an `127.0.0.1`. Die gemeinsame Datei `%LOCALAPPDATA%\woche\state.json` verbindet Browser und Profile auf *einem* Windows-Rechner, nicht mehrere unabhängige Installationen. Die Desktop-App kann getrennt davon einen [temporären Handyzugriff](../user/data-backup-and-restore.md#aufgaben-am-handy-bearbeiten) starten. |
| **Kein Live-Push zwischen Browsern** | Zwischen Tabs *desselben* Browsers wirkt das `storage`-Event sofort. Zwischen *verschiedenen* Browsern erfolgt der Abgleich per Polling (4 s bei sichtbarem Tab) sowie bei `focus`/`visibilitychange`. |
| **Gleichzeitige Änderung desselben Felds außerhalb von Dialogen** | Z. B. gleichzeitiges Drag & Drop in zwei Browsern: Der neuere Feld-Zeitstempel gewinnt (LWW auf Feldebene) mit Hinweis; ein Rückgängig für den verworfenen Wert gibt es nur innerhalb des Aufgabendialogs. |
| **Grabstein-TTL (90 Tage)** | Ein Browser oder ein Backup-Import älter als 90 Tage kann zwischenzeitlich gelöschte Datensätze wiederbeleben, da Grabsteine nach `TOMBSTONE_TTL_MS` ablaufen. |
| **Gerätelokale Zustände** | `activeTimer` und `focusTaskId` (`woche.device.v1`) sowie Ansicht, Theme, Kalendermodus, Weichenstellung-Klappzustand und Tagesrahmen werden bewusst nicht zwischen verschiedenen Browsern synchronisiert. |
| **21-Tage-Horizont** | Kipppunkt (`deadline.js`) und Frist-Dominoeffekte (`plan-impact.js`) berechnen nutzbare Zeit bis 21 Tage voraus. |
| **Plattform & Browser-Tests** | `serve.ps1` benötigt Windows PowerShell 5.1+. Automatisierte Tests laufen gegen Edge und Chrome; Firefox ist im CI mangels Playwright-Binary nicht abgedeckt (die App nutzt ausschließlich Standard-Web-APIs). |
| **Monolith `js/app.js`** | Die Fachlogik ist sauber in 18 reine Module ausgelagert, der DOM-/Event-Controller in `js/app.js` umfasst jedoch > 7.000 Zeilen. Neue Fachlogik gehört strikt in eigene reine Module. |

---

## Offene `xfail`-Befunde (aus `tests/BERICHT.md`)

Bei **B07** prüft `tests/test_state.py` jetzt regulär, dass offene Aufgaben keine Abschlusszeit erhalten und ein erneuter Import die Aufgaben und Buchungen nicht mehr verändert. Beim ersten Import dürfen fehlende optionale Felder mit ihren Standardwerten ergänzt werden.

Für folgende Befunde gibt es weiterhin erwartete Fehler (`xfail`):

| ID | Testdatei | Beschreibung |
|---|---|---|
| **B06** | `tests/test_state.py` | Beschädigte Daten im `localStorage` werden beim Laden durch die Beispielwoche ersetzt, ohne vorherige lokale Sicherung *(die gemeinsame Datei `state.json` wird vor dem Ersetzen dagegen immer gesichert)*. |
| **B08** | `tests/test_state.py` | Ein laufender Timer älter als 7 Tage wird beim Laden verworfen, statt seine Zeit zu sichern. |
| **B12** | `tests/test_server.py` | Ist Port `4173` belegt, weicht `serve.ps1` still auf den nächsten Port aus und warnt nur in der Konsole *(Daten selbst bleiben dank `state.json` trotzdem erhalten; nur browserlokale Einstellungen hängen am Port)*. |
| **B15** | `tests/test_flows.py` | Löschen im Aufgabendialog nutzt `window.confirm` ohne anschließendes *Rückgängig* (anders als *Loslassen* in der Weichenstellung). |
| **B18** | `tests/test_server.py` | Der synchrone single-threaded Server wird bei einer hängenden TCP-Verbindung bis zum 5-Sekunden-Timeout blockiert. |
| **B20** | `tests/test_flows.py` | Bei blockiertem `localStorage` wird die Speicherwarnung vom nachfolgenden Erfolgs-Toast überdeckt. |
| **Drag (CI)** | `tests/test_flows.py` | Nativer Playwright-Pointer-Drag löst in Edge HTML5-Drag-Events nicht deterministisch aus (nicht-strikter `xfail`; `test_drag_and_drop_event_flow_moves_task` prüft die Handler direkt). |

### Bekannte UI-Kleinigkeiten
- Im Dunkelmodus ist die Beschriftung **„Stoppen“** des Fokus-Buttons kontrastarm.
- `js/app.js` enthält 5 bestehende `window.confirm`-Aufrufe (ESLint-Warnung `no-alert`).
- ~~`renderAll()` rendert auch ausgeblendete Ansichten.~~ Behoben in `perf/app-performance-optimization`: Es wird nur die aktive Ansicht gezeichnet. `applyView()` zeichnet eine Ansicht beim Einblenden, falls sie älter ist als der letzte Render-Durchlauf. Tests, die ausgeblendetes DOM prüfen, öffnen die Ansicht (`show_view`) oder nutzen `renderAll({ allViews: true })`. Siehe [performance-report.md](performance-report.md).
- Die Übernahme einer fremden Änderung aus dem gemeinsamen Speicher (`adoptSharedDoc`) kostet bei 1 Jahr Daten (1,2 MB) rund 720 ms am Stück. Offen, siehe [performance-report.md](performance-report.md).

---

## Entscheidungs- & Planungsdokumente

- [docs/synchronization-analysis.md](../synchronization-analysis.md) — detaillierte Analyse T1–T7, Optionen A–G und Umsetzungsstand
- [docs/lueckenlotse-team-entscheidung.md](../lueckenlotse-team-entscheidung.md) — Scope-Entscheidungen zum Lückenlotsen
- [docs/feature-ideas.md](../feature-ideas.md) — Produktideen-Backlog für künftige Erweiterungen
- [tests/BERICHT.md](https://github.com/TEMKENG/woche/blob/develop/tests/BERICHT.md) — vollständiger historischer Audit-Bericht
