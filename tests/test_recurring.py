"""Wiederkehrende Aufgaben: eine Regel (Serie), daraus abgeleitete Termine,
Ausnahmen pro Termin (überspringen, verschieben, einzeln ändern) und
Änderungen an der Serie, die erledigte Termine nicht umschreiben.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).
"""
from __future__ import annotations

import json

from conftest import confirm_completion, make_state, show_view, stored, task
from test_triage import boot

MON, TUE, WED, FRI = "2026-11-16", "2026-11-17", "2026-11-18", "2026-11-20"
NEXT_MON, NEXT_FRI = "2026-11-23", "2026-11-27"


def karate(**rule) -> dict:
    repeat = {"frequency": "weekly", "interval": 1, "weekdays": [1, 5], "occurrences": {}}
    repeat.update(rule)
    return task("k", MON, title="Karate der Kinder", category="familie", estimate=60, repeat=repeat)


def keys(page, repeat: dict, start: str, frm: str, to: str) -> list[str]:
    return page.evaluate("([r, s, f, t]) => ruleKeys(r, s, f, t)", [repeat, start, frm, to])


def board_ids(page) -> list[str]:
    return page.eval_on_selector_all("#board [data-task-id]", "els => els.map(e => e.dataset.taskId)")


# --- Regel-Logik ---------------------------------------------------------------

def test_rule_expansion(page):
    boot(page, make_state([]))
    assert keys(page, {"frequency": "daily", "interval": 1}, MON, MON, "2026-11-19") == [MON, TUE, WED, "2026-11-19"]
    assert keys(page, {"frequency": "daily", "interval": 3}, MON, "2026-11-17", "2026-11-25") == [
        "2026-11-19", "2026-11-22", "2026-11-25"]
    assert keys(page, {"frequency": "weekly", "interval": 1, "weekdays": [1, 5]}, MON, MON, "2026-11-29") == [
        MON, FRI, NEXT_MON, NEXT_FRI]
    # every 2 weeks is anchored to the start week, not to the calendar week parity
    assert keys(page, {"frequency": "weekly", "interval": 2, "weekdays": [2]}, TUE, MON, "2026-12-20") == [
        TUE, "2026-12-01", "2026-12-15"]
    # monthly on the 31st falls back to the last day of shorter months
    assert keys(page, {"frequency": "monthly", "interval": 1, "monthDay": 31}, "2026-01-31", "2026-01-01", "2026-05-31") == [
        "2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30", "2026-05-31"]
    assert keys(page, {"frequency": "weekly", "interval": 1, "weekdays": [1, 5], "until": "2026-11-23"}, MON, MON, "2026-12-31") == [
        MON, FRI, NEXT_MON]


def test_daylight_saving_switch_has_no_gaps_or_doubles(page):
    boot(page, make_state([]))
    spring = keys(page, {"frequency": "daily", "interval": 1}, "2026-03-27", "2026-03-27", "2026-03-31")
    autumn = keys(page, {"frequency": "daily", "interval": 1}, "2026-10-23", "2026-10-23", "2026-10-27")
    assert spring == ["2026-03-27", "2026-03-28", "2026-03-29", "2026-03-30", "2026-03-31"]
    assert autumn == ["2026-10-23", "2026-10-24", "2026-10-25", "2026-10-26", "2026-10-27"]
    weekly = keys(page, {"frequency": "weekly", "interval": 1, "weekdays": [7]}, "2026-03-22", "2026-03-22", "2026-04-05")
    assert weekly == ["2026-03-22", "2026-03-29", "2026-04-05"]


def test_invalid_rules_are_repaired_or_dropped(page):
    boot(page, make_state([]))
    result = page.evaluate("""() => normalizeState({ tasks: [
        { id: 'a', title: 'A', day: '2026-11-16', repeat: { frequency: 'weekly', weekdays: [9, 'x'] } },
        { id: 'b', title: 'B', day: '2026-11-16', repeat: { frequency: 'yearly' } },
        { id: 'c', title: 'C', day: '2026-11-16', repeat: { frequency: 'daily', interval: 500, until: '2020-01-01' } },
    ] }).tasks.map(t => t.repeat && [t.repeat.frequency, t.repeat.interval, t.repeat.weekdays || null, t.repeat.until])""")
    assert result == [["weekly", 1, [1], None], None, ["daily", 99, None, None]]


# --- Anlegen ------------------------------------------------------------------------

def test_create_karate_monday_and_friday(page):
    boot(page, make_state([]), query="?view=week")
    page.click(f"#board [data-add-day='{MON}']")
    page.fill("#taskTitle", "Karate der Kinder")
    page.select_option("#taskCategory", "familie")
    page.select_option("#taskEstimate", "60")
    page.select_option("#taskRepeat", "weekly")
    # Monday is preselected from the start day; add Friday
    assert page.get_attribute("#repeatWeekdays [data-weekday='1']", "aria-pressed") == "true"
    page.click("#repeatWeekdays [data-weekday='5']")
    assert "Jeden Montag und Freitag" in page.text_content("#repeatNote")
    page.click("#saveTaskBtn")

    series = [t for t in stored(page)["tasks"] if t["title"] == "Karate der Kinder"]
    assert len(series) == 1
    assert series[0]["repeat"]["weekdays"] == [1, 5]
    sid = series[0]["id"]
    assert [i for i in board_ids(page) if i.startswith(sid)] == [f"{sid}~{MON}", f"{sid}~{FRI}"]
    page.click("#nextWeek")
    assert [i for i in board_ids(page) if i.startswith(sid)] == [f"{sid}~{NEXT_MON}", f"{sid}~{NEXT_FRI}"]
    badge = page.get_attribute(f"#board [data-task-id='{sid}~{NEXT_MON}'] .repeat-badge", "title")
    assert "Jeden Montag und Freitag" in badge


def test_no_duplicates_on_rerender_and_reload(page):
    boot(page, make_state([karate()]), query="?view=week")
    page.evaluate("renderAll(); renderAll();")
    page.reload()
    ids = board_ids(page)
    assert ids.count(f"k~{MON}") == 1 and ids.count(f"k~{FRI}") == 1
    assert len(stored(page)["tasks"]) == 1


# --- Einzelne Termine ----------------------------------------------------------------

def test_edit_only_one_occurrence(page):
    boot(page, make_state([karate()]), query="?view=week")
    page.click(f"#board [data-task-id='k~{FRI}'] .task-title")
    assert page.is_visible("#occurrenceScope")
    assert page.is_checked("#occurrenceScope input[value='occurrence']")
    assert page.is_hidden("#repeatRule")
    page.fill("#taskTitle", "Karate – Gürtelprüfung")
    page.select_option("#taskEstimate", "120")
    page.click("#saveTaskBtn")
    assert page.evaluate(f"taskById('k~{FRI}').title") == "Karate – Gürtelprüfung"
    assert page.evaluate(f"taskById('k~{FRI}').estimate") == 120
    assert page.evaluate(f"taskById('k~{MON}').title") == "Karate der Kinder"
    series = stored(page)["tasks"][0]
    assert series["title"] == "Karate der Kinder"
    assert series["repeat"]["occurrences"][FRI]["title"] == "Karate – Gürtelprüfung"


def test_move_one_occurrence_keeps_id_and_bookings(page):
    state = make_state([karate()], sessions=[{"id": "s1", "taskId": f"k~{FRI}", "date": WED, "seconds": 600,
                                             "endedAt": "2026-11-18T08:00:00.000Z", "source": "manual", "note": ""}])
    boot(page, state, query="?view=week")
    page.evaluate(f"moveTask('k~{FRI}', '2026-11-19')")
    assert f"k~{FRI}" in board_ids(page)
    assert page.evaluate(f"taskById('k~{FRI}').day") == "2026-11-19"
    day_of = page.eval_on_selector(f"#board [data-task-id='k~{FRI}']", "el => el.closest('[data-day]').dataset.day")
    assert day_of == "2026-11-19"
    assert page.evaluate(f"taskById('k~{FRI}').spent") == 600
    # refuse a day that already has an occurrence of the same series
    page.evaluate(f"moveTask('k~{FRI}', '{MON}')")
    assert page.evaluate(f"taskById('k~{FRI}').day") == "2026-11-19"
    page.reload()
    assert page.evaluate(f"taskById('k~{FRI}').day") == "2026-11-19"


def test_skip_occurrence_with_undo_and_persistence(page):
    boot(page, make_state([karate()]), query="?view=week")
    page.click(f"#board [data-task-id='k~{FRI}'] .task-title")
    page.click("#skipOccurrenceBtn")
    assert not page.errors, page.errors
    assert stored(page)["tasks"][0]["repeat"]["occurrences"][FRI]["skipped"]
    assert page.locator(f"#board .is-cancelled[data-task-id='k~{FRI}']").count() == 1
    page.reload()
    assert "storniert" in page.locator(f"#board [data-task-id='k~{FRI}']").inner_text()
    assert stored(page)["tasks"][0]["repeat"]["occurrences"][FRI]["skipped"] is True
    page.evaluate(f"openTaskDialog('k~{MON}')")
    page.click("#skipOccurrenceBtn")
    page.locator(".toast-action").click()
    assert page.locator(f"#board .is-cancelled[data-task-id='k~{MON}']").count() == 0


def test_series_edit_does_not_rewrite_completed_occurrence(page):
    boot(page, make_state([karate()]), query="?view=week")
    page.click(f"#board [data-check-id='k~{MON}']")
    confirm_completion(page, duration="60")
    page.evaluate(f"openTaskDialog('k~{FRI}', null, {{ scope: 'series' }})")
    assert page.is_visible("#repeatRule")
    page.fill("#taskTitle", "Karate (neue Halle)")
    page.select_option("#taskEstimate", "90")
    page.click("#saveTaskBtn")
    assert page.evaluate(f"taskById('k~{MON}').title") == "Karate der Kinder"
    assert page.evaluate(f"taskById('k~{MON}').estimate") == 60
    assert page.evaluate(f"taskById('k~{FRI}').title") == "Karate (neue Halle)"
    calibration_estimates = page.evaluate("completedEntries(state.tasks).map(e => e.estimate)")
    assert calibration_estimates == [60]


def test_change_rule_keeps_history(page):
    state = make_state([karate()])
    state["tasks"][0]["repeat"]["occurrences"] = {MON: {"done": True, "completedAt": 1, "spent": 0}}
    boot(page, state, query="?view=week")
    page.evaluate(f"openTaskDialog('k~{FRI}', null, {{ scope: 'series' }})")
    page.click("#repeatWeekdays [data-weekday='5']")   # remove Friday
    page.click("#repeatWeekdays [data-weekday='3']")   # add Wednesday
    page.click("#saveTaskBtn")
    ids = [i for i in board_ids(page) if i.startswith("k~")]
    assert ids == [f"k~{MON}", f"k~{WED}"]
    assert page.evaluate(f"taskById('k~{MON}').done") is True


def test_end_series_from_occurrence(page, monkeypatch=None):
    state = make_state([karate()])
    state["tasks"][0]["repeat"]["occurrences"] = {MON: {"done": True, "completedAt": 1, "spent": 0}}
    boot(page, state, query="?view=week")
    page.on("dialog", lambda d: d.accept())
    page.evaluate(f"openTaskDialog('k~{FRI}')")
    page.click("#endSeriesBtn")
    assert stored(page)["tasks"][0]["repeat"]["until"] == "2026-11-19"
    assert [i for i in board_ids(page) if i.startswith("k~")] == [f"k~{MON}"]
    page.click("#nextWeek")
    assert not [i for i in board_ids(page) if i.startswith("k~")]


def test_series_cannot_silently_become_single_task(page):
    boot(page, make_state([karate()]), query="?view=week")
    page.evaluate(f"openTaskDialog('k~{FRI}', null, {{ scope: 'series' }})")
    assert page.is_disabled("#taskRepeat option[value='none']")


# --- Kompatibilität ------------------------------------------------------------------

def test_legacy_daily_window_series_still_works(page):
    legacy = task("r", MON, title="Mittagsgebet", repeat={
        "frequency": "daily", "windowStart": "12:30", "windowEnd": "13:30",
        "occurrences": {TUE: {"done": True, "completedAt": 1, "spent": 120}}})
    sessions = [{"id": "s", "taskId": f"r~{TUE}", "date": TUE, "seconds": 120,
                 "endedAt": "2026-11-17T12:00:00.000Z", "source": "timer", "note": ""}]
    boot(page, make_state([legacy], sessions=sessions), query="?view=week")
    assert len([i for i in board_ids(page) if i.startswith("r~")]) == 7
    assert "12:30–13:30" in page.text_content(f"#board [data-task-id='r~{WED}'] .repeat-badge")
    assert page.evaluate(f"taskById('r~{TUE}').done") is True
    saved = stored(page) or json.loads(json.dumps(make_state([legacy])))
    page.reload()
    assert page.evaluate(f"taskById('r~{TUE}').spent") == 120


def test_import_accepts_weekly_series_with_bookings(page):
    boot(page, make_state([]), query="?view=week")
    payload = make_state([karate()], sessions=[{"id": "s", "taskId": f"k~{FRI}", "date": FRI, "seconds": 900,
                                                "endedAt": "2026-11-20T16:00:00.000Z", "source": "manual", "note": ""}])
    count = page.evaluate("p => prepareImport(p).sessions.length", payload)
    assert count == 1


def test_occurrences_show_in_review_statistics(page):
    state = make_state([karate()])
    state["tasks"][0]["repeat"]["occurrences"] = {MON: {"done": True, "completedAt": 1, "spent": 0}}
    boot(page, state, query="?view=week")
    show_view(page, "review")
    assert "Familie" in page.text_content("#categoryList")
    assert "Karate der Kinder" in page.text_content("#completedList")
