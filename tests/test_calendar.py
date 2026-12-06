"""Kalender und zeitliche Bindung: feste Termine (Uhrzeit + Dauer) und
flexible Aufgaben, Priorität strikt getrennt von der Zeit.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).
"""
from __future__ import annotations

import pytest

from conftest import make_state, show_view, stored, task
from test_triage import boot

MON, WED, FRI = "2026-11-16", "2026-11-18", "2026-11-20"


def week() -> dict:
    return make_state([
        task("meet", WED, title="Team-Meeting", time="10:00", estimate=60, priority="low"),
        task("call", WED, title="Kundencall", time="10:30", estimate=45, priority="high"),
        task("proj", WED, title="Projekt Atlas", estimate=120, priority="high"),
        task("shop", WED, title="Einkaufen", category="haushalt", estimate=30, priority="low"),
        task("old", MON, title="Angebot schicken"),
        {**task("k", "2026-11-02", title="Karate der Kinder", category="familie", estimate=60, time="16:30"),
         "repeat": {"frequency": "weekly", "interval": 1, "weekdays": [1, 5], "occurrences": {}}},
    ])


# --- reine Funktionen ---------------------------------------------------------------

def test_layout_lanes_and_conflicts(page):
    boot(page, make_state([]))
    result = page.evaluate("""layoutBlocks([
        { id: 'a', start: 600, end: 660 }, { id: 'b', start: 630, end: 675 },
        { id: 'c', start: 700, end: 720 }, { id: 'd', start: 660, end: 690 }])
        .map(b => [b.id, b.lane, b.lanes, b.conflicts.sort().join(',')])""")
    assert result == [["a", 0, 2, "b"], ["b", 1, 2, "a,d"], ["d", 0, 2, "b"], ["c", 0, 1, ""]]


def test_month_grid_starts_monday_and_has_six_weeks(page):
    boot(page, make_state([]))
    grid = page.evaluate("monthGrid('2026-11-18')")
    assert len(grid) == 42 and grid[0] == "2026-10-26" and grid[-1] == "2026-12-06"
    assert "2026-11-01" in grid and "2026-11-30" in grid


def test_time_is_validated_and_kept(page):
    boot(page, make_state([]))
    times = page.evaluate("""normalizeState({ tasks: [
        { id: 'a', title: 'A', day: '2026-11-18', time: '16:30' },
        { id: 'b', title: 'B', day: '2026-11-18', time: '25:00' },
        { id: 'c', title: 'C', day: '2026-11-18' }] }).tasks.map(t => t.time)""")
    assert times == ["16:30", None, None]


# --- Priorität und Zeit getrennt -------------------------------------------------------

def test_order_fixed_by_time_flexible_by_priority(page):
    boot(page, week(), query="?view=week")
    ids = page.eval_on_selector_all(f"#board [data-day='{WED}'] [data-task-id]", "els => els.map(e => e.dataset.taskId)")
    # low-priority meeting at 10:00 stays before the high-priority call at 10:30
    assert ids == ["meet", "call", "proj", "shop"]


def test_priority_change_never_moves_a_fixed_time(page):
    boot(page, week(), query="?view=week")
    page.evaluate("openTaskDialog('meet')")
    page.select_option("#taskPriority", "high")
    page.click("#saveTaskBtn")
    meet = next(t for t in stored(page)["tasks"] if t["id"] == "meet")
    assert meet["time"] == "10:00" and meet["priority"] == "high"


def test_fixed_and_flexible_look_different(page):
    boot(page, week(), query="?view=week")
    assert page.text_content("#board [data-task-id='meet'] .task-time") == "10:00"
    assert page.locator("#board [data-task-id='proj'] .task-time").count() == 0
    assert "10:00–11:00" in page.get_attribute("#board [data-task-id='meet']", "aria-label")
    show_view(page, "day")
    assert page.text_content("[data-day-task-id='meet'] .time-chip").strip() == "10:00–11:00"


# --- Dialog ----------------------------------------------------------------------------

def test_dialog_sets_fixed_time_and_back_to_flexible(page):
    boot(page, week(), query="?view=week")
    page.evaluate("openTaskDialog('shop')")
    assert page.is_checked("#taskTiming input[value='flexible']")
    assert page.is_hidden("#timingTimeWrap")
    page.click("#taskTiming label:has(input[value='fixed'])")
    page.fill("#taskTime", "17:15")
    assert "17:15–17:45" in page.text_content("#timingHint")
    page.click("#saveTaskBtn")
    assert next(t for t in stored(page)["tasks"] if t["id"] == "shop")["time"] == "17:15"
    page.evaluate("openTaskDialog('shop')")
    page.click("#taskTiming label:has(input[value='flexible'])")
    page.click("#saveTaskBtn")
    assert next(t for t in stored(page)["tasks"] if t["id"] == "shop")["time"] is None


def test_recurring_karate_with_time(page):
    boot(page, week(), query="?view=calendar&cal=week")
    events = page.eval_on_selector_all(".cal-event[data-cal-task^='k~']", "els => els.map(e => e.dataset.calTask)")
    assert events == [f"k~{MON}", f"k~{FRI}"]
    assert "16:30–17:30" in page.text_content(f".cal-event[data-cal-task='k~{FRI}']")


def test_single_occurrence_gets_other_time(page):
    boot(page, week(), query="?view=week")
    page.evaluate(f"openTaskDialog('k~{FRI}')")
    assert page.is_disabled("#taskTiming input[value='flexible']")
    page.fill("#taskTime", "15:00")
    page.click("#saveTaskBtn")
    assert page.evaluate(f"taskById('k~{FRI}').time") == "15:00"
    assert page.evaluate(f"taskById('k~{MON}').time") == "16:30"


def test_quick_entry_reads_time(page):
    boot(page, make_state([]))
    drafts = page.evaluate("""[
        parseQuickEntry('Zahnarzt morgen um 9:30 45min', { todayKey: '2026-11-18' }),
        parseQuickEntry('Karate 16 Uhr', { todayKey: '2026-11-18' }),
        parseQuickEntry('3 Kinder abholen', { todayKey: '2026-11-18' }),
        parseQuickEntry('Steuer 1:30', { todayKey: '2026-11-18' }),
        parseQuickEntry('Fajr @6:15 15min', { todayKey: '2026-11-18' })].map(d => [d.title, d.time, d.estimate])""")
    assert drafts == [["Zahnarzt", "09:30", 45], ["Karate", "16:00", 30], ["3 Kinder abholen", None, 30],
                      ["Steuer 1:30", None, 30], ["Fajr", "06:15", 15]]


# --- Kalenderansicht --------------------------------------------------------------------

def test_calendar_week_places_fixed_and_lists_flexible(page):
    boot(page, week(), query="?view=calendar&cal=week")
    assert not page.is_hidden("#calendarView")
    fixed = page.eval_on_selector_all(f".cal-col[data-cal-drop='{WED}'] .cal-event", "els => els.map(e => e.dataset.calTask)")
    flexible = page.eval_on_selector_all(f".cal-allday[data-cal-drop='{WED}'] .cal-chip", "els => els.map(e => e.dataset.calTask)")
    assert fixed == ["meet", "call"] and flexible == ["proj", "shop"]
    # overlap 10:30–11:00 is shown side by side and flagged
    assert page.locator(".cal-event.has-conflict").count() == 2
    assert "überschneiden" in page.text_content("#calendarSummary")
    top_meet = page.eval_on_selector(".cal-event[data-cal-task='meet']", "e => parseFloat(e.style.top)")
    top_call = page.eval_on_selector(".cal-event[data-cal-task='call']", "e => parseFloat(e.style.top)")
    assert top_meet < top_call


def test_overdue_single_task_is_marked(page):
    boot(page, week(), query="?view=calendar&cal=week")
    assert "is-overdue" in page.get_attribute(f".cal-chip[data-cal-task='old']", "class")
    assert "is-overdue" not in page.get_attribute(f".cal-event[data-cal-task='k~{MON}']", "class")


def test_calendar_navigation_and_modes(page):
    boot(page, week(), query="?view=calendar&cal=week")
    assert "16.–22. November 2026" in page.text_content("#calendarLabel")
    page.click("[data-cal-shift='1']")
    assert "23.–29. November 2026" in page.text_content("#calendarLabel")
    page.click("[data-cal-shift='-1']")
    page.click("[data-cal-shift='-1']")
    assert "9.–15. November 2026" in page.text_content("#calendarLabel")
    page.click("[data-cal-mode='month']")
    assert page.text_content("#calendarLabel") == "November 2026"
    assert page.locator(".cal-cell").count() == 42
    page.click("[data-cal-shift='1']")
    assert page.text_content("#calendarLabel") == "Dezember 2026"
    page.click("#calendarTodayBtn")
    page.click(f".cal-cell-date[data-cal-goto='{WED}']")
    assert page.evaluate("ui.calendarMode") == "day"
    assert "Mittwoch, 18. November" in page.text_content("#calendarLabel")
    page.keyboard.press("ArrowRight")
    assert "Donnerstag, 19. November" in page.text_content("#calendarLabel")


def test_month_folds_daily_series(page):
    state = week()
    state["tasks"].append({**task("p", "2026-11-01", title="Fajr", time="06:15", estimate=15),
                           "repeat": {"frequency": "daily", "interval": 1, "occurrences": {}}})
    boot(page, state, query="?view=calendar&cal=month")
    cell = page.locator(f".cal-cell[data-cal-drop='{FRI}']")
    assert "↻ 1 täglich" in cell.text_content()
    assert "Karate der Kinder" in cell.text_content()


def test_click_empty_slot_plans_fixed_task(page):
    boot(page, week(), query="?view=calendar&cal=day")
    column = page.locator(".cal-col").first
    box = column.bounding_box()
    hours = page.eval_on_selector(".cal-col", "c => [Number(c.dataset.rangeStart), Number(c.dataset.rangeEnd)]")
    y = box["y"] + box["height"] * ((14 - hours[0]) / (hours[1] - hours[0])) + 2
    page.mouse.click(box["x"] + box["width"] / 2, y)
    assert page.evaluate("document.getElementById('taskDialog').open")
    assert page.is_checked("#taskTiming input[value='fixed']")
    assert page.input_value("#taskTime") == "14:00"
    page.fill("#taskTitle", "Elterngespräch")
    page.click("#saveTaskBtn")
    created = next(t for t in stored(page)["tasks"] if t["title"] == "Elterngespräch")
    assert created["time"] == "14:00" and created["day"] == WED


def test_schedule_by_drop_helpers(page):
    boot(page, week(), query="?view=calendar&cal=week")
    page.evaluate(f"scheduleTask('proj', '2026-11-19', '09:00')")
    proj = next(t for t in stored(page)["tasks"] if t["id"] == "proj")
    assert proj["day"] == "2026-11-19" and proj["time"] == "09:00" and proj["priority"] == "high"
    page.evaluate("scheduleTask('proj', '2026-11-19', null)")
    assert next(t for t in stored(page)["tasks"] if t["id"] == "proj")["time"] is None
    # an occurrence of a fixed series only changes its own time
    page.evaluate(f"scheduleTask('k~{FRI}', '{FRI}', '15:30')")
    assert page.evaluate(f"[taskById('k~{FRI}').time, taskById('k~{MON}').time]") == ["15:30", "16:30"]


def test_drag_events_reach_the_calendar(page):
    """Native drag is not driven by Playwright in Edge; dispatching the events checks the handlers."""
    boot(page, week(), query="?view=calendar&cal=week")
    page.evaluate(f"""() => {{
        const dt = new DataTransfer();
        const chip = document.querySelector(".cal-chip[data-cal-task='shop']");
        chip.dispatchEvent(new DragEvent('dragstart', {{ bubbles: true, dataTransfer: dt }}));
        const col = document.querySelector(".cal-col[data-cal-drop='{FRI}']");
        const r = col.getBoundingClientRect();
        const y = r.top + r.height * 0.5;
        col.dispatchEvent(new DragEvent('dragover', {{ bubbles: true, cancelable: true, dataTransfer: dt, clientY: y }}));
        col.dispatchEvent(new DragEvent('drop', {{ bubbles: true, cancelable: true, dataTransfer: dt, clientY: y }}));
    }}""")
    shop = next(t for t in stored(page)["tasks"] if t["id"] == "shop")
    assert shop["day"] == FRI and shop["time"] is not None


@pytest.mark.parametrize("size", [(1440, 1000), (390, 844)])
def test_calendar_renders_without_errors(page, size):
    page.set_viewport_size({"width": size[0], "height": size[1]})
    boot(page, week(), query="?view=calendar")
    for mode in ["day", "week", "month"]:
        page.click(f"[data-cal-mode='{mode}']")
        assert page.locator("#calendarBody").inner_html()
    overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
    assert not overflow
    assert not page.errors
