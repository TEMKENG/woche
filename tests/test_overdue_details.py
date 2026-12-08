"""Liegen gebliebene Aufgaben lassen sich öffnen, bearbeiten und neu planen –
die Detailansicht ist dieselbe wie für jede andere Aufgabe.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).
"""
from __future__ import annotations

from conftest import confirm_completion, make_state, stored, task
from test_triage import NOW, TODAY, boot, ms


def scenario() -> dict:
    return make_state([
        task("late", "2026-11-12", title="Angebot schicken", notes="Mit Preisliste",
             category="finanzen", estimate=60, priority="high", createdAt=ms(2026, 11, 10, 9)),
        task("a", TODAY, title="Team-Sync"),
    ], sessions=[{"id": "s1", "taskId": "late", "date": "2026-11-12", "seconds": 1200,
                  "endedAt": "2026-11-12T10:00:00.000Z", "source": "timer", "note": "Entwurf"}])


def test_overdue_row_opens_full_dialog(page):
    boot(page, scenario())
    page.click("[data-triage-action='open'][data-triage-id='late']")
    assert page.evaluate("document.getElementById('taskDialog').open")
    assert page.input_value("#taskTitle") == "Angebot schicken"
    assert page.input_value("#taskNotes") == "Mit Preisliste"
    assert page.input_value("#taskCategory") == "finanzen"
    assert page.input_value("#taskPriority") == "high"
    # The original day stays visible although it is outside the shown week.
    assert page.input_value("#taskDayInput") == "2026-11-12"
    assert page.is_visible("#taskDayOrigin")
    # Bookings are shown and kept.
    assert page.is_visible("#timeLog")
    assert "20 Min" in page.text_content("#timeLogTotal")
    assert page.is_visible("#completeTaskBtn")
    assert not page.errors


def test_overdue_task_can_be_edited_and_rescheduled(page):
    boot(page, scenario())
    page.click("[data-triage-action='open'][data-triage-id='late']")
    page.fill("#taskTitle", "Angebot final schicken")
    page.fill("#taskDayInput", "2026-11-20")
    page.dispatch_event("#taskDayInput", "change")
    assert "Freitag, 20. November" in page.text_content("#taskDayOrigin")
    page.click("#saveTaskBtn")
    data = stored(page)
    late = next(t for t in data["tasks"] if t["id"] == "late")
    assert late["title"] == "Angebot final schicken"
    assert late["day"] == "2026-11-20"
    assert late["deferrals"] == 1
    assert [s["id"] for s in data["sessions"] if s["taskId"] == "late"] == ["s1"]
    assert page.locator("[data-triage-row='late']").count() == 0


def test_overdue_task_status_change_from_dialog(page):
    boot(page, scenario())
    page.click("[data-triage-action='open'][data-triage-id='late']")
    page.click("#completeTaskBtn")
    confirm_completion(page, duration=None)
    late = next(t for t in stored(page)["tasks"] if t["id"] == "late")
    assert late["done"] is True
    assert late["day"] == "2026-11-12"


def test_overdue_open_is_keyboard_reachable(page):
    boot(page, scenario())
    page.focus("[data-triage-action='open'][data-triage-id='late']")
    page.keyboard.press("Enter")
    assert page.evaluate("document.getElementById('taskDialog').open")


def test_done_items_in_day_view_open_details(page):
    state = scenario()
    state["tasks"][1].update(done=True, completedAt=ms(2026, 11, 18, 9))
    boot(page, state)
    page.click(".day-done-open[data-day-edit-id='a']")
    assert page.input_value("#taskTitle") == "Team-Sync"


def test_whole_triage_row_opens_details(page):
    boot(page, scenario())
    # A click on the meta line (not on the title) opens the same full dialog.
    page.click("[data-triage-row='late'] .triage-copy small")
    assert page.evaluate("document.getElementById('taskDialog').open")
    assert page.input_value("#taskTitle") == "Angebot schicken"
    page.keyboard.press("Escape")
    # Empty space of the row works as well.
    box = page.locator("[data-triage-row='late']").bounding_box()
    actions = page.locator("[data-triage-row='late'] .triage-actions").bounding_box()
    page.mouse.click(actions["x"] - 8, box["y"] + box["height"] - 6)
    assert page.evaluate("document.getElementById('taskDialog').open")
    assert not page.errors


def test_triage_buttons_keep_their_own_action(page):
    boot(page, scenario())
    page.click("[data-triage-action='today'][data-triage-id='late']")
    assert not page.evaluate("document.getElementById('taskDialog').open")
    late = next(t for t in stored(page)["tasks"] if t["id"] == "late")
    assert late["day"] == TODAY


def test_open_button_describes_the_row(page):
    boot(page, scenario())
    described = page.get_attribute("[data-triage-action='open'][data-triage-id='late']", "aria-describedby")
    assert "Finanzen" in page.text_content(f"#{described}")


def test_gap_between_decision_buttons_does_not_open(page):
    boot(page, scenario())
    # The click lands on .triage-actions itself, i.e. in the gap between two buttons.
    page.dispatch_event("[data-triage-row='late'] .triage-actions", "click")
    assert not page.evaluate("document.getElementById('taskDialog').open")


def test_text_selection_elsewhere_does_not_block_row_click(page):
    boot(page, scenario())
    page.evaluate("""() => { const r = document.createRange();
        r.selectNodeContents(document.querySelector('h1') || document.body.firstElementChild);
        getSelection().removeAllRanges(); getSelection().addRange(r); }""")
    page.click("[data-triage-row='late'] .triage-copy small")
    assert page.evaluate("document.getElementById('taskDialog').open")
