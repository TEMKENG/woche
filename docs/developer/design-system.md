# Designsystem „Wochenblatt“ / „Nachtausgabe“

`woche.` sieht aus wie eine ruhige Wochenzeitung:
- **Papier, Linie, Tinte.** Tiefe entsteht zuerst durch Linien und Papiertöne, erst dann durch Schatten.
- **Ein einziges Licht:** Limette steht für „jetzt“ bzw. „empfohlen“.

Alle Farben, Abstände und Bewegungen kommen aus den Tokens in `:root` (`styles.css`, Anfang). Der Dark Mode („Nachtausgabe“) definiert nur diesen Block neu, und zwar zweimal: für `prefers-color-scheme: dark` und für `:root[data-theme="dark"]`.

## Regeln

1. **Nie feste Farbwerte in Komponenten.** Komponenten lesen semantische Tokens (`--bg`, `--surface`, `--ink`, `--muted`, `--line`, `--lime`, `--danger` …).
2. **Feste Flächen brauchen feste Tinte.** Wo eine Fläche in beiden Themes gleich hell bleibt, z. B. der Knopf des laufenden Timers, steht der Text in `--on-paper-fixed` auf `--paper-fixed` und nie in `--ink`.
   - Hintergrund: `--ink` ist im Dark Mode elfenbeinfarben. Genau so entstand der „Stoppen“-Fehler mit einem Kontrast von 1,06:1, behoben in `ui/premium-user-experience`.
   - Auf Limette steht immer `--on-accent`.
3. **Eine Kopfgrammatik für alle Ansichten.**
   - Aufbau: Kicker (`.section-kicker`), dann Display-Überschrift (`--display`, negative Laufweite, Zeilenhöhe ≤ 1), dann ein kurzer Lead in `--muted`, Navigation rechts.
   - Kalender und Ideen nutzen denselben oberen Abstand wie Tag, Woche und Rückblick.
4. **Bänder statt Karten für Assistenten in der Woche.** Wochen-Wetter und Wiederkehr-Gedächtnis sind redaktionelle Bänder mit `border-top: 2px solid var(--ink)`.
   - Karten mit farbigem Seitenstrich bleiben Entscheidungen vorbehalten (Weichenstellung, Lückenlotse, Kipppunkt).
   - **Kein neues dauerhaftes Panel in der Tagesansicht.** Neue Funktionen bekommen dort höchstens eine ruhige Zeile.
5. **Touch:**
   - Unter `@media (pointer: coarse)` bekommt jedes kleine Bedienelement eine Trefferfläche von mindestens 44 × 44 px über ein unsichtbares `::after`, ohne das Layout zu verschieben.
   - Neue kleine Knöpfe werden in diese Liste aufgenommen.
6. **Kein horizontaler Überlauf** zwischen 320 und 1500 px.
   - Zwischen 621 und 1010 px zeigt die Ansichtsnavigation nur Icons. Die Beschriftung bleibt für Screenreader erhalten, dazu kommt ein `title` mit Tastenkürzel.
7. **Bewegung nur mit Bedeutung.**
   - Erlaubte Anlässe: Eintreten einer Ansicht, Abhaken, Verschieben, auslaufender Rückgängig-Balken im Toast, Zykluslinie im Wiederkehr-Gedächtnis.
   - Dauer und Kurven kommen aus `--dur-*` und `--ease-*`.
   - Jede Animation hat einen Fallback unter `prefers-reduced-motion: reduce`.
8. **Teure Effekte sparsam.** Der Dialog-Hintergrund nutzt einen Papierschleier mit 2 px Unschärfe statt eines großflächigen 5-px-Blurs.
9. **Zahlen** in Kennzahlen, Uhren und Zählern nutzen `font-variant-numeric: tabular-nums`.

## Prüfen

- `python tests/audit.py` führt axe-core über Tag, Woche, Rückblick und Aufgabendialog aus und schreibt `tests/reports/axe.json`.
- `tests/test_design.py` prüft Mindestschriftgrößen, Überschriftenhierarchie und Kontraste.
- Neue Ansichten in hell **und** dunkel bei 1440, 1024, 820 und 390 px ansehen. Dabei auf Überlauf (`scrollWidth` > `clientWidth`) und auf den Kontrast fester Flächen achten.
