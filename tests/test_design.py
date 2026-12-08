"""Wochenblatt-Redesign: Designsystem, Dark Mode, Lesbarkeit und Bedienung.

Prüft Eigenschaften, die das neue Designsystem garantiert: Theme-Wahl,
Mindestschriftgröße, Tastaturbedienung der Tagesansicht und Kürzel.
"""
from datetime import datetime
from zoneinfo import ZoneInfo

import pytest

from conftest import BASE, confirm_completion, make_state, open_app, show_view, task, wait_for_condition

MON = "2026-11-09"
TUE = "2026-11-10"


def state():
    return make_state([
        task("a", MON, title="Offen Montag"),
        task("b", MON, title="Erledigt Montag", done=True, completedAt=1_762_700_000_000, spent=600),
        task("c", TUE, title="Offen Dienstag"),
    ])


MIN_FONT_SCRIPT = """() => {
    const small = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!node.textContent.trim()) continue;
        const element = node.parentElement;
        if (!element || element.closest('[hidden], .svg-sprite, .sr-only, dialog:not([open])')) continue;
        const rect = element.getBoundingClientRect();
        if (!rect.width || !rect.height) continue;
        const size = parseFloat(getComputedStyle(element).fontSize);
        if (size < 11) small.push(`${element.className || element.tagName}: ${size}px`);
    }
    return small;
}"""


@pytest.mark.parametrize("view", ["day", "week", "review"])
@pytest.mark.parametrize("size", [(1440, 1000), (390, 844)])
def test_no_text_below_minimum_size(page, view, size):
    page.set_viewport_size({"width": size[0], "height": size[1]})
    open_app(page, state(), query=f"?week={MON}")
    show_view(page, view)
    assert page.evaluate(MIN_FONT_SCRIPT) == []


def test_theme_choice_persists_and_follows_system(page):
    open_app(page, state(), query=f"?week={MON}")
    page.click("#menuBtn")
    page.click("[data-theme-choice='dark']")
    assert page.evaluate("document.documentElement.dataset.theme") == "dark"
    assert page.get_attribute("[data-theme-choice='dark']", "aria-checked") == "true"
    page.reload()
    assert page.evaluate("document.documentElement.dataset.theme") == "dark"
    dark_bg = page.evaluate("getComputedStyle(document.body).backgroundColor")
    page.click("#menuBtn")
    page.click("[data-theme-choice='system']")
    assert page.evaluate("document.documentElement.dataset.theme") is None
    assert page.evaluate("localStorage.getItem('woche.theme.v1')") is None
    # body fades its background (CSS transition): wait for it instead of reading mid-fade.
    wait_for_condition(page, "bg => getComputedStyle(document.body).backgroundColor !== bg", arg=dark_bg)


def test_system_dark_mode_switches_tokens(browser, server):
    ctx = browser.new_context(color_scheme="dark", viewport={"width": 1280, "height": 900})
    page = ctx.new_page()
    page.goto(f"{BASE}/?view=week")
    ink = page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--ink').trim()")
    meta = page.get_attribute('meta[name="theme-color"]', "content")
    ctx.close()
    assert ink == "#eeeadf"
    assert meta == "#16150f"


def test_number_keys_switch_views_and_hints_follow(page):
    open_app(page, state(), query=f"?week={MON}")
    page.keyboard.press("1")
    wait_for_condition(page, "!document.getElementById('dayView').hidden")
    assert "Tag" in page.text_content("#keyboardHints")
    page.keyboard.press("3")
    wait_for_condition(page, "!document.getElementById('calendarView').hidden")
    page.keyboard.press("4")
    wait_for_condition(page, "!document.getElementById('reviewView').hidden")
    page.keyboard.press("2")
    wait_for_condition(page, "!document.getElementById('weekView').hidden")
    assert "Woche" in page.text_content("#keyboardHints")


def test_arrow_keys_shift_week_in_week_view(page):
    open_app(page, state(), query=f"?week={MON}")
    show_view(page, "week")
    page.keyboard.press("ArrowRight")
    assert page.evaluate("isoDate(ui.anchor)") == "2026-11-16"


def test_day_task_card_opens_editor_by_click_and_keyboard(page):
    open_app(page, state(), query=f"?week={MON}")
    show_view(page, "day")
    page.click("[data-day-task-id='a'] h3")
    assert page.evaluate("dom.taskDialog.open && ui.editingId === 'a'")
    page.keyboard.press("Escape")
    wait_for_condition(page, "!dom.taskDialog.open")
    page.focus("[data-day-task-id='a']")
    page.keyboard.press("Enter")
    assert page.evaluate("dom.taskDialog.open && ui.editingId === 'a'")


def test_day_play_button_starts_and_stops_timer(page):
    # The play button only exists for tasks of today, so the clock stands on Monday.
    page.clock.install(time=datetime(2026, 11, 9, 10, 0, tzinfo=ZoneInfo("Europe/Berlin")))
    open_app(page, state(), query=f"?week={MON}")
    show_view(page, "day")
    page.click("[data-day-focus-id='a']")
    assert page.evaluate("state.activeTimer && state.activeTimer.taskId") == "a"
    page.click("[data-day-focus-id='a']")
    assert page.evaluate("state.activeTimer") is None


def test_undo_toast_exposes_its_duration(page):
    open_app(page, state(), query=f"?week={MON}")
    show_view(page, "week")
    page.click("#board [data-check-id='a']")
    confirm_completion(page)
    assert page.evaluate("dom.toast.classList.contains('has-action')")
    assert page.evaluate("dom.toast.style.getPropertyValue('--toast-duration')") == "6000ms"


def test_overtime_marks_focus_panel(page):
    import time
    started = int((time.time() - 31 * 60) * 1000)
    open_app(page, make_state([task("a", MON, estimate=30)], activeTimer={"taskId": "a", "startedAt": started}),
             query=f"?week={MON}")
    show_view(page, "week")
    assert page.evaluate("dom.focusPanel.classList.contains('is-overtime')")


def test_review_panels_use_h2_below_h1(page):
    open_app(page, state(), query=f"?week={MON}")
    show_view(page, "review")
    levels = page.evaluate("""() => Array.from(document.querySelectorAll('#reviewView h1, #reviewView h2, #reviewView h3'))
        .map((h) => Number(h.tagName[1]))""")
    assert levels[0] == 1
    assert all(b - a <= 1 for a, b in zip(levels, levels[1:]))


def test_dialog_primary_button_keeps_its_label_on_phone(page):
    """Regression: the phone rule for the round top-bar button shrank every primary button."""
    page.set_viewport_size({"width": 390, "height": 844})
    open_app(page, state(), query=f"?week={MON}")
    page.evaluate("openTaskDialog('a')")
    box = page.locator("#saveTaskBtn").bounding_box()
    assert box["width"] > 120
    top_bar = page.locator("#newTaskBtn").bounding_box()
    assert top_bar["width"] <= 44
