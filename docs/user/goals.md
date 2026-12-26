# Ziele (Idee → Ziel → Aufgaben)

Mit dem **Ziele-System** entwickelt sich ein loser Gedanke aus der Ideen-Inbox zu einem längerfristigen Vorhaben, aus dem du Schritt für Schritt konkrete Aufgaben ableitest.

---

## 1. Eine Idee in ein Ziel umwandeln

1. Öffne die Ansicht **Ideen** (`5`).
2. Klicke bei einer offenen Idee auf **In Ziel umwandeln** (oder öffne die Idee und wähle dort **In Ziel umwandeln**).
3. `woche.` übernimmt **Titel, Notiz und Kategorie** verlustfrei und wechselt direkt in die Ansicht **Ziele** (`6`).

- **Kein Duplikat:** Die Umwandlung ist idempotent – dieselbe Idee erzeugt niemals mehrere Ziele.
- **Lebenszyklus bleibt sauber:** Bereits archivierte oder in eine einzelne Aufgabe umgewandelte Ideen werden nicht ungefragt in ein Ziel verwandelt.

---

## 2. Ziele verwalten

In der Ansicht **Ziele** (`6`) siehst du alle deine längerfristigen Vorhaben als **Zielatlas**:

- **Links der Zielindex:** eine kompakte Zeile pro Ziel mit Fortschrittsring, Status, Kategorie, Anzahl offener Aufgaben und Zieldatum. Ein Ausrufezeichen markiert Ziele, deren Zeitplan nicht mehr reicht. Mit den Pfeiltasten wechselst du zwischen Zielen.
- **Rechts das gewählte Ziel:** Titel, Notiz, Aktionen, Aufgabenmosaik (ein Quadrat pro Aufgabe: erledigt, überfällig, eingeplant, ohne Tag) und die gruppierten Aufgaben.
- **Oben Kennzahlen:** aktive Ziele, offene Aufgaben (davon ohne Tag) und Erledigungsquote der aktiven Ziele.
- **Sortierung:** nach Status und Zieldatum (Standard, mit Statusgruppen), geringstem Fortschritt, meisten offenen Aufgaben, letzter Änderung oder Titel.
- **Handy und schmale Fenster:** Zuerst erscheint der Index; ein Tipp auf ein Ziel zeigt das Detail, **Alle Ziele** führt zurück.

- **Neues Ziel direkt anlegen:** Klicke oben rechts auf **+ Neues Ziel**.
- **Status wählen:** Jedes Ziel hat genau einen Status:
  - **Aktiv** – du arbeitest aktuell daran
  - **Pausiert** – bewusst zurückgestellt, bleibt aber sichtbar
  - **Erreicht** – abgeschlossen
  - **Archiviert** – aus dem aktiven Alltag ausgeblendet
- **Optionales Zieldatum:** Hilft dir bei der Orientierung, wann du ankommen möchtest.
- **Filtern & Suchen:** Filter-Buttons nach Status sowie Volltext- und `#Kategorie`-Suche.

---

## 3. Aufgaben aus einem Ziel ableiten & verknüpfen

Alle Aufgaben behalten ihre Zielverknüpfung. Erst mit einem bewusst gewählten Planungstag erscheinen sie in Tag, Woche und Kalender.

- **Direkt aus dem Ziel:** Klicke auf einer Zielkarte auf **+ Aufgabe**. Der Aufgabendialog öffnet sich mit vorausgewähltem Ziel, passender Kategorie und **Ungeplant lassen** als Standard. Die Aufgabe bleibt beim Ziel, ohne Tagesauslastung. Mit **Für einen Tag einplanen** wählst du ausdrücklich einen Kalendertag.
- **Bestehende Aufgabe zuordnen:** Öffne eine beliebige Aufgabe und wähle im Feld **Ziel** das gewünschte Ziel (oder *Kein Ziel*, um die Zuordnung wieder aufzuheben).
- **Auf einen Blick erkennbar:** Verknüpfte Aufgaben zeigen in der Tages- und Wochenansicht ein dezentes **Ziel-Schild**. Ein Klick darauf springt direkt zum Ziel.

---

### Viele Aufgaben im Blick behalten

Das gewählte Ziel gliedert Aufgaben in **Eingeplant**, **Noch ohne Tag** und **Erledigt**, jeweils mit Anzahl. Ab acht Aufgaben erscheint ein **Aufgabenfilter**, der die Listen sofort auf passende Titel eingrenzt. Aufgaben mit offenem Vorgänger tragen den Hinweis **wartet**. Die Gruppen lassen sich unabhängig ein- und ausklappen; erledigte Aufgaben sind zunächst zugeklappt. Lange Gruppen scrollen innerhalb der Karte, während Zielname und Fortschritt darüber sichtbar bleiben. Die gewählte Gruppendarstellung bleibt während der Sitzung bei Aktualisierungen erhalten.

Mit **Aufgabentitel kopieren** übernimmst du alle gerade sichtbaren Titel – einschließlich erledigter und ungeplanter Aufgaben – mit einer Aufgabe pro Zeile. Bei aktivem Aufgabenfilter werden nur die Treffer kopiert. Jede Gruppe (Eingeplant, Noch ohne Tag, Erledigt) hat im Kopf eine eigene Schaltfläche **Kopieren** für genau diese Aufgaben. Falls der Browser die Zwischenablage blockiert, erscheint ein Dialog mit bereits markiertem Text zum manuellen Kopieren.

## 4. Ziele verschachteln (Unterziele & Hierarchie)

Ziele lassen sich beliebig tief gliedern – etwa ein Lebensziel mit mehreren Etappenzielen und konkreten Teilschritten:

- **Unterziel anlegen:** Klicke auf einer Zielkarte auf **+ Unterziel** oder wähle im Ziel-Dialog ein **Übergeordnetes Ziel**.
- **Verschieben per Drag & Drop:** Ziehe ein Ziel in der linken Liste auf ein anderes Ziel. Beim Ziehen eines Unterziels erscheint oben zusätzlich die Ablagefläche **Auf oberste Ebene herauslösen**.
- **Verschieben per Menü (auch auf Android):** Auf jeder Zielkarte kannst du über **Verschieben nach** ein neues Oberziel wählen oder mit **Herauslösen** auf die oberste Ebene zurückkehren.
- **Aggregierter Fortschritt:** Ein Oberziel fasst den Fortschritt aller Aufgaben seiner Unterziele automatisch zusammen (ohne Aufgaben zählt der Anteil erreichter direkter Unterziele).
- **Sicheres Löschen & Sync:** Zyklen werden verhindert. Beim Löschen eines Oberziels bleiben alle Unterziele und Aufgaben erhalten; die Synchronisation übernimmt die Hierarchie vollständig.

## 5. Fortschritt & sicheres Löschen

- **Ehrlicher Fortschritt:** Der Fortschrittsbalken (`3 von 5 Aufgaben erledigt · 60 %`) wird immer direkt aus den tatsächlich verknüpften Aufgaben berechnet – nichts kann auseinanderlaufen.
- **Bewusste Entscheidung:** Auch wenn alle Aufgaben eines Ziels erledigt sind, bleibt der Zielstatus deine bewusste Entscheidung (*Erreicht* setzt du selbst).
- **Aufgaben bleiben sicher:** Wenn du ein Ziel löschst, werden deine Aufgaben **niemals** mitgelöscht – es wird lediglich die Zielverknüpfung gelöst (inkl. *Rückgängig*).

## 5. Zielcockpit

Mit **Cockpit** öffnest du für das gewählte Ziel eine umfassende Übersicht. Sie ist optional und verändert nichts, solange du keine Abhängigkeit bearbeitest. Details: [Zielcockpit](goal-cockpit.md).

## Wiederkehrende Aufgaben im Ziel und in der Idee

Unter **Wiederkehrend** erscheint jede Serie einmal mit ihrem Rhythmus, der Zahl der erledigten Termine und dem nächsten offenen Termin ab heute. Verschobene und übersprungene Termine werden berücksichtigt. Der Titel öffnet die Serie, **Nächster Termin** öffnet die einzelne Wiederholung. Mit dem Kreis erledigst du nur diesen Termin. Gibt es keinen bevorstehenden Termin, entfällt der Kreis.

In Tag und Woche führt die Verknüpfung am Termin zurück zum Ziel oder zur Idee. Der Fortschritt des Ziels zählt verknüpfte Aufgaben. Einzelne Wiederholungen zählen innerhalb ihrer Serie.

## Icons wählen

Im Dialog einer Idee, eines Ziels oder einer Aufgabe **Icon wählen** öffnen. Nach einem Begriff suchen, etwa „Buch“, und das Symbol auswählen. **Kein Icon** entfernt es. Beim Umwandeln einer Idee bleibt das Icon erhalten. Neue Aufgaben kopieren es einmalig; spätere Änderungen am Ziel ändern bestehende Aufgaben nicht.

Über **Alle Kategorien** kannst du die Auswahl filtern. Suche auch nach einer der 15 Standardkategorien wie „Glaube“, „Haushalt“ oder „Finanzen“. Die 200 Symbole sind lokal eingebettet: Google Material Symbols Outlined, `@material-symbols/svg-400` 0.31.0, [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Der Lizenztext liegt in `MATERIAL-SYMBOLS-LICENSE.txt` im Repository.
