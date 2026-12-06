"""Fokusmodus nur für heute: Auswählen und Starten geht ausschließlich mit
Aufgaben, die für den heutigen Kalendertag geplant sind. Zukünftige und
liegen gebliebene Aufgaben sind über keinen Weg startbar (Auswahl, Suche,
Lückenlotse, Play-Knopf, direkte Aufrufe). Serientermine von heute und auf
heute verschobene Termine zählen, ein laufender Timer von gestern läuft weiter.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).
"""
from __future__ import annotations

from datetime import datetime

from conftest import make_state, stored, task
from test_triage import BERLIN, TODAY, boot, ms


def week(**kw) -> dict:
    return make_state([
        task("late", "2026-11-17", title="Angebot schicken"),
        task("a", TODAY, title="Team-Sync", estimate=45),
        task("a2", TODAY, title="Steuer sortieren", category="finanzen"),
        task("b", "2026-11-19", title="Präsentation bauen"),
        task("c", "2026-11-20", title="Zahnarzt anrufen", category="gesundheit"),
    ], **kw)


def options(page) -> list[str]:
    return page.eval_on_selector_all("#focusTaskSelect option", "els => els.map(e => e.value).filter(Boolean)")


def timer_task(page):
    return page.evaluate("state.activeTimer && state.activeTimer.taskId")


def test_week_select_offers_only_today(page):
    boot(page, week(), query="?view=week")
    assert options(page) == ["a", "a2"]
    assert page.eval_on_selector_all("#focusTaskSelect optgroup", "els => els.map(e => e.label)") == ["Heute · Mi, 18. Nov"]
    assert not page.errors


def test_future_and_overdue_tasks_cannot_start(page):
    boot(page, week(), query="?view=week")
    page.evaluate("activateFocusTask(taskById('b'))")
    assert timer_task(page) is None
    assert "anderen Tag" in page.text_content("#toast")
    page.evaluate("activateFocusTask(taskById('late'))")
    assert timer_task(page) is None
    assert "liegen geblieben" in page.text_content("#toast")


def test_stored_future_focus_is_ignored_and_never_started(page):
    boot(page, week(focusTaskId="b"), query="?view=week")
    # The panel shows today's first task instead of the stored future one …
    assert page.input_value("#focusTaskSelect") == "a"
    page.click("#focusToggle")
    assert timer_task(page) == "a"


def test_rendering_and_browsing_never_change_the_stored_focus(page):
    boot(page, week(focusTaskId="b"), query="?view=week")
    page.keyboard.press("ArrowRight")
    page.keyboard.press("ArrowRight")
    page.keyboard.press("ArrowLeft")
    data = stored(page)
    assert data is None or data["focusTaskId"] == "b"


def test_day_view_of_another_day_keeps_today_focus_and_hides_play(page):
    boot(page, week())
    page.keyboard.press("ArrowRight")  # Thursday
    assert page.text_content("#dayFocusTaskTitle") == "Team-Sync"
    assert "gilt für heute" in page.text_content("#dayFocusHint")
    assert page.locator("[data-day-focus-id='b']").count() == 0
    page.keyboard.press("t")
    assert page.locator("[data-day-focus-id='a']").count() == 1


def test_series_occurrence_today_and_moved_occurrence_are_focusable(page):
    state = week()
    state["tasks"] += [
        task("pray", "2026-11-16", title="Mittagsgebet", category="glaube",
             repeat={"frequency": "daily", "interval": 1, "occurrences": {}}),
        task("karate", "2026-11-16", title="Karate", category="familie",
             repeat={"frequency": "weekly", "interval": 1, "weekdays": [2],  # Tuesday
                     "occurrences": {"2026-11-17": {"day": TODAY}}}),
    ]
    boot(page, state, query="?view=week")
    ids = options(page)
    assert "pray~2026-11-18" in ids
    assert "karate~2026-11-17" in ids  # moved from Tuesday onto today
    assert "pray~2026-11-19" not in ids
    page.evaluate("activateFocusTask(taskById('karate~2026-11-17'))")
    assert timer_task(page) == "karate~2026-11-17"


def test_search_finds_future_tasks_but_cannot_pick_them(page):
    boot(page, week(), query="?view=week")
    page.fill("#focusSearch", "präsentation")
    assert page.locator("#focusResults [data-focus-pick]").count() == 0
    assert page.locator("#focusResults [data-focus-open='b']").count() == 1
    assert "nicht heute" in page.text_content("#focusResults")
    page.press("#focusSearch", "Enter")
    assert page.evaluate("state.focusTaskId") != "b"
    page.click("#focusResults [data-focus-open='b']")
    assert page.evaluate("document.getElementById('taskDialog').open")
    assert page.input_value("#taskTitle") == "Präsentation bauen"


def test_search_lists_today_first(page):
    state = week()
    state["tasks"].append(task("z", "2026-11-16", title="Steuer Belege"))
    boot(page, state, query="?view=week")
    page.fill("#focusSearch", "steuer")
    first = page.eval_on_selector("#focusResults button", "b => b.dataset.focusPick || b.dataset.focusOpen")
    assert first == "a2"


def test_plan_for_today_action_makes_a_future_task_focusable(page):
    boot(page, week(), query="?view=week")
    page.evaluate("activateFocusTask(taskById('b'))")
    page.click("#toast .toast-action")
    b = next(t for t in stored(page)["tasks"] if t["id"] == "b")
    assert b["day"] == TODAY
    assert b.get("deferrals", 0) == 0  # pulling forward is not wandering
    assert "b" in options(page)


def test_guard_runs_before_a_running_timer_is_stopped(page):
    boot(page, week(), query="?view=week")
    page.click("#focusToggle")
    assert timer_task(page) == "a"
    page.evaluate("activateFocusTask(taskById('c'))")
    assert timer_task(page) == "a"


def test_timer_from_yesterday_keeps_running_after_midnight(page):
    state = week(activeTimer={"taskId": "late", "startedAt": ms(2026, 11, 17, 23, 30)})
    boot(page, state, at=datetime(2026, 11, 18, 0, 10, tzinfo=BERLIN), query="?view=week")
    assert page.input_value("#focusTaskSelect") == "late"
    assert page.text_content("#focusToggleLabel").strip() == "Stoppen"
    page.click("#focusToggle")
    assert timer_task(page) is None
    sessions = [s for s in stored(page)["sessions"] if s["taskId"] == "late"]
    assert {s["date"] for s in sessions} == {"2026-11-17", "2026-11-18"}


def test_gap_pilot_pick_is_guarded(page):
    boot(page, week())
    page.evaluate("pickGapSuggestion('c')")
    assert page.evaluate("state.focusTaskId") != "c"


def test_two_tabs_on_different_weeks_do_not_write_back_and_forth(page, context):
    """Before: renderFocus saved a new focus while rendering, so two tabs on
    different weeks could answer each other's storage event forever."""
    boot(page, week(focusTaskId="b"), query="?view=week")
    other = context.new_page()
    other.clock.install(time=datetime(2026, 11, 18, 9, 30, tzinfo=BERLIN))
    other.goto(page.url.split("?")[0] + "?view=week&week=2026-11-25")
    counter = """() => { window.__writes = 0; const set = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k, v) { if (k === 'woche.tracker.v1') window.__writes++; return set.call(this, k, v); }; }"""
    page.evaluate(counter)
    other.evaluate(counter)
    page.click("#focusToggle")  # one real change: start the timer
    page.click("#focusToggle")  # and stop it
    other.wait_for_timeout(600)
    page.wait_for_timeout(600)
    assert page.evaluate("window.__writes") == 2
    assert other.evaluate("window.__writes") == 0
    other.close()
