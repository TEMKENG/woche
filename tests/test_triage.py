"""Weichenstellung: Liegengebliebenes bekommt in der Tagesansicht eine
Entscheidung (Heute, Vorschlag, Erledigt, Loslassen), Vorschläge verteilen
nach Last und Kapazität, und ein Zähler merkt sich, wie oft eine Aufgabe
schon gewandert ist.

Heute ist in diesen Tests Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).
"""
from __future__ import annotations

import json
from datetime import datetime
from zoneinfo import ZoneInfo

import pytest

from conftest import BASE, STORAGE_KEY, confirm_completion, make_state, stored, task

BERLIN = ZoneInfo("Europe/Berlin")
TODAY = "2026-11-18"
NOW = datetime(2026, 11, 18, 9, 30, tzinfo=BERLIN)


def ms(*parts: int) -> int:
    return int(datetime(*parts, tzinfo=BERLIN).timestamp() * 1000)


def boot(page, state: dict, at: datetime = NOW, query: str = "?view=day", *, fixed_time: bool = False):
    if fixed_time:
        page.clock.set_fixed_time(at)
    else:
        page.clock.install(time=at)
    page.add_init_script(
        f"if (!sessionStorage.getItem('seeded')) {{ sessionStorage.setItem('seeded', '1');"
        f" localStorage.setItem({json.dumps(STORAGE_KEY)}, {json.dumps(json.dumps(state))}); }}"
    )
    page.goto(f"{BASE}/{query}")
    assert page.evaluate("typeof window.renderAll === 'function'")
    return page


def scenario() -> dict:
    return make_state([
        task("t1", "2026-11-17", title="Angebot schicken", estimate=60, priority="high"),
        task("t2", "2026-11-16", title="Steuer sortieren", category="finanzen", estimate=90,
             deferrals=4, createdAt=ms(2026, 11, 6, 9)),
        task("t3", "2026-11-17", title="Zahnarzt anrufen", category="gesundheit", estimate=15),
        task("a", TODAY, title="Team-Sync", estimate=45),
        task("b", "2026-11-19", title="Präsentation", estimate=150),
        task("c", "2026-11-20", title="Wochenplanung", estimate=30, category="orga"),
    ], sessions=[{"id": "s1", "taskId": "t2", "date": "2026-11-16", "seconds": 600,
                  "endedAt": "2026-11-16T10:00:00.000Z", "source": "timer", "note": "",
                  "createdAt": ms(2026, 11, 16, 11)}])


def rows(page) -> list[str]:
    return page.evaluate("[...document.querySelectorAll('[data-triage-row]')].map(r => r.dataset.triageRow)")


def click(page, action: str, task_id: str):
    page.click(f"[data-triage-action='{action}'][data-triage-id='{task_id}']")


def toast_undo(page):
    page.locator(".toast-action").click()


# --- Reine Funktionen --------------------------------------------------------

def test_collect_leftovers_filters(page):
    state = make_state([
        task("old", "2026-11-04"),                       # older than 13 days
        task("edge", "2026-11-05"),                      # exactly 13 days ago
        task("done", "2026-11-17", done=True, completedAt=1),
        task("today", TODAY),
        task("future", "2026-11-20"),
        task("open", "2026-11-17"),
        task("series", "2026-11-10", repeat={"frequency": "daily", "windowStart": "07:00",
                                              "windowEnd": "08:00", "occurrences": {}}),
    ])
    boot(page, state)
    ids = page.evaluate(f"collectLeftovers(state.tasks, '{TODAY}').map(t => t.id)")
    assert ids == ["edge", "open"]


@pytest.mark.parametrize("today, weekdays_only, expected", [
    ("2026-11-18", False, ["2026-11-19", "2026-11-20", "2026-11-21", "2026-11-22"]),
    ("2026-11-18", True, ["2026-11-19", "2026-11-20"]),
    # Friday: no weekday left this week -> next Mon–Fri
    ("2026-11-20", True, ["2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27"]),
    ("2026-11-20", False, ["2026-11-21", "2026-11-22"]),
    # Sunday: the week is over -> next Mon–Sun
    ("2026-11-22", False, [f"2026-11-{d}" for d in range(23, 30)]),
])
def test_candidate_days(page, today, weekdays_only, expected):
    boot(page, make_state([]))
    assert page.evaluate("([d, w]) => candidateDays(d, w)", [today, weekdays_only]) == expected


def test_plan_cold_start_balances_by_load(page):
    boot(page, scenario())
    plan = page.evaluate(f"""() => {{
        const left = collectLeftovers(state.tasks, '{TODAY}');
        const openByDay = {{}};
        ['2026-11-19','2026-11-20','2026-11-21','2026-11-22'].forEach(d => {{
            openByDay[d] = state.tasks.filter(t => t.day === d && !t.done);
        }});
        return planLeftovers(left, {{ todayKey: '{TODAY}', openByDay }})
            .map(e => [e.id, e.day, e.reason]);
    }}""")
    # Do has 2,5 h already, Fr 30 min; t2 has 10 min tracked (remaining time counts). High priority / large first; weekday tasks skip the weekend.
    assert plan == [
        ["t2", "2026-11-20", "lightest"],
        ["t1", "2026-11-20", "lightest"],
        ["t3", "2026-11-19", "lightest"],
    ]


def test_plan_with_capacity_prefers_earliest_fitting_day(page):
    boot(page, make_state([task("x", "2026-11-17", estimate=60), task("b", "2026-11-19", estimate=180)]))
    result = page.evaluate(f"""() => {{
        const left = collectLeftovers(state.tasks, '{TODAY}');
        const openByDay = {{ '2026-11-19': [taskById('b')], '2026-11-20': [], '2026-11-21': [], '2026-11-22': [] }};
        const fits = planLeftovers(left, {{ todayKey: '{TODAY}', openByDay, capacitySeconds: 5 * 3600 }})[0];
        const full = planLeftovers(left, {{ todayKey: '{TODAY}', openByDay, capacitySeconds: 3.5 * 3600 }})[0];
        return [fits.day, fits.reason, full.day, full.reason];
    }}""")
    assert result == ["2026-11-19", "fits", "2026-11-20", "fits"]


def test_weekend_task_may_go_to_weekend(page):
    boot(page, make_state([task("w", "2026-11-15", title="Garten")]))
    day = page.evaluate(f"""() => planLeftovers(collectLeftovers(state.tasks, '{TODAY}'), {{
        todayKey: '{TODAY}',
        openByDay: {{ '2026-11-19': [taskById('w')], '2026-11-20': [taskById('w')] }},
    }})[0].day""")
    assert day == "2026-11-21"


def test_plan_is_deterministic_on_ties(page):
    boot(page, make_state([task("x", "2026-11-17"), task("y", "2026-11-17")]))
    plans = page.evaluate(f"""() => [1, 2, 3].map(() => planLeftovers(
        collectLeftovers(state.tasks, '{TODAY}'), {{ todayKey: '{TODAY}' }}).map(e => e.day).join())""")
    assert plans[0] == plans[1] == plans[2] == "2026-11-19,2026-11-20"


@pytest.mark.parametrize("day, target, expected", [
    ("2026-11-16", TODAY, 1),          # past -> today counts
    ("2026-11-16", "2026-11-20", 1),   # past -> future counts
    ("2026-11-16", "2026-11-17", 0),   # past -> past does not
    ("2026-11-19", "2026-11-20", 0),   # replanning inside the future does not
    (TODAY, "2026-11-20", 0),          # from today does not
])
def test_apply_deferral_counts_only_from_the_past(page, day, target, expected):
    boot(page, make_state([]))
    result = page.evaluate("([d, t, today]) => applyDeferral({ day: d, deferrals: 0 }, t, today)",
                           [day, target, TODAY])
    assert result == {"day": target, "deferrals": expected}


@pytest.mark.parametrize("raw, expected", [(None, 0), ("x", 0), (-3, 0), (2.6, 3), (5000, 999), (4, 4)])
def test_normalize_deferrals(page, raw, expected):
    boot(page, make_state([]))
    t = task("n", TODAY)
    if raw is not None:
        t["deferrals"] = raw
    assert page.evaluate("t => normalizeState({ version: 1, tasks: [t], sessions: [] }).tasks[0].deferrals", t) == expected


def test_wander_age_days(page):
    boot(page, scenario())
    assert page.evaluate(f"wanderAgeDays(taskById('t2'), '{TODAY}')") == 12


# --- Oberfläche --------------------------------------------------------------

def test_panel_lists_leftovers_only_on_today(page):
    boot(page, scenario())
    assert page.is_visible("#dayTriage")
    assert rows(page) == ["t2", "t1", "t3"]
    assert "3 Aufgaben" in page.inner_text("#dayTriageIntro")
    page.click("[data-day-strip='2026-11-19']")
    page.wait_for_timeout(50)
    assert page.is_hidden("#dayTriage")
    assert page.errors == []


def test_panel_hidden_without_leftovers(page):
    boot(page, make_state([task("a", TODAY)]))
    assert page.is_hidden("#dayTriage")


def test_today_moves_counts_and_undo_restores(page):
    boot(page, scenario())
    click(page, "today", "t1")
    data = stored(page)
    t1 = next(t for t in data["tasks"] if t["id"] == "t1")
    assert (t1["day"], t1["deferrals"]) == (TODAY, 1)
    assert rows(page) == ["t2", "t3"]
    assert "Angebot schicken" in page.inner_text("#dayTaskList")
    toast_undo(page)
    t1 = next(t for t in stored(page)["tasks"] if t["id"] == "t1")
    assert (t1["day"], t1["deferrals"]) == ("2026-11-17", 0)
    assert rows(page) == ["t2", "t1", "t3"]


def test_suggested_day_button_applies_shown_day(page):
    boot(page, scenario())
    button = page.locator("[data-triage-action='suggest'][data-triage-id='t3']")
    assert button.get_attribute("data-triage-day") == "2026-11-19"
    assert "Do 19." in button.inner_text()
    button.click()
    assert page.evaluate("taskById('t3').day") == "2026-11-19"


def test_done_marks_task_done(page):
    boot(page, scenario())
    click(page, "done", "t3")
    confirm_completion(page)
    assert page.evaluate("taskById('t3').done") is True
    assert "t3" not in rows(page)


def test_let_go_removes_task_and_sessions_and_undo_restores(page):
    boot(page, scenario())
    click(page, "drop", "t2")
    data = stored(page)
    assert all(t["id"] != "t2" for t in data["tasks"])
    assert data["sessions"] == []
    toast_undo(page)
    data = stored(page)
    assert any(t["id"] == "t2" and t["deferrals"] == 4 for t in data["tasks"])
    assert [s["id"] for s in data["sessions"]] == ["s1"]
    assert page.evaluate("taskById('t2').spent") == 600


def test_distribute_all_with_single_undo(page):
    boot(page, scenario())
    page.click("#dayTriageAllBtn")
    days = page.evaluate("['t1','t2','t3'].map(id => taskById(id).day)")
    assert days == ["2026-11-20", "2026-11-20", "2026-11-19"]
    assert page.is_hidden("#dayTriage")
    assert page.evaluate("['t1','t2','t3'].map(id => taskById(id).deferrals)") == [1, 5, 1]
    assert "auf 2 Tage verteilt" in page.inner_text("#toast")
    toast_undo(page)
    assert page.evaluate("['t1','t2','t3'].map(id => taskById(id).day)") == ["2026-11-17", "2026-11-16", "2026-11-17"]
    assert page.evaluate("['t1','t2','t3'].map(id => taskById(id).deferrals)") == [0, 4, 0]


def test_distribute_button_hidden_for_single_leftover(page):
    boot(page, make_state([task("x", "2026-11-17")]))
    assert page.is_visible("#dayTriage")
    assert page.is_hidden("#dayTriageAllBtn")


def test_wanderer_hint_and_badge(page):
    boot(page, scenario())
    row = page.locator("[data-triage-row='t2']")
    assert "4× gewandert, seit 12 Tagen unterwegs" in row.inner_text()
    assert page.locator("[data-triage-row='t1'] .triage-wander").count() == 0
    click(page, "today", "t2")
    # once planned again, the card itself keeps the trace
    assert "5× gewandert" in page.inner_text("#dayTaskList")
    page.click(".view-tab[data-view='week']")
    badge = page.locator(f".day-col[data-day='{TODAY}'] .wander-badge")
    assert badge.inner_text() == "5×"
    assert badge.get_attribute("aria-label").startswith("5× gewandert")


def test_shrink_opens_editor_on_estimate(page):
    boot(page, scenario())
    click(page, "shrink", "t2")
    page.wait_for_timeout(100)
    assert page.evaluate("dom.taskDialog.open") is True
    assert page.evaluate("document.activeElement === dom.taskEstimate") is True


def test_keyboard_flow_keeps_focus_in_list(page):
    boot(page, scenario())
    page.focus("[data-triage-action='today'][data-triage-id='t2']")
    page.keyboard.press("Enter")
    assert page.evaluate("document.activeElement.dataset.triageId") == "t1"
    page.keyboard.press("Enter")
    assert page.evaluate("document.activeElement.dataset.triageId") == "t3"
    page.keyboard.press("Enter")
    assert page.is_hidden("#dayTriage")
    assert page.evaluate("document.activeElement.id") == "dayOpenTitle"


def test_buttons_have_descriptive_labels(page):
    boot(page, scenario())
    labels = page.evaluate("""[...document.querySelectorAll("[data-triage-row='t3'] [data-triage-action]")]
        .map(b => b.getAttribute('aria-label'))""")
    assert labels == [
        "„Zahnarzt anrufen“ öffnen: Details ansehen und bearbeiten",
        "„Zahnarzt anrufen“ auf heute holen",
        "„Zahnarzt anrufen“ auf Donnerstag, 19. November legen, leichtester Tag",
        "„Zahnarzt anrufen“ als erledigt markieren",
        "„Zahnarzt anrufen“ loslassen",
    ]


def test_unfinished_today_becomes_leftover_after_midnight(page):
    """Together with the day clock: what stays open tonight is waiting tomorrow."""
    boot(page, make_state([task("late", TODAY, title="Bericht")]),
         at=datetime(2026, 11, 18, 23, 59, 50, tzinfo=BERLIN))
    assert page.is_hidden("#dayTriage")
    page.clock.run_for(15_000)
    assert page.evaluate("isoDate(ui.anchor)") == "2026-11-19"
    assert rows(page) == ["late"]


def test_drag_from_past_counts_but_future_replanning_does_not(page):
    boot(page, make_state([task("p", "2026-11-16"), task("f", "2026-11-19")]), query="?view=week")
    page.evaluate("moveTask('p', '2026-11-20'); moveTask('f', '2026-11-21')")
    assert page.evaluate("[taskById('p').deferrals, taskById('f').deferrals]") == [1, 0]


def test_carry_over_counts_and_undo_restores_counter(page):
    boot(page, scenario(), query="?view=week")
    page.click("#forecastCarryBtn")
    assert page.evaluate("['t1','t2','t3'].map(id => taskById(id).deferrals)") == [1, 5, 1]
    toast_undo(page)
    assert page.evaluate("['t1','t2','t3'].map(id => [taskById(id).day, taskById(id).deferrals])") == [
        ["2026-11-17", 0], ["2026-11-16", 4], ["2026-11-17", 0]]


def test_phone_layout_has_no_horizontal_overflow(browser, server):
    ctx = browser.new_context(timezone_id="Europe/Berlin", locale="de-DE", viewport={"width": 390, "height": 844})
    try:
        page = ctx.new_page()
        boot(page, scenario())
        overflow = page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")
        assert overflow is False
        assert page.is_visible("[data-triage-action='drop'][data-triage-id='t3']")
    finally:
        ctx.close()
