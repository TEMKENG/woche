# woche. – Audit Teil 1

**Stand:** 9. November 2026
**Umfang:** Quellcode, temporär gestartete lokale App, Edge/Playwright, Testdaten und synthetischer Jahresbestand. Zum Zeitpunkt des Audits wurden keine Dateien in `app.js`, `index.html`, `styles.css` oder `serve.ps1` geändert.

## Kurzfazit

Die drei gesuchten Arbeitsabläufe sind teilweise nur sichtbar, nicht funktionsfähig:

- **Duplizieren:** Der Kartenknopf ist sichtbar und heißt „Aufgabe duplizieren“, öffnet aber den Bearbeiten-Dialog statt einer Kopie. Der gleichnamige Knopf im Dialog ist nicht verdrahtet. Die Kopierlogik selbst funktioniert bei direktem Aufruf.
- **Wieder öffnen:** Das Häkchen auf einer erledigten Wochenkarte öffnet die Aufgabe wieder und funktioniert auch mit der Tastatur. Die beschrifteten „Wieder öffnen“-Knöpfe in Tag und Rückblick tun nichts.
- **Rückgängig:** Die Aktion im Erledigt-Toast funktioniert mit Enter, ist mit der Maus aber wegen `pointer-events: none` nicht erreichbar. Das Zeitfenster beträgt sechs Sekunden.
- **Tagesansicht:** Beim frischen Start sind alle drei Ansichten ausgeblendet. In der Tagesansicht fehlen Handler und passende Styles; Tag-Navigation und Aufgabenaktionen sind daher nicht zuverlässig benutzbar. Die Screenshots zeigen eine übergroße Fokuskarte und darunter weitgehend ungestaltete Inhalte.

**Teil-1-Testlauf:** 58 bestanden, 40 erwartungsgemäß fehlgeschlagen (`xfail`), 1 unerwarteter Fehler. Ein separater Test für synthetische HTML5-Drag-Events und der native Pointer-Drag bestehen inzwischen sowohl lokal als auch auf dem Windows-CI-Browser. **Aktueller lokaler Gesamtlauf auf dem Import-/Backup-Branch:** 77 bestanden, 33 erwartungsgemäß fehlgeschlagen, 0 unerwartete Fehler. Physischer Touch bleibt unverifiziert; die Teil-2-Änderungen sind noch nicht gemergt.

Der persönliche Export war nicht auffindbar, weil der angegebene Pfad nur als `[Pfad zur JSON-Datei]` vorlag. Der Roundtrip mit genau diesem Export ist deshalb **offen**; repräsentative Zustände, kaputte Imports und `normalizeState` wurden separat geprüft.

## Qualitätsnachweise

| Prüfung | Ergebnis |
|---|---|
| Playwright und pytest | lokal 77 passed, 33 xfailed, 0 failed; nativer Pointer-Drag besteht lokal und auf CI |
| Datumslogik | ISO-Wochen am Jahreswechsel, Schaltjahr, ungültige Daten, DST-Wochen und Tagesarithmetik bestanden |
| Timer | Neuladen, Mitternachtswechsel mit Sessiondatum `task.day` und Verschieben bei laufendem Timer bestanden |
| `normalizeState` | 300 deterministische Fuzz-Fälle ohne Render-Absturz; ungültige Aufgaben werden verworfen |
| Zwei Tabs | einfache Synchronisierung bestanden; ein veralteter Dialog kann eine anderswo gelöschte Aufgabe wieder anlegen |
| Import | syntaktisch kaputte Datei lässt bestehenden Zustand unangetastet; gültiger Import ersetzt alle Wochen |
| Escaping | XSS-Test mit Titel und Notiz in Tag, Woche und Rückblick bestanden |
| Path Traversal / Dateiauslieferung | sieben Traversal-Varianten abgewiesen; Projektdateien außerhalb der fünf benötigten Assets liefern 404 |
| Shutdown / Host-Prüfung | Host muss exakt `127.0.0.1:<Port>` sein; Shutdown braucht POST, `X-Woche-Shutdown`, passenden Origin und optional `Sec-Fetch-Site: same-origin` |
| axe-core | Woche: 0 Verstöße; Tag und Rückblick je 1 mittlerer Fehler bei Überschriften-Reihenfolge; Dialog: 14 schwere Farbkontrast-Verstöße |
| PSScriptAnalyzer | 13 Warnungen in `serve.ps1`: 8 `Write-Host`, 5 leere `catch`-Blöcke |
| ESLint | 0 Fehler, 92 Warnungen |
| Lighthouse 13.6, mobil | Performance 75, Accessibility 100, Best Practices 100; FCP/LCP 1,7 s, TBT 10 ms, CLS 0,921 (ein Layout-Shift von `body > main.shell`) |
| Performance, synthetische 1-Jahres-Daten | 1.931 Aufgaben, 1.361 Sessions; `renderAll` Median 30,8 ms / Maximum 37 ms, Abhaken 58,7 ms, Speichern 7,8 ms, Storage 592 KiB, 1.989 DOM-Knoten |
| Dunkelmodus | nicht vorhanden; `prefers-color-scheme: dark` ändert die Farben nicht |

Die App-Datei [app.js](../app.js) umfasst 2.134 Zeilen. Sie enthält DOM-Bindings, State-Normalisierung, Persistenz, Timer, drei Ansichten, Dialoge, Import/Export und Event-Handler in einem globalen Script. Das ist für ein kleines Vanilla-JS-Projekt noch überschaubar, aber Änderungen an Views, Datenmodell oder Events sind stark gekoppelt. Die gewünschte spätere Aufteilung in native ES-Module ist sinnvoll; die Messung zeigt keinen Grund für eine Performance-Optimierung.

## Umsetzung nach Freigabe von Teil 2

- PR #1 ([CI und Dependabot](https://github.com/TEMKENG/woche/pull/1)) ist offen; die GitHub-Actions-Prüfung ist erfolgreich. GitHub Secret Scanning ist im verwendeten privaten Repository-Tarif nicht verfügbar, daher läuft Secretlint lokal und im CI.
- PR #2 ([Server-Härtung](https://github.com/TEMKENG/woche/pull/2)) ergänzt CSP und weitere Sicherheitsheader, eine exakte Host-Prüfung, Same-Origin-Schutz für `/__shutdown` sowie eine Asset-Allowlist. Seine Regressionstests decken erlaubten und abgewiesenen Shutdown, fremde Hosts und nicht freigegebene Projektdateien ab.
- Auf Branch `feat/import-preview-backup` zeigt der Import eine Vorschau samt Gesamt-Ersetzungswarnung und validiert Exportversion sowie Aufgaben-/Sessionbezüge vor dem Überschreiben. Der Wochen-Reminder bietet direkt den Export an; Toast-Aktionen sind auch mit Maus und Touch erreichbar. Der lokale Gesamttestlauf besteht mit 76/34/0; PR #3 ist offen.
- Der Lighthouse-Lauf belegt einen hohen mobilen CLS von 0,921: ein Shift betrifft `body > main.shell`. Das passt zum bereits dokumentierten Startproblem B01, belegt aber noch keine genaue Ursache; während der späteren Tagesansicht-/Startkorrektur erneut messen.

## Befunde mit Reproduktion und Beleg

Schweregrade beziehen sich auf die tägliche lokale Nutzung. „Vermutung“ kennzeichnet eine plausible, nicht durch einen Test belegte Folge.

| ID | Klasse | Schweregrad | Reproduktion | Beleg |
|---|---|---|---|---|
| B01 | Bedienung / Korrektheit | Hoch | Frischen Browserkontext ohne gespeicherte Ansicht öffnen; kein View ist sichtbar, bis ein Reiter angeklickt wird. | `test_first_start_all_views_hidden`; Init setzt `weekView`/`reviewView`, nicht `dayView`. |
| B02 | Bedienung / Korrektheit | Hoch | Tag öffnen; „Aufgabe“, Tagespfeile, Tagesleiste, Abhaken oder Fokus starten anklicken. | `test_day_*`; in `app.js` fehlen Listener für die Tagesansicht. Die meisten Tagesansicht-Klassen haben keine CSS-Regeln. |
| B03 | Bedienung | Hoch | Im Tag oder Rückblick bei erledigter Aufgabe „Wieder öffnen“ klicken oder fokussieren und Enter drücken. | `test_day_reopen`, `test_review_reopen`, `test_reopen_button_keyboard` schlagen auf 1440 und 390 px fehl. |
| B04 | Bedienung / Korrektheit | Hoch | Wochenkarte mit „Aufgabe duplizieren“ anklicken bzw. per Enter auslösen; anschließend den Knopf im Bearbeiten-Dialog probieren. | `test_board_clone_button_opens_copy_dialog`, `test_dialog_duplicate_button`, `test_board_clone_button_keyboard`; direkter Aufruf der Kopierlogik besteht (`test_clone_function_itself_works`). |
| B05 | Datenverlust | Hoch | Import einer Datei mit Aufgaben aus mehreren Wochen bestätigen. | `test_import_replaces_all_weeks`: alle Wochen werden ersetzt. Die Bestätigung sagt nur „aktuelle Woche“ und verschleiert den Umfang. |
| B06 | Datenverlust | Hoch | Beschädigte `localStorage`-Daten laden und danach eine Aufgabe ändern. | `test_corrupted_storage_is_replaced_by_demo_week`; beim nächsten Speichern wird der Originalinhalt ohne Sicherung ersetzt. |
| B07 | Korrektheit | Niedrig | Zustand mit `completedAt: null` exportieren und normalisieren/importieren. | `test_export_import_roundtrip_is_identical` schlägt fehl: `Number(null)` wird `0`; bei `createdAt: null` wird ein neuer Zeitstempel erzeugt. |
| B08 | Datenverlust | Niedrig | App mit einem mehr als sieben Tage alten aktiven Timer laden. | `test_old_running_timer_is_not_lost`: Timer wird verworfen, ohne Session oder Zeit zu buchen. |
| B09 | Korrektheit | Mittel | Aufgabe für Montag planen, Timer an einem anderen Tag starten und stoppen. | `test_session_is_dated_on_the_day_worked` schlägt fehl: Sessiondatum ist `task.day`, nicht der tatsächliche Arbeitstag. |
| B10 | Bedienung | Mittel | Tagesansicht vor Mitternacht öffnen und über Mitternacht offen lassen. | `test_day_view_follows_midnight` schlägt fehl; der sichtbare Ankertag wird nicht auf heute gesetzt. |
| B11 | Bedienung | Niedrig | In der Tagesansicht Pfeil rechts drücken. | `test_arrow_key_in_day_view_moves_one_day`: globale Tastatursteuerung verschiebt eine Woche. |
| B12 | Datenverlust | Hoch | Port 4173 belegen und App starten. | `test_port_fallback_changes_origin`: Server nimmt einen anderen Port. Ein anderer Port ist ein anderer `localStorage`-Origin; die App zeigt keinen sichtbaren Hinweis. |
| B13 | Sicherheit | Mittel | Header prüfen und Request mit fremdem `Host` senden. | `test_security_headers` und `test_foreign_host_header_rejected` schlagen fehl: keine CSP/Frame-Schutzheader und keine Host-Prüfung. DNS-Rebinding ist bei loopback-only-Bindung ein Restrisiko, kein bestätigter Fernzugriff. |
| B14 | Bedienung | Niedrig | Aufgabe kopieren und ein Zieldatum außerhalb der angezeigten Woche wählen. | `test_clone_can_target_next_week`: Datumswahl ist auf die angezeigte Woche begrenzt. |
| B15 | Datenverlust | Mittel | Aufgabe löschen und nach einer Rückgängig-Option suchen. | `test_delete_offers_undo`: kein Rückgängig; zugehörige Sessions werden mit entfernt. |
| B16 | Korrektheit | Niedrig | Aufgabe in Tab B bearbeiten, in Tab A löschen, dann Tab B speichern. | `test_edit_after_delete_in_other_tab`: veralteter Tab legt die gelöschte Aufgabe wieder an. |
| B17 | Sicherheit | Mittel | `/serve.ps1` oder `/tests/conftest.py` über den lokalen Server abrufen. | `test_internal_files_not_served` schlägt fehl: der Server liefert Dateien aus dem Projektordner ohne Whitelist aus. Der Server bindet an Loopback; externe Erreichbarkeit wurde nicht festgestellt. |
| B18 | Robustheit | Niedrig | Verbindung öffnen, Request unvollständig lassen und parallel `/__health` abrufen. | `test_stalled_client_does_not_block`: der synchrone Server wird bis zum 5-Sekunden-Timeout blockiert. |
| B19 | Bedienung | Hoch | Aufgabe abhaken; „Rückgängig“ im Toast mit der Maus anklicken. | `test_undo_toast_is_clickable` schlägt bei 1440, 1280 und 390 px fehl: `.toast` hat `pointer-events: none`. Tastaturtest mit Enter besteht; das Toast verschwindet nach sechs Sekunden. |
| B20 | Datenverlust | Mittel | `localStorage.setItem` blockieren und eine Aufgabe ändern. | `test_blocked_storage_warns`: die Speicherwarnung wird vom nachfolgenden Erfolgstoast überdeckt; Änderung überlebt keinen Reload. |
| B21 | Barrierefreiheit | Mittel | axe auf Tag, Rückblick und Aufgaben-Dialog ausführen. | `tests/reports/axe.json`: zwei Fehler zur Überschriften-Reihenfolge und 14 Dialogelemente mit zu geringem Kontrast. |
| B22 | QA / Interaktion | Niedrig, ungeklärt | Wochenkarte per Playwright-Pointer-Drag in einen anderen Tag ziehen. | `test_native_drag_and_drop_moves_task` und die synthetische Event-Sequenz bestehen lokal und auf CI. Physischer Touch bleibt unverifiziert. |

### Persistenz-FMEA

Bewertung `S` (Schwere), `A` (Auftreten) und `E` (schwer erkennbar) jeweils 1–10; `RPZ = S × A × E`. Auftreten und Erkennbarkeit sind mangels Nutzungs-/Browsertelemetrie Schätzwerte.

| Fehlerart | Ursache / Beleg | S | A | E | RPZ |
|---|---|---:|---:|---:|---:|
| Alle Änderungen seit letztem Export weg | Browserdaten gelöscht oder Profil gewechselt; Daten liegen nur in `localStorage`. Bei wöchentlichem Export bis zu einer Woche Arbeit betroffen. | 10 | 3 | 9 | **270** |
| App startet mit leerem Datenbestand | Port belegt, Fallback-Port hat anderen Origin (`B12`). | 8 | 3 | 8 | **192** |
| Änderungen nur im aktuellen Tab | Speicher blockiert; Warnung wird überdeckt (`B20`). | 9 | 2 | 9 | **162** |
| Originalzustand durch Beispielwoche ersetzt | beschädigter lokaler JSON-Inhalt wird beim Laden durch Seed-State ersetzt und später gespeichert (`B06`). | 9 | 2 | 8 | **144** |
| Daten anderer Wochen überschrieben | Import bestätigt einen vollständigen State-Ersatz, bezeichnet ihn aber als Wochenimport (`B05`). | 8 | 2 | 6 | **96** |
| Gelöschte Aufgabe taucht wieder auf | konkurrierendes Speichern eines veralteten Tabs (`B16`). | 4 | 2 | 8 | **64** |
| Zeit einer Aufgabe fehlt | Timer älter als sieben Tage wird verworfen (`B08`). | 3 | 2 | 8 | **48** |

**Importbestätigung:** Ja, der Browser zeigt vor dem Zustandswechsel eine Bestätigung. Sie erscheint nach dem Lesen/Normalisieren der Datei und sagt fälschlich, die aktuelle Woche werde ersetzt. Eine Vorschau, die Anzahl der betroffenen Wochen und ein Vorab-Snapshot fehlen. Syntaktisch ungültige Dateien verändern den bestehenden Zustand nicht.

**Wochen-Backup-Erinnerung:** Im Code gibt es nur manuellen Export; keine Erinnerung und keinen gespeicherten Zeitpunkt des letzten Exports. Ein Datenverlust nach dem letzten wöchentlichen Export ist daher möglich.
**Echter Export-Roundtrip:** offen, bis der Pfad zur persönlichen JSON-Datei vorliegt. Die lokale `normalizeState`-Roundtrip-Prüfung belegt unabhängig davon eine `null`-Abweichung.

## Tagesansicht: visuelle Prüfung

Screenshots in [tests/reports/screenshots/](./reports/screenshots/):

- [Desktop, hell](./reports/screenshots/heute-desktop-light.png) · [Desktop, dunkel emuliert](./reports/screenshots/heute-desktop-dark.png)
- [390 px, hell](./reports/screenshots/heute-handy-light.png) · [390 px, dunkel emuliert](./reports/screenshots/heute-handy-dark.png)

Der Dunkelmodus ist nicht implementiert; die dunkle Emulation bleibt hell. In der Ansicht fallen konkret auf:

1. **Hierarchie:** Die Fokus-/Timerfläche dominiert den Tag, obwohl daneben die eigentliche Agenda beginnt. Die Tageszahlen oben und die spätere „Tagesbalance“ wiederholen Fortschritt und Zeit.
2. **Abstände und Dichte:** Der Timerblock ist sehr hoch und enthält große Leerflächen. Danach folgen Tagesleiste, offene Aufgaben, erledigte Aufgaben, Balance und Kategorien in einer langen, ungewichteten Folge.
3. **Ausrichtung und Karten:** Tagesansicht-Aufgaben und Wiederöffnen-Schaltflächen haben weitgehend Browser-Standarddarstellung statt der Kartenoptik der Wochenansicht. Das wirkt wie ein unfertiger Prototyp.
4. **Mobil:** Die Tagesleiste bricht auf zwei Reihen um; die Fokuskarte bleibt dominant und schiebt die Agenda nach unten. Die View-Navigation verliert Textlabels. Seitliches Seiten-Scrolling wurde bei 390 px nicht festgestellt.
5. **Zustände:** Leere/erledigte Zustände und Beschriftungen sind vorhanden, aber die Aktionen reagieren nicht. Es gibt keinen echten Dark Mode; die emulierten Dark-Screenshots sind deshalb keine dunkle Gestaltung.

Für den späteren Kanban-Entwurf gilt der separat gewünschte Freigabeschritt: zuerst ein Mockup für Desktop und Handy, keine Umsetzung ohne Freigabe.

## Kano, RICE und Umfang

RICE ist eine relative Schätzung, keine Telemetrie: `Reach` = betroffene Nutzungen pro Woche (tägliche Nutzung angesetzt; Backup einmal pro Woche), `Impact` 1–3, `Confidence` 0–1, `Effort` in Personentagen. `RICE = Reach × Impact × Confidence ÷ Effort`.

| Priorität | Feature | Kano | Reach | Impact | Confidence | Aufwand | RICE |
|---:|---|---|---:|---:|---:|---:|---:|
| 1 | Duplizieren, Wiederöffnen und Rückgängig verlässlich erreichbar | Basis | 5 | 2 | 0,9 | 0,5 | **18,0** |
| 2 | Tagesansicht als kompaktes Kanban-Board | Leistung | 5 | 3 | 0,8 | 3 | **4,0** |
| 3 | Importvorschau und wöchentliche Backup-Erinnerung | Basis | 1 | 3 | 0,9 | 1 | **2,7** |
| 4 | Port-/Tab-Konflikte sichtbar machen und Datenverlust verhindern | Basis | 1 | 3 | 0,8 | 2 | **1,2** |
| 5 | CSP, Host-Prüfung und restriktive Dateiauslieferung | Basis / Qualität | 0,25 | 2 | 0,8 | 1 | **0,4** |

Die FMEA hat Vorrang vor dem reinen RICE-Rang: Ein wöchentlicher Backup-Ausfall ist selten, kann aber die ganze Woche betreffen. Deshalb sollten Importwarnung und Backup-Erinnerung vor Komfortfunktionen umgesetzt werden. Performance-Optimierung ist bei den Messwerten nicht angezeigt.

**Kann entfallen oder vereinfacht werden:** In der Tagesansicht sind Balance-Ring, Kategorienverteilung und doppelte Fokusfläche gegenüber Aufgabenliste und Fortschritt redundant; für das Kanban kann mindestens die Kategorienverteilung entfallen. Die Wochen- und Rückblickansichten sind dadurch nicht entbehrlich. Für Funktionen wie wiederkehrende Aufgaben oder Dunkelmodus gibt es aus dieser Analyse keine belegte Nachfrage; jetzt nicht priorisieren.

## Umsetzungsvorschläge

### V1 – Erst Datensicherheit beim wöchentlichen Backup
- **Problem:** Import ersetzt alle Wochen trotz irreführender Bestätigung; es gibt keine wöchentliche Erinnerung.
- **Lösung:** JSON vor dem Ersetzen vollständig validieren, Vorschau mit Aufgaben-/Wochenanzahl zeigen, explizit „alle Daten“ bestätigen lassen und vorher einen wiederherstellbaren Snapshot anlegen. Beim Start nach sieben Tagen ohne Export erinnern; manueller Export bleibt der externe Backup-Schritt.
- **Aufwand:** etwa 1 Personentag.
- **Risiko:** Mittel – Snapshot und Import müssen bei ungültigen Daten atomar bleiben; lokaler Snapshot hilft nicht gegen gelöschte Website-Daten.
- **Messgröße:** Import einer kaputten Datei ändert nichts; Abbruch lässt State unverändert; Bestätigung nennt die Zahl aller betroffenen Wochen; Erinnerung erscheint nach sieben Tagen.

### V2 – Klonen, Wiederöffnen und Undo reparieren
- **Problem:** Sichtbare Beschriftungen versprechen Aktionen, die nicht oder anders funktionieren.
- **Lösung:** Kartenknopf explizit in den Klonmodus verdrahten; Dialogaktion korrekt verdrahten; Wiederöffnen in Tag und Rückblick anschließen; Undo-Button anklickbar machen. Einheitliche Labels und Tastaturtests beibehalten.
- **Aufwand:** 0,5–1 Personentag.
- **Risiko:** Niedrig – vorhandene Statuslogik wiederverwenden.
- **Messgröße:** Jede Aktion mit Maus und Tastatur auf 1440 und 390 px erfolgreich; Klonen und Wiederöffnen jeweils höchstens ein Klick von der Karte.

### V3 – Tagesansicht als freizugebendes Kanban-Design
- **Problem:** Startzustand leer, geringe Übersicht, ungestaltete Aufgaben und überdimensionierte Fokusfläche.
- **Lösung:** Erst Desktop-/Handy-Mockup zur Freigabe. Danach drei Spalten, kompakte Karten, klare Counts und Fortschrittsanzeige nach Anzahl. `status`/Version 2 erst nach Migrationsplan und echtem Export-Test; Timer-/Drag-/Tastaturregeln in Tests festschreiben.
- **Aufwand:** 3–4 Personentage einschließlich Migration und QA.
- **Risiko:** Hoch – Datenmigration und Drag-/Tastaturbedienung; vor Umsetzung Freigabe und echter Export erforderlich.
- **Messgröße:** Keine leere Startansicht, keine horizontale Seitenverschiebung bei 390 px, alle Spaltenaktionen mit Tastatur, axe ohne schwere Verstöße.

### V4 – Port- und Tab-Konflikte sichtbar behandeln
- **Problem:** Portwechsel erzeugt einen getrennten Datenbestand; ein veralteter Tab kann Löschungen rückgängig machen.
- **Lösung:** Kein stiller Wechsel des Origins: klarer Hinweis/Startabbruch oder eine sichtbare Bestätigung am alternativen Port; bei Konflikten externe Änderungen vor dem Speichern erkennen und eine Entscheidung anbieten.
- **Aufwand:** 1–2 Personentage.
- **Risiko:** Mittel – Autostart und bestehende Nutzerabläufe dürfen nicht versehentlich blockieren.
- **Messgröße:** Belegter Port kann keinen unbemerkten leeren Datenbestand erzeugen; konkurrierendes Löschen wird nicht still wiederhergestellt.

### V5 – Lokalen Server härten und `app.js` modularisieren
- **Problem:** fehlende Sicherheitsheader/Host-Prüfung, Projektdateien werden ausgeliefert; 2.134 Zeilen erschweren isolierte Änderungen.
- **Lösung:** CSP und Frame-Schutz, Host-/Origin-Schutz für Shutdown, Whitelist nur benötigter Assets, begrenzte Request-Lesezeit. Danach native ES-Module ohne Build-Schritt in kleinen, verhaltensneutralen Schritten.
- **Aufwand:** etwa 2 Personentage.
- **Risiko:** Mittel – CSP kann Inline-Stile oder Browser-Features brechen; jede Änderung mit lokalem Playwright absichern.
- **Messgröße:** Security-Tests grün, keine internen Dateien abrufbar, keine Verhaltensänderung in den bestehenden Flows.

## Noch offen

1. Pfad zum echten Export, um dessen Export-/Import-Roundtrip und Version/Format nachzuweisen.
2. Physischer Touch-Drag auf einem realen Gerät. Playwrights nativer Maus-Drag löst im Edge keine HTML5-Drag-Events aus; der separate Event-Flow-Test prüft die Handler.
3. Ursache des mobilen CLS 0,921 weiter untersuchen und nach der Start-/Tagesansicht-Änderung erneut messen.

**Status:** Teil 2 wurde nach Abschluss des Audits freigegeben. Der nachträglich integrierte Wochenblatt-Entwurf ergänzt die freigegebenen Änderungen; die unten aufgeführten offenen Punkte bleiben bestehen.

## Behoben im Wochenblatt-Redesign (Branch `feature/ui-redesign`)

| Nr. | Behebung | Regressionstest |
|---|---|---|
| B01 | Init blendet die gespeicherte Ansicht über `applyView` ein, auch den Tag. | `test_first_start_shows_a_view` (xfail entfernt; der Ist-Test `test_first_start_all_views_hidden` entfällt) |
| B02 | Tagespfeile, Datumslabel, „Heute“, Tagesleiste, Fokus starten/abhaken, Play pro Aufgabe und Karte öffnen (Klick, Enter, Leertaste) sind angeschlossen; die Tagesansicht hat ein vollständiges Layout. | `test_day_navigation_buttons`, `test_day_strip_selects_day`, `test_day_focus_toggle`, `test_day_task_card_opens_editor_by_click_and_keyboard`, `test_day_play_button_starts_and_stops_timer` |
| B03 | „Wieder öffnen“ im Rückblick hat einen Handler und ein eigenes Styling. | `test_review_reopen`, `test_reopen_button_keyboard` |
| B11 | ←/→ wechseln in der Tagesansicht den Tag, sonst die Woche. | `test_arrow_key_in_day_view_moves_one_day`, `test_arrow_keys_shift_week_in_week_view` |

`test_blocked_storage_warns` (B20) öffnete fest die KW 46; die Beispielwoche entsteht aber immer in der aktuellen Woche. Der Test öffnet jetzt ohne festes Datum und belegt B20 wieder unabhängig vom Kalendertag.

## Lokale Branch-Integration in `develop`

Die verfügbaren Feature-Branches bilden eine lineare Abhängigkeitskette vom Initialstand: CI/Dependabot, Server-Härtung, Importvorschau/Backup-Erinnerung, ES-Modul-Refaktorierung und Prognose. `feature/ui-redesign` und `feature/wochen-wetter-prognose` verweisen auf denselben Prognose-Commit; sie enthalten keine voneinander unabhängigen Änderungen. Die gesamte Kette wurde deshalb ohne Duplikate per Fast-forward in den lokalen Branch `develop` übernommen. Es gab keine Merge-Konflikte und keine Remote-Änderungen.

Beim ersten Testlauf schlug nur der native Playwright-Drag fehl, obwohl der dokumentierte separate Drag-Event-Flow erfolgreich ist. Der native Browsertest ist wieder als strikter `xfail` markiert; dies bildet die bekannte Automatisierungsgrenze ab, nicht einen fehlgeschlagenen App-Handler.

### Reihenfolge und Validierung

1. CI, Abhängigkeitsverwaltung und Server-Härtung als Grundlage für sichere weitere Änderungen.
2. Importvorschau und wöchentliche Backup-Erinnerung, bevor die Zustands- und Datumslogik modularisiert wurde.
3. Prognose/Insights auf den extrahierten Modulen aufbauen.
4. Wochenblatt-Redesign samt Theme, Tastaturbedienung und Regressionstests integrieren.
5. Gesamtsuite, Lint und Secret Scan ausführen; den nicht reproduzierbaren nativen Drag als dokumentierte Browser-Automatisierungsgrenze belassen.

Ergebnis der Validierung: **131 Tests bestanden, 12 erwartete XFAILs** (11 bereits dokumentierte Bxx-Befunde plus der native Playwright-Drag). ESLint meldet keine Fehler, aber vier `no-alert`-Warnungen; Secret Scan und `git diff --check` sind erfolgreich. PSScriptAnalyzer ist lokal nicht installiert; der bestehende Windows-CI-Workflow führt diese Prüfung aus.

## Zeiterfassung unabhängig vom Timer (Branch `fix/flexible-zeiterfassung`)

Ursache: `stopTimer()` war der einzige Schreibpfad für erfasste Zeit. `task.spent` und `sessions` waren zwei getrennt gepflegte Wahrheiten, Sessions wurden auf den Plan-Tag gebucht (B09), und Statistiken summierten über den Plan-Tag statt über den Arbeitstag. Ohne Timer erledigte Aufgaben hatten 0 Sekunden; der Rückblick zeigte stillschweigend die Schätzung als Dauer.

| Nr. | Behebung | Regressionstest |
|---|---|---|
| B09 | Buchungen tragen den tatsächlichen Arbeitstag; ein Timer über Mitternacht wird an der lokalen Mitternacht geteilt (DST-sicher). | `test_session_is_dated_on_the_day_worked` (xfail entfernt), `test_timer_over_midnight_is_split_by_day`, `test_timer_booking_respects_berlin_midnight_and_dst` |
| – | `sessions` sind die einzige Wahrheit; `spent` wird abgeleitet (`syncTrackedTime`). Manuelle Buchungen mit Datum und Notiz, Korrektur, Löschen mit Rückgängig, Schutz vor Doppelbuchungen und mehr als 24 Std pro Tag. Alte Daten werden ohne Summenänderung migriert. | `tests/test_time_tracking.py` |
| – | Handy: Die Regel für den runden Kopfzeilen-Button verkleinerte jeden primären Button (Dialog „Speichern“, Import „Alle Daten ersetzen“) auf 36 px. | `test_dialog_primary_button_keeps_its_label_on_phone` |

Zwei Ist-Tests zur alten Plan-Tag-Buchung (`test_timer_over_midnight_session_uses_task_day`, `…_uses_new_task_day`) wurden auf das korrigierte Verhalten umgestellt. Der B14-Test sucht jetzt gezielt ein Datumsfeld im Tag-Feld, damit das neue Buchungsdatum ihn nicht fälschlich erfüllt.

## Automatischer Tageswechsel (Branch `fix/automatic-day-transition`)

Ursache: Der angezeigte Tag (`ui.anchor`) wurde nur beim Laden, über „Heute“ und über die Navigation gesetzt. Ein Sekunden-Intervall erkannte zwar den neuen Kalendertag und rief `renderAll()` auf, der Anker blieb aber auf dem Vortag – die Tagesansicht zeigte nach Mitternacht weiter den alten Tag (nur noch als „Tagesansicht“ statt „Heute“), die Woche blieb in der Nacht Sonntag → Montag in der alten KW. Beim Zurückkehren in einen Hintergrund-Tab wurde der Tag nicht geprüft; gedrosselte oder eingefrorene Timer verschoben die Aktualisierung beliebig.

| Nr. | Behebung | Regressionstest |
|---|---|---|
| B10 | Neues Modul `day-clock.js`: ein Timeout auf die nächste lokale Mitternacht (aus dem lokalen Kalender berechnet, damit 23-/25-Stunden-Tage und jede Zeitzone stimmen), auf höchstens 1 Std begrenzt (Ruhezustand, eingefrorene Tabs, geänderte Zeitzone). `visibilitychange`, `focus` und `pageshow` prüfen sofort. Ansichten, die „heute“ zeigten, folgen dem neuen Tag; ein bewusst gewählter Tag oder eine andere Woche bleibt stehen, die Heute-Markierungen wandern mit. Dialoge, Entwürfe in der Schnellzeile und ein laufender Timer bleiben unberührt. | `test_day_view_follows_midnight` (xfail entfernt), `tests/test_day_transition.py` |
| – | Der Sekunden-Takt läuft nur noch, solange ein Fokus-Timer aktiv ist, statt dauerhaft. | `test_no_rerender_without_day_change`, `test_running_timer_continues_over_midnight` |
| – | CI-Pfadfilter enthielt `insights.js`, `time-entries.js` und `quick-entry.js` nicht; Änderungen daran lösten die Qualitätsprüfung nicht aus. | – |

## Liegen gebliebene Aufgaben öffnen (Branch `fix/overdue-task-details`)

Ursache: In der Weichenstellung (`renderDayTriage`) war der Titel ein reines `<strong>` ohne Klick-Handler, `handleTriageClick` reagierte nur auf die Entscheidungs-Buttons. Zusätzlich zeigte der Aufgabendialog nur die Tage der angezeigten Woche: Das ursprüngliche Datum einer überfälligen Aufgabe aus der Vorwoche war im Dialog unsichtbar und ein Tag außerhalb der Woche nicht wählbar (B14).

| Behebung | Regressionstest |
|---|---|
| Titel jeder liegen gebliebenen Aufgabe ist ein Button (`data-triage-action="open"`), öffnet den vollständigen Dialog mit Notiz, Kategorie, Priorität, Status und Zeitbuchungen. | `test_overdue_details.py` |
| Dialog hat ein Datumsfeld „Anderes Datum“ und einen Hinweis „Liegen geblieben seit …“. Neu planen über den Dialog zählt wie in der Weichenstellung als Wanderung (`applyDeferral`). | `test_overdue_task_can_be_edited_and_rescheduled` |
| Erledigte Aufgaben in der Tagesansicht lassen sich ebenfalls öffnen. | `test_done_items_in_day_view_open_details` |
| B14 behoben: Kopien lassen sich auf jedes Datum legen. | `test_clone_can_target_next_week` (kein `xfail` mehr) |
