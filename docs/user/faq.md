# Häufige Fragen & Einschränkungen

Hier findest du schnelle Antworten auf typische Fragen aus dem Alltag – und eine ehrliche Übersicht, wo `woche.` bewusst Grenzen zieht.

---

## Häufige Fragen

### Warum kann ich eine Aufgabe von morgen oder gestern nicht im Fokus starten?
Der Fokusmodus gehört bewusst dem **Heute**, damit dein Fokus-Panel ruhig bleibt und nicht mit künftigen Aufgaben überläuft. Wenn du eine Aufgabe eines anderen Tages jetzt bearbeiten möchtest, klicke im Hinweis einfach auf **Auf heute legen** (mit *Rückgängig*) oder nutze **Heute anfangen** unter *Fristen im Blick*.

### Warum zeigt das Wochen-Wetter noch „Prognose lernt noch“?
Das Wochen-Wetter rechnet ausschließlich mit deinem eigenen Tempo statt mit Fantasiewerten. Es startet nach **5 erledigten Aufgaben mit erfasster Zeit**. Deine übliche Tageskapazität berechnet `woche.` ab **5 Tagen mit erfasster Arbeit**.

### Verliere ich meine Daten, wenn ich den Browser schließe oder Windows neu starte?
Nein. Deine Daten bleiben dauerhaft erhalten. Wenn du `woche.` über `windows/start.bat` startest, liegen sie zusätzlich in einer gemeinsamen Datei auf deinem Computer – selbst das Löschen von Browser-Daten nimmt sie dann nicht mit. Eine wöchentliche Sicherung über **`…` → Daten exportieren** bleibt für externe Backups trotzdem sinnvoll.

### Werden meine Daten in eine Cloud oder an eine KI geschickt?
Nein. Die Planung läuft lokal auf deinem Computer. Aktivierst du den Handyzugriff, erhält der verbundene Browser die offenen Aufgaben des ausgewählten Tages über das lokale Netzwerk. Zeitfaktor, Wochen-Wetter, Lückenlotse, Kipppunkt und Sehendes Umplanen sind reine lokale Berechnungen auf deinen eigenen Daten.

### Wie pflege ich Gebetszeiten?
Gebetszeiten legst du am besten als **tägliche wiederkehrende Aufgabe mit fester Uhrzeit** in der Kategorie **Glaube & Gebet** an. Wenn sich die Uhrzeit im Jahresverlauf verschiebt, passt du einfach die Serie (oder einzelne Tage) an. Eine automatische Berechnung nach Standort ist bewusst nicht eingebaut, damit keine Standortdaten benötigt werden und alles ohne Internet funktioniert.

### Wie verschiebe ich Aufgaben auf dem Handy oder ohne Maus?
Drücke bei einer offenen Aufgabe **`M`** oder tippe direkt auf das **Verschieben-Symbol** an der Aufgabe: Es öffnet sich **Sehendes Umplanen** mit allen Tagen der Woche, Auslastung und 1-Klick-Alternativtag. Alternativ kannst du den Tag jederzeit im Aufgabendialog oder über die Weichenstellung ändern.

### Warum stehen beim Löschen einer Aufgabe im Dialog kein „Rückgängig“?
Beim *Loslassen* in der Weichenstellung und beim *Verschieben* bietet der Hinweis direkt **Rückgängig** an. Beim endgültigen **Löschen** im Aufgabendialog fragt `woche.` vorher per Bestätigung nach – eine anschließende Rückgängig-Schaltfläche gibt es dort derzeit nicht. Über **`…` → Sicherungen der gemeinsamen Datei** kannst du im Notfall dennoch einen früheren Stand wiederherstellen.

---

### Die Seite zeigt „KW 46“ und eine leere Woche und reagiert nicht. Was tun?

Dann läuft meist noch ein **älterer lokaler Server**, etwa aus dem Autostart, während `woche.` inzwischen aktualisiert wurde. Seit dieser Version erkennt `windows/start.bat` das selbst und startet den alten Server automatisch neu. Die Seite zeigt außerdem oben den Hinweis **„woche. konnte nicht starten.“** statt still nicht zu reagieren.

Wenn es trotzdem einmal passiert:
1. `windows/beenden.bat` ausführen,
2. `windows/start.bat` ausführen,
3. die Seite mit `Strg+F5` neu laden.

**Deine Daten sind davon nicht betroffen.** Solange die App nicht startet, schreibt sie auch nichts.

### Beim Installieren erscheint „Auf den Windows Installer-Dienst konnte nicht zugegriffen werden“

Das passiert, wenn `woche.` schon als **`.msi`** installiert ist und du danach das **`setup.exe`** startest. Das Setup versucht dann, die MSI-Version zu entfernen. Weil sie für alle Benutzer installiert wurde, braucht das Administratorrechte.

Lösung: Bleib bei einer Variante.
- **Bei der MSI-Version bleiben:** kein `setup.exe` mehr ausführen.
- **Zur Setup-Version wechseln:** erst unter *Einstellungen → Apps → woche. → Deinstallieren* entfernen, dann `setup.exe` starten.

Deine Daten in `%LOCALAPPDATA%\woche` bleiben dabei erhalten.

## Alltagsrelevante Einschränkungen

- **Handy ohne Installation** – Öffne in der Desktop-App **Daten und Optionen → Handy verbinden** und scanne den QR-Code im selben vertrauenswürdigen WLAN. Der [Handyzugriff](data-backup-and-restore.md#aufgaben-am-handy-bearbeiten) dauert bis zu 60 Minuten. Unabhängige Installationen kannst du über **Export → Import → Zusammenführen** abgleichen.
- **Verzögerung zwischen verschiedenen Browsern:** Zwischen Tabs *desselben* Browsers erscheinen Änderungen sofort. Zwischen zwei *verschiedenen* Browsern (z. B. Chrome und Edge) dauert der Abgleich höchstens wenige Sekunden.
- **Timer und Fokus je Browser:** Ein laufender Timer in Chrome ist in Firefox oder Edge nicht zu sehen.
- **Horizont von 21 Tagen:** Kipppunkte und Frist-Dominoeffekte beim Sehenden Umplanen rechnen bis zu **21 Tage** im Voraus. Weiter entfernte Fristen werden ruhig als *„noch weit weg“* angezeigt.
- **Wiederkehrende Aufgaben:** Du kannst entweder einen einzelnen Termin oder die gesamte Serie ändern (erledigte Termine bleiben dabei geschützt). Eine Option „Dieser und alle folgenden Termine“ gibt es nicht – dafür kannst du die Serie ab einem Tag beenden und neu anlegen.
- **Windows-Server:** Der mitgelieferte lokale Starter (`windows/start.bat`) ist für Windows gedacht. Auf anderen Systemen lässt sich `index.html` zwar im Browser öffnen, dann allerdings ohne gemeinsamen Speicher zwischen Browsern und ohne automatische Sicherungen.
- **Dunkelmodus-Hinweis:** Im Dunkelmodus ist die Beschriftung „Stoppen“ des Fokus-Knopfs derzeit etwas kontrastarm.
