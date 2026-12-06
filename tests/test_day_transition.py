"""Automatischer Tageswechsel: die offene App springt nach Mitternacht selbst
auf den neuen Tag – ohne Reload, ohne Sekunden-Polling, über Zeitzonen und
Sommer-/Winterzeit hinweg.

Die Zeit wird mit Playwrights Fake-Clock gesteuert: `run_for` lässt Timer
regulär ablaufen, `set_system_time` springt wie ein Rechner, der aus dem
Ruhezustand kommt oder ein eingefrorener Hintergrund-Tab.
"""
from __future__ import annotations

import json
from datetime import datetime
from zoneinfo import ZoneInfo

import pytest

from conftest import BASE, STORAGE_KEY, make_state, show_view, task

BERLIN = ZoneInfo("Europe/Berlin")


def local(tz: ZoneInfo, *parts: int) -> datetime:
    return datetime(*parts, tzinfo=tz)


def boot(page, at: datetime, state: dict | None = None, query: str = "?view=day"):
    """Installs the fake clock at `at` and opens the app with an optional state."""
    page.clock.install(time=at)
    if state is not None:
        page.add_init_script(
            f"localStorage.setItem({json.dumps(STORAGE_KEY)}, {json.dumps(json.dumps(state))})"
        )
    page.goto(f"{BASE}/{query}")
    assert page.evaluate("typeof window.renderAll === 'function'")
    return page


def day_header(page) -> dict:
    return page.evaluate("""() => ({
        eyebrow: dom.dayEyebrow.textContent,
        heading: dom.dayHeading.textContent,
        sub: dom.daySubheading.textContent,
        anchor: isoDate(ui.anchor),
        strip: [...document.querySelectorAll('.day-strip-item.is-today')].map(b => b.dataset.dayStrip),
        // Hidden views are drawn when shown: open the week as the user would, then go back.
        board: (() => {
            const view = ui.view;
            ui.view = 'week'; applyView('week');
            const days = [...document.querySelectorAll('.day-col.is-today')].map(c => c.dataset.day);
            ui.view = view; applyView(view);
            return days;
        })(),
        todayDisabled: dom.dayTodayBtn.disabled,
    })""")


EMPTY = make_state([])


def test_17_to_18_november_without_reload(page):
    state = make_state([task("a", "2026-11-17"), task("b", "2026-11-18", title="Neuer Tag")])
    boot(page, local(BERLIN, 2026, 11, 17, 23, 59, 50), state)
    before = day_header(page)
    assert before["anchor"] == "2026-11-17"
    assert before["heading"] == "Dienstag."
    assert before["eyebrow"] == "Heute"
    page.evaluate("window.__marker = 'same-document'")

    page.clock.run_for(15_000)

    after = day_header(page)
    assert after["anchor"] == "2026-11-18"
    assert after["heading"] == "Mittwoch."
    assert after["sub"] == "18. November."
    assert after["eyebrow"] == "Heute"
    assert after["todayDisabled"] is True
    assert after["strip"] == ["2026-11-18"]
    assert after["board"] == ["2026-11-18"]
    assert "Neuer Tag" in page.inner_text("#dayTaskList")
    # Same document: no reload happened.
    assert page.evaluate("window.__marker") == "same-document"
    assert page.errors == []


def test_change_happens_at_midnight_not_before(page):
    boot(page, local(BERLIN, 2026, 11, 17, 23, 0, 0), EMPTY)
    page.clock.run_for("59:58")
    assert day_header(page)["anchor"] == "2026-11-17"
    page.clock.run_for(3_000)
    assert day_header(page)["anchor"] == "2026-11-18"


def test_week_view_rolls_into_new_week(page):
    # Sonntag 22.11. -> Montag 23.11.: KW 47 -> KW 48
    boot(page, local(BERLIN, 2026, 11, 22, 23, 59, 55), EMPTY, query="?view=week")
    assert page.inner_text("#kwLabel") == "KW 47"
    page.clock.run_for(10_000)
    assert page.inner_text("#kwLabel") == "KW 48"
    assert page.evaluate("[...document.querySelectorAll('.day-col.is-today')].map(c => c.dataset.day)") == ["2026-11-23"]
    assert page.evaluate("dom.todayBtn.disabled") is True


def test_review_and_metrics_follow_new_week(page):
    state = make_state([task("old", "2026-11-22", done=True, completedAt=1),
                        task("new", "2026-11-23")])
    boot(page, local(BERLIN, 2026, 11, 22, 23, 59, 55), state, query="?view=review")
    assert page.inner_text("#reviewKwLabel") == "KW 47"
    page.clock.run_for(10_000)
    assert page.inner_text("#reviewKwLabel") == "KW 48"
    # The week metrics live in the week view, which is drawn when it is shown.
    show_view(page, "week")
    assert page.inner_text("#totalMetric").strip() == "/ 1"
    assert page.inner_text("#doneMetric").strip() == "0"


def test_deliberately_chosen_day_is_kept(page):
    boot(page, local(BERLIN, 2026, 11, 17, 23, 59, 50), EMPTY)
    page.click("[data-day-strip='2026-11-20']")
    page.wait_for_timeout(50)
    page.clock.run_for(15_000)
    info = day_header(page)
    assert info["anchor"] == "2026-11-20"
    assert info["eyebrow"] == "Tagesansicht"
    # but the "today" marker moved on
    assert info["strip"] == ["2026-11-18"]


def test_inactive_tab_catches_up_on_return(page):
    boot(page, local(BERLIN, 2026, 11, 17, 21, 0, 0), EMPTY)
    # The machine sleeps / the tab is frozen: wall clock jumps, no timer fires.
    # The fake clock runs in real time until paused; leave room for a slow page load.
    page.clock.pause_at(local(BERLIN, 2026, 11, 17, 21, 1, 0))
    page.clock.set_system_time(local(BERLIN, 2026, 11, 19, 8, 30, 0))
    assert day_header(page)["anchor"] == "2026-11-17"
    page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    info = day_header(page)
    assert info["anchor"] == "2026-11-19"
    assert info["heading"] == "Donnerstag."


@pytest.mark.parametrize("event", ["focus", "pageshow"])
def test_focus_and_pageshow_also_check(page, event):
    boot(page, local(BERLIN, 2026, 11, 17, 21, 0, 0), EMPTY)
    # The fake clock runs in real time until paused; leave room for a slow page load.
    page.clock.pause_at(local(BERLIN, 2026, 11, 17, 21, 1, 0))
    page.clock.set_system_time(local(BERLIN, 2026, 11, 18, 7, 0, 0))
    page.evaluate(f"window.dispatchEvent(new Event('{event}'))")
    assert day_header(page)["anchor"] == "2026-11-18"


def test_capped_recheck_catches_missed_timeout(page):
    """Without any event, the hourly re-check still notices the new day."""
    boot(page, local(BERLIN, 2026, 11, 17, 21, 0, 0), EMPTY)
    # The fake clock runs in real time until paused; leave room for a slow page load.
    page.clock.pause_at(local(BERLIN, 2026, 11, 17, 21, 1, 0))
    page.clock.set_system_time(local(BERLIN, 2026, 11, 18, 7, 0, 0))
    page.clock.fast_forward("01:00:05")
    assert day_header(page)["anchor"] == "2026-11-18"


@pytest.mark.parametrize("tz_name", ["America/New_York", "Asia/Kolkata", "Pacific/Auckland", "UTC"])
def test_local_midnight_in_other_time_zones(browser, server, tz_name):
    tz = ZoneInfo(tz_name)
    ctx = browser.new_context(timezone_id=tz_name, locale="de-DE", viewport={"width": 1440, "height": 1000})
    try:
        page = ctx.new_page()
        boot(page, local(tz, 2026, 11, 17, 23, 59, 50), EMPTY)
        assert day_header(page)["anchor"] == "2026-11-17"
        page.clock.run_for(15_000)
        assert day_header(page)["anchor"] == "2026-11-18"
    finally:
        ctx.close()


@pytest.mark.parametrize("start, expected_hours", [
    ((2026, 3, 29, 0, 0, 0), 23),   # Sommerzeit: 23-Stunden-Tag
    ((2026, 10, 25, 0, 0, 0), 25),  # Winterzeit: 25-Stunden-Tag
    ((2026, 11, 17, 0, 0, 0), 24),
])
def test_ms_until_next_day_respects_dst(page, start, expected_hours):
    boot(page, local(BERLIN, 2026, 1, 1, 12, 0, 0), EMPTY)
    epoch_ms = int(local(BERLIN, *start).timestamp() * 1000)
    assert page.evaluate("t => msUntilNextLocalDay(new Date(t))", epoch_ms) == expected_hours * 3600 * 1000


@pytest.mark.parametrize("night, before, after", [
    ((2026, 3, 28, 23, 59, 50), "2026-03-28", "2026-03-29"),
    ((2026, 3, 29, 23, 59, 50), "2026-03-29", "2026-03-30"),
    ((2026, 10, 24, 23, 59, 50), "2026-10-24", "2026-10-25"),
    ((2026, 10, 25, 23, 59, 50), "2026-10-25", "2026-10-26"),
])
def test_transition_on_dst_nights(page, night, before, after):
    boot(page, local(BERLIN, *night), EMPTY)
    assert day_header(page)["anchor"] == before
    page.clock.run_for(15_000)
    assert day_header(page)["anchor"] == after


def test_long_dst_day_does_not_switch_early(page):
    # 25.10.: 25 Stunden. Nach 24 Stunden ist es erst 23:00 desselben Tages.
    boot(page, local(BERLIN, 2026, 10, 25, 0, 0, 1), EMPTY)
    for _ in range(24):  # hour by hour, every capped re-check fires
        page.clock.fast_forward("01:00:00")
    assert day_header(page)["anchor"] == "2026-10-25"
    page.clock.fast_forward("01:00:00")
    assert day_header(page)["anchor"] == "2026-10-26"


def test_running_timer_continues_over_midnight(page):
    started = int(local(BERLIN, 2026, 11, 17, 23, 50, 0).timestamp() * 1000)
    state = make_state([task("a", "2026-11-17", title="Nachtschicht", estimate=60)],
                       activeTimer={"taskId": "a", "startedAt": started}, focusTaskId="a")
    boot(page, local(BERLIN, 2026, 11, 17, 23, 59, 0), state)
    page.clock.run_for("02:00")
    assert page.evaluate("state.activeTimer") == {"taskId": "a", "startedAt": started}
    # 11 minutes elapsed in total; the timer task stays in focus in the header panel.
    assert page.inner_text("#focusClock").startswith("0:11:")
    assert day_header(page)["anchor"] == "2026-11-18"
    # Stopping later splits the session at midnight (existing behaviour).
    page.evaluate("document.querySelector('#focusToggle').click()")
    assert page.evaluate("state.activeTimer") is None
    split = page.evaluate("Object.fromEntries(state.sessions.map(s => [s.date, s.seconds]))")
    assert split["2026-11-17"] == 600
    # After midnight the fake clock keeps running in real time: allow runner latency.
    assert set(split) == {"2026-11-17", "2026-11-18"} and abs(split["2026-11-18"] - 60) <= 3


def test_open_dialog_and_draft_survive_midnight(page):
    boot(page, local(BERLIN, 2026, 11, 17, 23, 59, 50), EMPTY)
    page.fill("[data-quick-entry='day'] input", "Steuer morgen 1h")
    page.evaluate("openTaskDialog()")
    page.fill("#taskTitle", "Halb getippt")
    page.clock.run_for(15_000)
    assert page.evaluate("dom.taskDialog.open") is True
    assert page.input_value("#taskTitle") == "Halb getippt"
    assert page.input_value("[data-quick-entry='day'] input") == "Steuer morgen 1h"
    assert page.evaluate("dom.timeEntryDate.max") == "2026-11-18"


def test_no_rerender_without_day_change(page):
    """No timer: no interval runs and nothing is re-rendered during quiet hours."""
    boot(page, local(BERLIN, 2026, 11, 17, 10, 0, 0), make_state([task("a", "2026-11-17")]))
    page.evaluate("""() => {
        window.__mutations = 0;
        new MutationObserver(m => { window.__mutations += m.length; })
          .observe(document.querySelector('#board'), { childList: true, subtree: true });
        new MutationObserver(m => { window.__mutations += m.length; })
          .observe(document.querySelector('#dayTaskList'), { childList: true, subtree: true });
    }""")
    page.clock.run_for("03:00:00")  # fast now: without a timer no 1 s tick exists
    assert page.evaluate("window.__mutations") == 0


def test_no_network_requests_on_day_change(page):
    boot(page, local(BERLIN, 2026, 11, 17, 23, 59, 50), EMPTY)
    requests: list[str] = []
    page.on("request", lambda r: requests.append(r.url))
    page.clock.run_for(15_000)
    assert day_header(page)["anchor"] == "2026-11-18"
    assert requests == []


def test_storage_unchanged_by_day_change(page):
    state = make_state([task("a", "2026-11-17")])
    boot(page, local(BERLIN, 2026, 11, 17, 23, 59, 50), state)
    before = page.evaluate("k => localStorage.getItem(k)", STORAGE_KEY)
    page.clock.run_for(15_000)
    assert page.evaluate("k => localStorage.getItem(k)", STORAGE_KEY) == before


@pytest.mark.parametrize("anchor, previous, view, follows", [
    ("2026-11-17", "2026-11-17", "day", True),
    ("2026-11-20", "2026-11-17", "day", False),
    ("2026-11-20", "2026-11-17", "week", True),    # same week shown
    ("2026-11-24", "2026-11-17", "week", False),   # next week chosen on purpose
    ("2026-11-10", "2026-11-17", "review", False),
    ("2026-11-19", "2026-11-22", "review", True),
])
def test_follow_anchor_rules(page, anchor, previous, view, follows):
    boot(page, local(BERLIN, 2026, 11, 18, 0, 0, 1), EMPTY)
    result = page.evaluate(
        "([a, p, v]) => followAnchor(parseISODate(a), p, v, new Date()) !== null",
        [anchor, previous, view],
    )
    assert result is follows
