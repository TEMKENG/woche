"""Abläufe in der laufenden App (Playwright, Edge).

xfail(strict=True) = belegter Befund. Die Nummern verweisen auf den Bericht
tests/BERICHT.md.
"""
from datetime import datetime
from zoneinfo import ZoneInfo

import pytest

from conftest import BASE, make_state, open_app, show_view, stored, task, wait_for_condition, confirm_completion

BERLIN = ZoneInfo("Europe/Berlin")
MON = "2026-11-09"
TUE = "2026-11-10"
WED = "2026-11-11"


def week_state(**kw):
    return make_state([
        task("a", MON, title="Offen Montag"),
        task("b", MON, title="Erledigt Montag", done=True, completedAt=1_762_700_000_000, spent=600),
        task("c", TUE, title="Offen Dienstag"),
    ], sessions=[{"id": "s1", "taskId": "b", "date": MON, "seconds": 600,
                  "endedAt": "2026-11-09T09:00:00Z"}], **kw)

def on_day(state: dict, task_id: str, day: str) -> dict:
    """Moves one task of a fixture onto the given day (the focus only starts today's tasks)."""
    next(t for t in state["tasks"] if t["id"] == task_id)["day"] = day
    return state


# Timer tests use page.clock.install, whose time keeps running in real time;
# CI runners need a little slack for the clicks between start and stop.
TIMER_SLACK = 3


def at(page, iso: str):
    page.clock.install(time=datetime.fromisoformat(iso).replace(tzinfo=BERLIN))


# --- Start und Tagesansicht ------------------------------------------------

def test_first_start_shows_a_view(page):
    open_app(page)
    hidden = page.evaluate("['dayView','weekView','reviewView'].map(id => document.getElementById(id).hidden)")
    assert hidden.count(False) == 1


def test_day_add_button_opens_dialog(page):
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "day")
    page.click("#dayAddBtn")
    assert page.evaluate("dom.taskDialog.open")


def test_day_navigation_buttons(page):
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "day")
    before = page.evaluate("isoDate(ui.anchor)")
    page.click("#nextDay")
    assert page.evaluate("isoDate(ui.anchor)") != before


def test_day_strip_selects_day(page):
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "day")
    page.click(f"[data-day-strip='{TUE}']")
    assert page.evaluate("isoDate(ui.anchor)") == TUE


def test_day_check_marks_done(page):
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "day")
    page.click("[data-day-check-id='a']")
    confirm_completion(page)
    assert page.evaluate("taskById('a').done")


def test_task_card_dialog_can_mark_task_done(page):
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "week")
    page.click("#board [data-task-id='a']")
    page.click("#completeTaskBtn")
    confirm_completion(page)
    assert page.evaluate("taskById('a').done")


def test_task_duration_presets_and_custom_minutes(page):
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "week")
    page.click("#newTaskBtn")
    assert page.locator("#taskEstimate option[value='5']").count() == 1
    assert page.locator("#taskEstimate option[value='10']").count() == 1
    page.fill("#taskTitle", "Kurzer Anruf")
    page.select_option("#taskEstimate", "custom")
    page.fill("#taskEstimateCustom", "7")
    page.click("#saveTaskBtn")
    assert page.evaluate("state.tasks.find(task => task.title === 'Kurzer Anruf').estimate") == 7


def test_recurring_task_stays_compact_and_tracks_each_day_separately(page):
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "day")
    page.click("#dayAddBtn")
    page.fill("#taskTitle", "Mutter anrufen")
    page.select_option("#taskEstimate", "10")
    page.select_option("#taskRepeat", "daily")
    page.fill("#repeatWindowStart", "06:00")
    page.fill("#repeatWindowEnd", "12:00")
    page.click("#saveTaskBtn")

    series = page.evaluate("state.tasks.find(task => task.title === 'Mutter anrufen')")
    assert series["repeat"]["frequency"] == "daily"
    assert series["repeat"]["windowStart"] == "06:00"
    assert series["repeat"]["windowEnd"] == "12:00"
    show_view(page, "week")
    assert page.locator(f"#board [data-task-id^='{series['id']}~']").count() == 7
    assert page.evaluate("state.tasks.filter(task => task.title === 'Mutter anrufen').length") == 1

    show_view(page, "week")
    monday_instance = f"{series['id']}~{MON}"
    page.click(f"#board [data-check-id='{monday_instance}']")
    confirm_completion(page, duration="10")
    assert page.evaluate(
        "id => state.tasks.find(task => task.id === id).repeat.occurrences['2026-11-09'].done",
        series["id"],
    )
    assert page.evaluate("id => taskById(id).done", f"{series['id']}~{TUE}") is False

    page.evaluate("""id => {
        state.focusTaskId = `${id}~2026-11-10`;
        state.activeTimer = { taskId: `${id}~2026-11-10`, startedAt: Date.now() - 65000 };
        saveState();
    }""", series["id"])
    page.reload()
    page.click("#focusToggle")
    saved = stored(page)
    instance_id = f"{series['id']}~{TUE}"
    saved_series = next(task for task in saved["tasks"] if task["id"] == series["id"])
    assert saved_series["repeat"]["occurrences"][TUE]["spent"] >= 60
    assert saved["sessions"][-1]["taskId"] == instance_id
    assert saved["sessions"][-1]["date"] == page.evaluate("isoDate(new Date())")
    roundtrip = page.evaluate("data => normalizeState(data)", saved)
    roundtrip_series = next(task for task in roundtrip["tasks"] if task["id"] == series["id"])
    assert roundtrip["sessions"][-1]["taskId"] == instance_id
    assert roundtrip_series["repeat"]["occurrences"][TUE]["spent"] >= 60


@pytest.mark.parametrize("size", [(1440, 1000), (390, 844)])
def test_day_reopen(page, size):
    page.set_viewport_size({"width": size[0], "height": size[1]})
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "day")
    page.click("#dayView [data-reopen-id='b']")
    assert page.evaluate("taskById('b').done") is False


@pytest.mark.parametrize("size", [(1440, 1000), (390, 844)])
def test_day_clone(page, size):
    page.set_viewport_size({"width": size[0], "height": size[1]})
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "day")
    page.click("#dayView [data-clone-id='a']")
    assert page.evaluate("ui.cloneMode && dom.taskDialog.open")


def test_day_tasks_are_grouped_by_status(page):
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "day")
    assert page.locator("#dayTaskList [data-day-task-id='a']").count() == 1
    assert page.locator("#dayTaskDone [data-reopen-id='b']").count() == 1
    assert page.locator("#dayOpenCount").inner_text() == "1"
    assert page.locator("#dayDoneCount").inner_text() == "1"


def test_day_focus_toggle(page):
    at(page, f"{MON}T10:00:00")  # the focus only starts tasks of today
    open_app(page, week_state(focusTaskId="a"), query=f"?week={MON}")
    show_view(page, "day")
    page.click("#dayFocusToggle")
    assert page.evaluate("state.activeTimer !== null")


# --- Rückblick und Duplizieren ---------------------------------------------

@pytest.mark.parametrize("size", [(1440, 1000), (390, 844)])
def test_review_reopen(page, size):
    page.set_viewport_size({"width": size[0], "height": size[1]})
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "review")
    page.click("#completedList [data-reopen-id='b']")
    assert page.evaluate("taskById('b').done") is False


@pytest.mark.parametrize("size", [(1440, 1000), (390, 844)])
def test_board_clone_button_opens_copy_dialog(page, size):
    page.set_viewport_size({"width": size[0], "height": size[1]})
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "week")
    page.locator("#board [data-clone-id='a']").click(force=True)
    assert page.evaluate("ui.cloneMode")


def test_dialog_duplicate_button(page):
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "week")
    page.evaluate("openTaskDialog('a')")
    page.click("#duplicateTaskBtn")
    assert page.evaluate("ui.cloneMode")


def test_clone_function_itself_works(page):
    """Beim Kopieren bleiben erfasste Zeit und Sessions ausschließlich am Original."""
    state = make_state(
        [task("a", MON, title="Zeitbehaftete Aufgabe", spent=900)],
        sessions=[{"id": "session-a", "taskId": "a", "date": MON, "seconds": 900,
                   "endedAt": "2026-11-09T09:00:00Z"}],
    )
    open_app(page, state, query=f"?week={MON}")
    show_view(page, "day")
    page.click("#dayView [data-clone-id='a']")
    page.click("#saveTaskBtn")
    saved = stored(page)
    copy = next(t for t in saved["tasks"] if t["id"] != "a")
    assert copy["spent"] == 0
    assert copy["done"] is False
    assert [s["taskId"] for s in saved["sessions"]] == ["a"]


def test_clone_can_target_next_week(page):
    open_app(page, week_state(), query=f"?week={MON}")
    page.evaluate("openTaskDialog('a', null, { clone: true })")
    days = page.eval_on_selector_all("#dayPicker [data-modal-day]", "els => els.map(e => e.dataset.modalDay)")
    assert "2026-11-16" in days or page.locator("#taskDialog .day-field input[type=date]").count() > 0
    # B14 fixed: the date field places the copy outside the shown week.
    page.fill("#taskDayInput", "2026-11-23")
    page.dispatch_event("#taskDayInput", "change")
    page.click("#saveTaskBtn")
    assert page.evaluate("state.tasks.filter(t => t.day === '2026-11-23').length") == 1


# --- Was heute funktioniert -------------------------------------------------

@pytest.mark.parametrize("size", [(1440, 1000), (1280, 720), (390, 844)])
def test_undo_toast_is_clickable(page, size):
    page.set_viewport_size({"width": size[0], "height": size[1]})
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "week")
    page.click("#board [data-check-id='a']")
    confirm_completion(page)
    page.wait_for_timeout(400)
    hit = page.evaluate("""() => { const btn = document.querySelector('.toast-action');
        const r = btn.getBoundingClientRect();
        const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return el === btn || btn.contains(el); }""")
    assert hit
    page.locator(".toast-action").click()
    assert page.evaluate("taskById('a').done") is False


def test_undo_logic_works_when_triggered(page):
    """Die Rückgängig-Logik selbst funktioniert, nur der Klick kommt nicht an (B19)."""
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "week")
    page.click("#board [data-check-id='a']")
    confirm_completion(page)
    assert page.evaluate("taskById('a').done")
    page.evaluate("document.querySelector('.toast-action').click()")
    assert page.evaluate("taskById('a').done") is False


def test_board_check_on_done_card_reopens(page):
    """Der einzige funktionierende Weg zum Wiederöffnen: Häkchen auf der Wochenkarte."""
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "week")
    check = page.locator("#board [data-check-id='b']")
    assert check.get_attribute("aria-label") == "Als offen markieren"
    check.focus()
    page.keyboard.press("Enter")
    assert page.evaluate("taskById('b').done") is False


@pytest.mark.parametrize("size", [(1440, 1000), (390, 844)])
def test_board_clone_button_keyboard(size, page):
    page.set_viewport_size({"width": size[0], "height": size[1]})
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "week")
    clone = page.locator("#board [data-clone-id='a']")
    assert clone.is_visible()
    assert clone.get_attribute("aria-label") == "Aufgabe duplizieren"
    clone.focus()
    page.keyboard.press("Enter")
    assert page.evaluate("ui.cloneMode")


@pytest.mark.parametrize("view, selector", [
    ("day", "#dayView [data-reopen-id='b']"),
    ("review", "#completedList [data-reopen-id='b']"),
])
@pytest.mark.parametrize("size", [(1440, 1000), (390, 844)])
def test_reopen_button_keyboard(view, selector, page, size):
    page.set_viewport_size({"width": size[0], "height": size[1]})
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, view)
    reopen = page.locator(selector)
    assert reopen.is_visible()
    assert "Wieder öffnen" in (reopen.text_content() or reopen.get_attribute("title") or "")
    reopen.focus()
    page.keyboard.press("Enter")
    assert page.evaluate("taskById('b').done") is False


@pytest.mark.parametrize("size", [(1440, 1000), (390, 844)])
def test_undo_toast_keyboard(page, size):
    page.set_viewport_size({"width": size[0], "height": size[1]})
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "week")
    page.click("#board [data-check-id='a']")
    confirm_completion(page)
    action = page.locator(".toast-action")
    action.focus()
    page.keyboard.press("Enter")
    assert page.evaluate("taskById('a').done") is False


@pytest.mark.xfail(strict=False, reason="Native HTML5-Drag-Events löst Playwright in Edge nicht zuverlässig aus "
                   "(lokal nie, im CI nur manchmal). test_drag_and_drop_event_flow_moves_task prüft die Handler.")
def test_native_drag_and_drop_moves_task(page):
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "week")
    page.drag_and_drop("#board [data-task-id='a']", f"#board .day-col[data-day='{WED}']")
    wait_for_condition(page, "(day) => taskById('a').day === day", arg=WED)
    assert page.evaluate("taskById('a').day") == WED


def test_drag_and_drop_event_flow_moves_task(page):
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "week")
    page.evaluate("""day => {
      const card = document.querySelector("#board [data-task-id='a']");
      const column = document.querySelector(`#board .day-col[data-day='${day}']`);
      const dataTransfer = new DataTransfer();
      card.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer }));
      column.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer }));
      column.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer }));
      card.dispatchEvent(new DragEvent("dragend", { bubbles: true, dataTransfer }));
    }""", WED)
    assert page.evaluate("taskById('a').day") == WED


def test_timer_survives_reload(page):
    at(page, f"{MON}T10:00:00")
    open_app(page, week_state(focusTaskId="a"), query=f"?week={MON}")
    show_view(page, "week")
    page.click("#focusToggle")
    page.clock.fast_forward("10:00")
    page.reload()
    assert page.evaluate("typeof window.renderAll === 'function'")
    page.clock.fast_forward("05:00")
    show_view(page, "week")
    page.click("#focusToggle")
    s = stored(page)
    a = next(t for t in s["tasks"] if t["id"] == "a")
    assert 14 * 60 <= a["spent"] <= 16 * 60


def test_timer_over_midnight_is_split_by_day(page):
    """Fixes B09: a session over midnight is booked on both days worked."""
    at(page, f"{MON}T23:59:00")
    open_app(page, week_state(focusTaskId="a"), query=f"?week={MON}")
    show_view(page, "week")
    page.click("#focusToggle")
    started_at = page.evaluate("state.activeTimer.startedAt")
    page.clock.fast_forward("02:00")
    page.click("#focusToggle")
    sessions = [x for x in stored(page)["sessions"] if x["taskId"] == "a"]
    assert [(x["date"], x["source"]) for x in sessions] == [(MON, "timer"), (TUE, "timer")]
    total = sum(x["seconds"] for x in sessions)
    # The fake clock keeps running in real time (page load, clicks), so the
    # Monday part is measured from the real start, not assumed to be 60 s.
    midnight = int(datetime.fromisoformat(f"{TUE}T00:00:00").replace(tzinfo=BERLIN).timestamp() * 1000)
    assert abs(sessions[0]["seconds"] - (midnight - started_at) / 1000) <= 1
    assert abs(total - 120) <= TIMER_SLACK
    assert next(t for t in stored(page)["tasks"] if t["id"] == "a")["spent"] == total


def test_moving_task_while_timer_runs_keeps_timer_and_books_day_worked(page):
    at(page, f"{MON}T10:00:00")
    open_app(page, week_state(focusTaskId="a"), query=f"?week={MON}")
    show_view(page, "week")
    page.click("#focusToggle")
    started_at = page.evaluate("state.activeTimer.startedAt")
    page.evaluate("moveTask('a', '2026-11-10')")
    assert page.evaluate("state.activeTimer.taskId") == "a"
    assert page.evaluate("state.activeTimer.startedAt") == started_at
    page.clock.fast_forward("02:00")
    page.click("#focusToggle")
    sessions = [x for x in stored(page)["sessions"] if x["taskId"] == "a"]
    assert sessions[-1]["date"] == MON  # worked on Monday, even though the task now sits on Tuesday
    # The fake clock keeps running in real time: a slow runner adds a second or two.
    assert abs(sessions[-1]["seconds"] - 120) <= TIMER_SLACK


def test_session_is_dated_on_the_day_worked(page):
    at(page, f"{WED}T10:00:00")
    open_app(page, on_day(week_state(focusTaskId="a"), "a", WED), query=f"?week={MON}")
    show_view(page, "week")
    page.click("#focusToggle")
    page.clock.fast_forward("10:00")
    page.click("#focusToggle")
    sessions = [x for x in stored(page)["sessions"] if x["taskId"] == "a"]
    assert sessions and sessions[-1]["date"] == WED


def test_day_view_follows_midnight(page):
    at(page, f"{MON}T23:59:00")
    open_app(page, week_state())
    show_view(page, "day")
    page.clock.fast_forward("02:00")
    page.wait_for_timeout(100)
    assert page.evaluate("isoDate(ui.anchor)") == TUE


def test_arrow_key_in_day_view_moves_one_day(page):
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "day")
    page.keyboard.press("ArrowRight")
    assert page.evaluate("isoDate(ui.anchor)") == TUE


# --- Mehrere Tabs und blockierter Speicher -----------------------------------

def test_second_tab_receives_changes(context):
    a = context.new_page()
    open_app(a, week_state(), query=f"?week={MON}")
    b = context.new_page()
    b.goto(f"{BASE}/?week={MON}")
    show_view(a, "week")
    a.click("#board [data-check-id='a']")
    confirm_completion(a)
    wait_for_condition(b, "() => taskById('a') && taskById('a').done", timeout=3)


# B16 behoben (fix/task-dialog-concurrency): der veraltete Dialog legt die Aufgabe nicht neu an.
def test_edit_after_delete_in_other_tab(context):
    a = context.new_page()
    open_app(a, week_state(), query=f"?week={MON}")
    b = context.new_page()
    b.goto(f"{BASE}/?week={MON}")
    assert b.evaluate("typeof window.renderAll === 'function'")
    b.evaluate("openTaskDialog('a')")
    a.evaluate("state.tasks = state.tasks.filter(t => t.id !== 'a'); saveState();")
    b.wait_for_timeout(300)
    b.click("#saveTaskBtn")
    titles = [t["title"] for t in stored(b)["tasks"]]
    assert "Offen Montag" not in titles


@pytest.mark.xfail(strict=True, raises=AssertionError, reason="B20: Speicherwarnung wird sofort vom nächsten Toast überschrieben")
def test_blocked_storage_warns(page):
    page.add_init_script("Storage.prototype.setItem = function () { throw new Error('blocked'); };")
    open_app(page)
    show_view(page, "week")
    page.locator("#board [data-check-id]").first.click()
    if page.locator("#completeTaskDialog[open]").is_visible():
        confirm_completion(page)
    page.wait_for_timeout(200)
    assert "blockiert" in (page.text_content("#toast") or "")


@pytest.mark.xfail(strict=True, raises=AssertionError, reason="B15: Löschen hat kein Rückgängig und entfernt auch die Sessions")
def test_delete_offers_undo(page):
    open_app(page, week_state(), query=f"?week={MON}")
    show_view(page, "week")
    page.on("dialog", lambda d: d.accept())
    page.evaluate("openTaskDialog('b')")
    page.click("#deleteTaskBtn")
    page.wait_for_timeout(200)
    assert page.locator(".toast button").count() == 1


# --- Handybreite -------------------------------------------------------------

@pytest.mark.parametrize("view", ["day", "week", "review"])
def test_no_horizontal_scroll_on_phone(browser, server, view):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True,
                              has_touch=True, timezone_id="Europe/Berlin", locale="de-DE")
    pg = ctx.new_page()
    open_app(pg, week_state(), query=f"?week={MON}")
    show_view(pg, view)
    width = pg.evaluate("document.documentElement.scrollWidth")
    ctx.close()
    assert width <= 390
