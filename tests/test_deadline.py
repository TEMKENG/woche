"""Fristen mit Kipppunkt: Eine Aufgabe kann optional eine Frist haben.
woche. rechnet rückwärts aus, an welchem Tag ein Start spätestens noch reicht
– mit der Zeit, die ein Tag wirklich hat (Lücken zwischen festen Terminen,
gedeckelt durch die gelernte Kapazität, minus schon geplanter Arbeit).

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).
"""
from __future__ import annotations

from datetime import datetime

from conftest import make_state, stored, task
from test_triage import BERLIN, TODAY, boot

THU, FRI, MON = "2026-11-19", "2026-11-20", "2026-11-23"


def work_series() -> dict:
    """A fixed 08:00–18:00 block every day: 300 free minutes (07–08, 18–22) per day."""
    return {**task("work", "2026-11-01", title="Arbeit", category="arbeit", time="08:00", estimate=600),
            "repeat": {"frequency": "daily", "interval": 1, "occurrences": {}}}


def plan(page, tasks: list[dict], usable: dict, need: dict | None = None) -> dict:
    return page.evaluate("""([tasks, usable, need]) => Object.fromEntries(planDeadlines({
        tasks, todayKey: '2026-11-18', usableByDay: new Map(Object.entries(usable)),
        needOf: (t) => need ? need[t.id] : t.estimate }))""", [tasks, usable, need])


# --- Rechenkern (deadline.js) -------------------------------------------------

def test_two_deadlines_share_the_same_time(page):
    boot(page, make_state([]))
    result = plan(page, [
        task("a", TODAY, deadline=FRI, estimate=90),
        task("b", TODAY, deadline=THU, estimate=60),
    ], {TODAY: 60, THU: 60, FRI: 60})
    # The later deadline takes the latest hours (Fri 60 + Thu 30) ...
    assert result["a"]["kipp"] == THU and result["a"]["status"] == "knapp"
    # ... so the earlier one must start today.
    assert result["b"]["kipp"] == TODAY and result["b"]["status"] == "heute"


def test_not_enough_time_passed_and_far_deadlines(page):
    boot(page, make_state([]))
    result = plan(page, [
        task("big", TODAY, deadline=THU, estimate=200),
        task("old", "2026-11-16", deadline="2026-11-17", estimate=30),
        task("far", TODAY, deadline="2026-12-31", estimate=30),
        task("easy", TODAY, deadline=MON, estimate=30),
    ], {TODAY: 90, THU: 90, FRI: 60, "2026-11-21": 60, "2026-11-22": 60, MON: 60})
    assert result["big"]["status"] == "reicht-nicht" and result["big"]["shortBy"] == 20
    assert result["old"]["status"] == "vorbei"
    assert result["far"]["status"] == "weit"
    assert result["easy"]["status"] == "ok" and result["easy"]["kipp"] == MON


def test_usable_time_is_capped_by_capacity(page):
    boot(page, make_state([]))
    assert page.evaluate("""() => {
        return [usableMinutes({ gapMinutes: 600, fixedMinutes: 60, plannedMinutes: 60, capacityMinutes: 240 }),
                usableMinutes({ gapMinutes: 600, fixedMinutes: 60, plannedMinutes: 60 })];
    }""") == [120, 540]


def test_series_and_done_tasks_have_no_deadline(page):
    boot(page, make_state([]))
    result = plan(page, [
        {**task("s", TODAY, deadline=FRI), "repeat": {"frequency": "daily", "interval": 1, "occurrences": {}}},
        task("d", TODAY, deadline=FRI, done=True, completedAt=1),
    ], {TODAY: 60, THU: 60, FRI: 60})
    assert result == {}


# --- Datenmodell -----------------------------------------------------------

def test_normalize_keeps_deadline_only_on_single_tasks(page):
    boot(page, make_state([]))
    normalized = page.evaluate("""s => normalizeState(s).tasks.map(t => [t.id, t.deadline])""", make_state([
        task("a", TODAY, deadline=FRI),
        task("b", TODAY, deadline="kaputt"),
        {**task("s", TODAY, deadline=FRI), "repeat": {"frequency": "daily", "interval": 1, "occurrences": {}}},
        task("old", TODAY),
    ]))
    assert normalized == [["a", FRI], ["b", None], ["s", None], ["old", None]]


def test_export_import_keeps_the_deadline(page):
    boot(page, make_state([task("a", TODAY, deadline=FRI)]))
    imported = page.evaluate("""() => prepareImport({ app: 'woche', version: 1, tasks: state.tasks, sessions: [] })""")
    assert imported["tasks"][0]["deadline"] == FRI


# --- Bedienung ---------------------------------------------------------------

def test_dialog_sets_deadline_and_explains_the_tipping_point(page):
    boot(page, make_state([work_series(), task("tax", FRI, title="Steuererklärung", estimate=500)]))
    page.evaluate("openTaskDialog('tax')")
    page.fill("#taskDeadline", FRI)
    page.click("#saveTaskBtn")
    assert next(t for t in stored(page)["tasks"] if t["id"] == "tax")["deadline"] == FRI
    page.evaluate("openTaskDialog('tax')")
    hint = page.text_content("#taskDeadlineHint")
    # Fri 300 + Thu 200 minutes: the start must happen by Thursday.
    assert "Kipppunkt Donnerstag" in hint


def test_deadline_before_the_day_is_rejected(page):
    boot(page, make_state([task("a", FRI, title="Bericht")]))
    page.evaluate("openTaskDialog('a')")
    page.fill("#taskDeadline", THU)
    page.click("#saveTaskBtn")
    assert page.evaluate("document.getElementById('taskDialog').open")
    assert next(t for t in stored(page)["tasks"] if t["id"] == "a").get("deadline") is None


def test_series_dialog_has_no_deadline_field(page):
    boot(page, make_state([work_series()]))
    page.evaluate("openTaskDialog('work')")
    assert page.is_hidden("#deadlineField")


def test_quick_entry_reads_bis_before_day_words(page):
    boot(page, make_state([]))
    parse = "t => parseQuickEntry(t, { todayKey: '2026-11-18', baseDay: '2026-11-18' })"
    tax = page.evaluate(parse, "Steuer bis fr 3h")
    assert (tax["title"], tax["day"], tax["deadline"], tax["estimate"]) == ("Steuer", TODAY, FRI, 180)
    both = page.evaluate(parse, "Angebot morgen bis 23.11.")
    assert (both["day"], both["deadline"]) == (THU, MON)
    prayer = page.evaluate(parse, "Freitagsgebet bis später")
    assert prayer["title"] == "Freitagsgebet bis später" and prayer["deadline"] is None


def test_day_view_shows_tipping_points_and_starts_today(page):
    boot(page, make_state([work_series(),
                           task("tax", FRI, title="Steuererklärung", estimate=500, deadline=FRI),
                           task("calm", FRI, title="Lesen", estimate=30, deadline=MON)]))
    rows = page.eval_on_selector_all("#dayDeadlinesList [data-deadline-row]", "els => els.map(e => e.dataset.deadlineRow)")
    assert rows == ["tax"]  # "calm" has days of air and stays quiet
    assert "spätestens morgen anfangen" in page.text_content("#dayDeadlinesList")
    page.click("[data-deadline-action='today'][data-deadline-id='tax']")
    tax = next(t for t in stored(page)["tasks"] if t["id"] == "tax")
    assert tax["day"] == TODAY and tax.get("deferrals", 0) == 0
    assert tax["deadline"] == FRI


def test_tipping_point_moves_at_midnight(page):
    state = make_state([work_series(), task("tax", FRI, title="Steuererklärung", estimate=500, deadline=FRI)])
    boot(page, state, at=datetime(2026, 11, 18, 23, 59, 50, tzinfo=BERLIN))
    assert "spätestens morgen" in page.text_content("#dayDeadlinesList")
    page.clock.run_for(15_000)
    page.wait_for_function("document.getElementById('dayDeadlinesList').textContent.includes('heute anfangen')")


def test_weichenstellung_never_suggests_after_the_deadline(page):
    boot(page, make_state([task("late", "2026-11-17", title="Angebot", deadline=THU),
                           task("busy", THU, title="Viel", estimate=400)]))
    suggestion = page.get_attribute("[data-triage-action='suggest'][data-triage-id='late']", "data-triage-day")
    assert suggestion is not None and suggestion <= THU
    assert "Frist Do" in page.text_content("[data-triage-row='late']")


def test_passed_deadline_is_named_in_the_weichenstellung(page):
    boot(page, make_state([task("late", "2026-11-16", title="Antrag", deadline="2026-11-17")]))
    assert "Frist vorbei" in page.text_content("[data-triage-row='late']")
    assert page.locator("[data-triage-action='suggest'][data-triage-id='late']").count() == 0


def test_forecast_is_unchanged_by_deadlines(page):
    tasks = [task("a", THU, title="A", estimate=120), task("b", FRI, title="B", estimate=60)]
    boot(page, make_state(tasks), query="?view=week")
    before = page.evaluate("JSON.stringify(currentForecast())")
    page.evaluate("state.tasks.find(t => t.id === 'a').deadline = '2026-11-20'; renderAll();")
    assert page.evaluate("JSON.stringify(currentForecast())") == before


def test_render_cost_stays_small(page):
    tasks = [task(f"t{i}", "2026-11-%02d" % (18 + i % 10), title=f"Aufgabe {i}", estimate=30,
                  deadline="2026-12-%02d" % (1 + i % 9)) for i in range(400)]
    boot(page, make_state(tasks + [work_series()]))
    elapsed = page.evaluate("() => { const t = performance.now(); for (let i = 0; i < 5; i++) deadlineModel(); return (performance.now() - t) / 5; }")
    assert elapsed < 40, elapsed
