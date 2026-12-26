---
name: cloud-geraet
description: Git-Arbeit zwischen einem Gerät und einer Cloud-Sitzung, VM oder einem Container übertragen. Verwenden, wenn ein lokales Repository isoliert bearbeitet, ein kleiner Git-Bundle übertragen oder ein Ergebnis ohne Checkout in den ursprünglichen Arbeitsbaum zurückgeführt werden soll.
---

# Cloud ↔ Gerät

Den Arbeitsbaum auf dem Gerät erhalten und nur die benötigten Git-Objekte übertragen. Die folgenden Befehle verwenden eine POSIX-Shell. In anderen Shells Variablen und Pfade entsprechend setzen.

## 1. Umgebung prüfen

- Das gewünschte Repository aus Auftrag und aktuellem Verzeichnis bestimmen. Mit `git rev-parse --show-toplevel` bestätigen. Bei mehreren möglichen Quellen die Zuordnung vor Änderungen klären.
- Auf jeder Seite den lokal gültigen Pfad verwenden. Für die Beispiele bezeichnet `$repo` das erreichbare Quellrepository, `$work` ein neues temporäres Klonverzeichnis, `$base` die vereinbarte Basis und `$topic` einen neuen Arbeitsbranch. Verfügbare Werkzeuge und Freigaben prüfen. Keine festen Mounts, Plattformen oder Branch-Namen voraussetzen.
- Projektanweisungen lesen. `git -C "$repo" status -sb`, `git -C "$repo" worktree list` und `git -C "$repo" rev-parse --verify "$base^{commit}"` prüfen. Die ermittelte Commit-ID als `$start` festhalten. Ein Klon enthält nur committete Änderungen. Falls lokale Änderungen gebraucht werden, zuerst ihre Übernahme klären. Keine fremden Dateien verschieben, stagen oder zurücksetzen.

## 2. Isoliert arbeiten

Bei lokal erreichbarer Quelle im freigegebenen Arbeitsbereich klonen. Einen frischen, mit `git check-ref-format --branch "$topic"` geprüften Namen wählen.

```sh
git clone --quiet --no-checkout --no-hardlinks -- "$repo" "$work"
git -C "$work" switch -c "$topic" "$start"
```

Build, Lint und gezielte Tests aus der Projektanleitung ableiten. Plattformgebundene Prüfungen auf dem passenden Gerät ausführen. Bei Submodulen oder Git LFS prüfen, welche zusätzlichen Inhalte tatsächlich verfügbar und freigegeben sind. Ausgaben auf Zusammenfassungen und relevante Fehler begrenzen. Nur mit Auftrag committen, mit der Git-Identität des Benutzers.

## 3. Ergebnis zurückführen

Ohne Commit-Auftrag Änderungen im Klon erhalten und dessen Ort sowie `git diff --stat` und neue Dateien melden. Ein Fetch überträgt ausschließlich Commits.

Bei freigegebener Rückgabe einen neuen, unbenutzten Zielbranch `$result` wählen. Bei vorhandener Referenz anhalten. Auf dem Gerät aus dem dort sichtbaren Klon holen.

```sh
git -C "$repo" fetch --no-tags "$work" "refs/heads/$topic:refs/heads/$result"
```

Bei getrennten Dateisystemen nur über einen autorisierten Kanal übertragen. Haben beide Seiten den Basiscommit, auf der sendenden Seite ein inkrementelles Bundle an einem neuen temporären Ort `$bundle` erstellen. Fehlende Basis zuerst aus einer genehmigten Quelle beschaffen. Vor einem vollständigen Transfer Umfang und Freigabe prüfen.

```sh
git -C "$work" bundle create "$bundle" "$start..refs/heads/$topic"
git -C "$work" bundle list-heads "$bundle"
```

Auf der Empfangsseite `$bundle` auf die empfangene Datei setzen. Nur nach erfolgreicher Prüfung fortfahren.

```sh
git -C "$repo" bundle verify "$bundle"
git -C "$repo" fetch --no-tags "$bundle" "refs/heads/$topic:refs/heads/$result"
```

Bei fehlenden Schreibrechten die Rückgabe mit einem autorisierten Werkzeug auf dem Gerät durchführen. Keine Sperrdateien löschen oder Schutzmaßnahmen umgehen.

## 4. Ergebnis prüfen

Commit-ID des Zielbranches mit dem Quellbranch vergleichen. `git -C "$repo" diff --stat "$start" "$result"` und `git -C "$repo" status -sb` prüfen. Branch, Commit, Tests und offene Einschränkungen melden. Nur eigene temporäre Dateien nach gesicherter Übergabe entfernen. Checkout im ursprünglichen Arbeitsbaum, Merge und Push jeweils nur mit Auftrag.
