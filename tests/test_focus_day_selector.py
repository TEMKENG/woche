"""Auswahlfeld des Fokus auch in der Tagesansicht.

Dieselbe Auswahl wie in der Wochenansicht, aber nur mit Aufgaben des
angezeigten Kalendertages. Es gelten die Fokusregeln: erledigte Aufgaben
fehlen, Serien erscheinen als konkreter Termin, an anderen Tagen als heute
stehen die Aufgaben da, lassen sich aber nicht wählen (Fokus nur heute).

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).
"""
from __future__ import annotations

from conftest import make_state, stored, task
from test_triage import TODAY, boot


def week() -> dict:
    return make_state([
        task("gestern", "2026-11-17", title="Angebot schicken"),
        task("a", TODAY, title="Team-Sync"),
        task("fertig", TODAY, title="Schon erledigt", done=True, completedAt=1),
        task("b", "2026-11-19", title="Präsentation bauen"),
        task("gebet", "2026-11-16", title="Abendgebet", category="glaube",
             repeat={"frequency": "daily", "interval": 1}),
    ])


def day_options(page) -> list[dict]:
    return page.eval_on_selector_all(
        "#dayFocusTaskSelect option",
        "els => els.map(e => ({ value: e.value, disabled: e.disabled, text: e.textContent.trim() }))")


def values(page) -> list[str]:
    return [o["value"] for o in day_options(page) if o["value"]]


def test_day_view_has_the_focus_select_with_todays_tasks_only(page):
    boot(page, week())
    assert page.locator("#dayFocusTaskSelect").is_visible()
    # Offene Aufgaben von heute plus der heutige Serientermin – nichts von anderen Tagen, nichts Erledigtes.
    assert sorted(values(page)) == ["a", f"gebet~{TODAY}"]
    assert page.locator("#dayFocusSelectNote").is_hidden()
    assert not page.errors


def test_picking_in_the_day_select_sets_the_focus(page):
    boot(page, week())
    page.select_option("#dayFocusTaskSelect", f"gebet~{TODAY}")
    assert page.text_content("#dayFocusTaskTitle") == "Abendgebet"
    assert stored(page)["focusTaskId"] == f"gebet~{TODAY}"
    page.click("#dayFocusToggle")
    assert page.evaluate("state.activeTimer.taskId") == f"gebet~{TODAY}"
    assert page.locator("#dayFocusTaskSelect").is_disabled()


def test_changing_the_day_updates_the_select(page):
    boot(page, week())
    page.click("[data-day-strip='2026-11-19']")
    options = day_options(page)
    assert [o["value"] for o in options if o["value"]] == ["b", "gebet~2026-11-19"]
    assert all(o["disabled"] for o in options if o["value"])
    assert "nur heute" in options[1]["text"]
    assert "a" not in values(page)
    assert page.locator("#dayFocusSelectNote").is_visible()
    assert "Fokus nur für heute" in page.text_content("#dayFocusSelectNote")
    assert page.locator("#dayFocusTaskSelect").is_disabled()
    page.click("[data-day-strip='2026-11-18']")
    assert sorted(values(page)) == ["a", f"gebet~{TODAY}"]
    assert page.locator("#dayFocusTaskSelect").is_enabled()


def test_past_day_lists_its_leftovers_locked(page):
    boot(page, week())
    page.click("[data-day-strip='2026-11-17']")
    assert values(page) == ["gestern", "gebet~2026-11-17"]
    page.evaluate("() => { const s = document.querySelector('#dayFocusTaskSelect'); s.disabled = false; s.value = 'gestern'; s.dispatchEvent(new Event('change')); }")
    assert page.evaluate("state.focusTaskId") != "gestern"


def test_running_timer_from_another_day_is_shown_as_its_own_group(page):
    boot(page, week())
    page.select_option("#dayFocusTaskSelect", "a")
    page.click("#dayFocusToggle")
    page.click("[data-day-strip='2026-11-19']")
    groups = page.eval_on_selector_all("#dayFocusTaskSelect optgroup", "els => els.map(e => e.label)")
    assert groups[0] == "Laufender Timer"
    assert "Donnerstag" in groups[1]


def test_week_select_still_behaves_as_before(page):
    boot(page, week(), query="?view=week")
    week_values = page.eval_on_selector_all("#focusTaskSelect option", "els => els.map(e => e.value).filter(Boolean)")
    assert sorted(week_values) == ["a", f"gebet~{TODAY}"]
