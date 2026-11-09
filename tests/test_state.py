"""Persistenz: Laden, Normalisieren, Export/Import, beschädigte Daten.

Tests mit xfail(strict=True) belegen einen Befund aus dem Bericht.
Wird der Fehler behoben, schlägt der Test als XPASS fehl: dann die
Markierung entfernen.
"""
import json
import random
import time

import pytest

from conftest import STORAGE_KEY, make_state, open_app, show_view, stored, task

@pytest.mark.xfail(strict=True, raises=AssertionError, reason="B07: completedAt/createdAt null wird beim Laden zu 0")
def test_export_import_roundtrip_is_identical(page):
    open_app(page)
    exported = page.evaluate("""() => JSON.parse(JSON.stringify({
        app: 'woche', version: 1, tasks: state.tasks, sessions: state.sessions,
        focusTaskId: state.focusTaskId, activeTimer: state.activeTimer }))""")
    back = page.evaluate("p => normalizeState(p)", exported)
    assert back["tasks"] == exported["tasks"]
    assert back["sessions"] == exported["sessions"]


def test_open_task_completed_at_after_reload(page):
    """Belegt B07 konkret: offene Aufgabe hat nach Neuladen completedAt = 0."""
    open_app(page, make_state([task("a", "2026-11-09")]))
    assert page.evaluate("state.tasks[0].completedAt") == 0


@pytest.mark.xfail(strict=True, raises=AssertionError, reason="B06: beschädigte Daten werden ohne Sicherung überschrieben")
def test_corrupted_storage_is_backed_up(page):
    broken = '{"version":1,"tasks":[{"id":"x","title":"Wichtig"'  # abgeschnitten
    open_app(page, raw=broken)
    show_view(page, "week")
    page.locator("#board [data-check-id]").first.click()  # irgendeine Aktion -> saveState
    keys = page.evaluate("Object.keys(localStorage)")
    backups = [k for k in keys if k != STORAGE_KEY and page.evaluate("k => localStorage.getItem(k)", k) == broken]
    assert backups, f"Originaldaten verloren, Schlüssel: {keys}"


def test_corrupted_storage_is_replaced_by_demo_week(page):
    """Ist-Verhalten zu B06: nach der ersten Aktion steht die Beispielwoche im Speicher."""
    broken = '{"version":1,"tasks":[{"id":"x","title":"Wichtig"'
    open_app(page, raw=broken)
    show_view(page, "week")
    page.locator("#board [data-check-id]").first.click()
    data = stored(page)
    assert data and any(t["id"].startswith("seed-") for t in data["tasks"])


@pytest.mark.xfail(strict=True, raises=AssertionError, reason="B08: Timer älter als 7 Tage wird verworfen, die Zeit geht verloren")
def test_old_running_timer_is_not_lost(page):
    started = int((time.time() - 8 * 86400) * 1000)
    s = make_state([task("a", "2026-11-09")], activeTimer={"taskId": "a", "startedAt": started})
    open_app(page, s)
    recorded = page.evaluate("state.activeTimer !== null || state.tasks[0].spent > 0 || state.sessions.length > 0")
    assert recorded


@pytest.mark.xfail(strict=True, raises=AssertionError, reason="B05: Hinweis sagt 'aktuelle Woche', ersetzt werden aber alle Daten")
def test_import_warning_names_full_replacement(page, tmp_path):
    open_app(page)
    file = tmp_path / "import.json"
    file.write_text(json.dumps(make_state([task("neu", "2026-11-10")])), encoding="utf-8")
    messages = []
    page.on("dialog", lambda d: (messages.append(d.message), d.accept()))
    page.set_input_files("#importInput", str(file))
    page.wait_for_timeout(400)
    assert page.evaluate("state.tasks.length") == 1  # alles ersetzt
    assert messages and "alle" in messages[0].lower(), messages


def test_import_replaces_all_weeks(page, tmp_path):
    """Ist-Verhalten zu B05: Aufgaben aus anderen Wochen verschwinden beim Import."""
    s = make_state([task("alt1", "2026-10-05"), task("alt2", "2026-11-09")])
    open_app(page, s)
    file = tmp_path / "import.json"
    file.write_text(json.dumps(make_state([task("neu", "2026-11-10")])), encoding="utf-8")
    page.on("dialog", lambda d: d.accept())
    page.set_input_files("#importInput", str(file))
    page.wait_for_timeout(400)
    assert [t["id"] for t in stored(page)["tasks"]] == ["neu"]


def test_import_of_broken_file_keeps_data(page, tmp_path):
    s = make_state([task("a", "2026-11-09")])
    open_app(page, s)
    file = tmp_path / "kaputt.json"
    file.write_text("{nicht json", encoding="utf-8")
    page.set_input_files("#importInput", str(file))
    page.wait_for_timeout(400)
    assert [t["id"] for t in stored(page)["tasks"]] == ["a"]


def test_xss_in_title_and_notes_is_escaped(page):
    evil = '<img src=x onerror="window.__xss=1">'
    s = make_state([task("a", "2026-11-09", title=evil, notes=evil, done=True, completedAt=1),
                    task("b", "2026-11-09", title=evil)],
                   sessions=[{"id": "s1", "taskId": "a", "date": "2026-11-09", "seconds": 120,
                              "endedAt": "2026-11-09T10:00:00Z"}], focusTaskId="b")
    open_app(page, s, query="?week=2026-11-09")
    for view in ("day", "week", "review"):
        show_view(page, view)
    page.evaluate("openTaskDialog('a')")
    page.wait_for_timeout(200)
    assert page.evaluate("window.__xss") is None


def _random_value(rng: random.Random, depth: int = 0):
    choices = [None, True, False, 0, -1, 1e12, "x" * rng.randint(0, 200), "2026-11-09",
               "2026-02-30", "<b>", [], {}, float("nan")]
    if depth < 2:
        choices += [[_random_value(rng, depth + 1) for _ in range(rng.randint(0, 3))],
                    {k: _random_value(rng, depth + 1) for k in rng.sample(
                        ["id", "title", "day", "done", "spent", "estimate", "category",
                         "priority", "taskId", "seconds", "date", "startedAt"], 3)}]
    return rng.choice(choices)


def test_fuzz_normalize_state_never_breaks_rendering(page):
    open_app(page)
    rng = random.Random(46)
    cases = []
    for _ in range(300):
        tasks = []
        for _ in range(rng.randint(0, 6)):
            t = task(rng.choice(["a", "b", "a", "id with space", ""]), rng.choice(["2026-11-09", "2026-02-30", "x", None]))
            for key in rng.sample(list(t.keys()), rng.randint(0, 4)):
                t[key] = _random_value(rng)
            tasks.append(t)
        sessions = [{"id": "s", "taskId": rng.choice(["a", "b", "zzz"]), "seconds": _random_value(rng),
                     "date": _random_value(rng), "endedAt": _random_value(rng)} for _ in range(rng.randint(0, 3))]
        cases.append({"tasks": tasks, "sessions": sessions, "activeTimer": _random_value(rng),
                      "focusTaskId": rng.choice(["a", "b", None, 5])})
    # NaN ist kein gültiges JSON; als String übergeben
    payload = json.dumps(cases, allow_nan=True).replace("NaN", "null")
    failures = page.evaluate("""raw => {
        const out = [];
        const keep = state;
        JSON.parse(raw).forEach((c, i) => {
            try {
                state = normalizeState(c);
                renderAll();
                if (state.tasks.some(t => !isISODate(t.day) || !t.title)) out.push([i, 'ungueltige Aufgabe behalten']);
            } catch (e) {
                if (e.message !== 'Ungültiges Datenformat') out.push([i, String(e)]);
            }
        });
        state = keep;
        return out;
    }""", payload)
    assert failures == []
    assert page.errors == []
