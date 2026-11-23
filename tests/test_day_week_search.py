"""Suchfeld in Tages- und Wochenansicht: Beide Fokus-Panels haben dasselbe
Suchfeld. Der Suchbegriff bleibt beim Wechsel zwischen Tag und Woche stehen,
die Treffer beziehen sich auf den angezeigten Tag bzw. die angezeigte Woche.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).
"""
from __future__ import annotations

from conftest import make_state, task
from test_triage import TODAY, boot


def week() -> dict:
    return make_state([
        task("a", TODAY, title="Steuer sortieren", category="finanzen"),
        task("b", TODAY, title="Team-Sync"),
        task("c", "2026-11-19", title="Steuer abschicken", category="finanzen"),
        task("d", "2026-11-20", title="Zahnarzt anrufen", category="gesundheit"),
        task("e", TODAY, title="Steuer Ordner", done=True, completedAt=1),
    ])


def hits(page, results: str) -> list[str]:
    return page.eval_on_selector_all(
        f"{results} button[data-focus-pick], {results} button[data-focus-open]",
        "els => els.map(e => e.dataset.focusPick || e.dataset.focusOpen)")


def test_search_field_is_visible_in_day_and_week(page):
    boot(page, week())
    assert page.is_visible("#dayFocusSearch")
    page.keyboard.press("2")
    assert page.is_visible("#focusSearch")
    assert not page.errors


def test_day_search_covers_the_shown_day_week_search_the_week(page):
    boot(page, week())
    page.fill("#dayFocusSearch", "steuer")
    assert hits(page, "#dayFocusResults") == ["a"]  # today only, done tasks are left out
    assert "von heute" in page.get_attribute("#dayFocusSearch", "placeholder")
    page.keyboard.press("Escape")
    page.click("#nextDay")  # Thursday
    page.fill("#dayFocusSearch", "steuer")
    assert hits(page, "#dayFocusResults") == ["c"]
    page.click("[data-view='week']")
    assert sorted(hits(page, "#focusResults")) == ["a", "c"]


def test_query_survives_switching_between_day_and_week(page):
    boot(page, week())
    page.fill("#dayFocusSearch", "steu")
    page.evaluate("document.activeElement.blur()")
    page.keyboard.press("2")
    assert page.input_value("#focusSearch") == "steu"
    assert page.is_visible("#focusResults")
    page.evaluate("document.activeElement.blur()")
    page.keyboard.press("1")
    assert page.input_value("#dayFocusSearch") == "steu"
    assert hits(page, "#dayFocusResults") == ["a"]


def test_clear_button_and_escape_clear_both_fields(page):
    boot(page, week())
    page.fill("#dayFocusSearch", "steu")
    assert page.is_visible("#dayFocusSearchClear")
    page.click("#dayFocusSearchClear")
    assert page.input_value("#dayFocusSearch") == ""
    assert page.input_value("#focusSearch") == ""
    page.fill("#dayFocusSearch", "team")
    page.press("#dayFocusSearch", "Escape")
    assert page.input_value("#dayFocusSearch") == ""
    assert page.is_hidden("#dayFocusResults")


def test_slash_focuses_the_visible_field(page):
    boot(page, week())
    page.keyboard.press("/")
    assert page.evaluate("document.activeElement.id") == "dayFocusSearch"
    page.keyboard.press("Escape")
    page.keyboard.press("Escape")
    page.keyboard.press("2")
    page.keyboard.press("/")
    assert page.evaluate("document.activeElement.id") == "focusSearch"


def test_pick_in_day_panel_sets_focus(page):
    boot(page, week())
    page.fill("#dayFocusSearch", "team")
    page.press("#dayFocusSearch", "Enter")
    assert page.evaluate("state.focusTaskId") == "b"
    assert page.text_content("#dayFocusTaskTitle") == "Team-Sync"
    assert page.input_value("#dayFocusSearch") == ""
    assert page.evaluate("document.activeElement.id") == "dayFocusToggle"


def test_no_hit_on_the_day_offers_the_whole_week(page):
    boot(page, week())
    page.fill("#dayFocusSearch", "zahnarzt")
    assert "an diesem Tag" in page.text_content("#dayFocusResults")
    page.click("#dayFocusResults [data-focus-search-week]")
    assert page.evaluate("ui.view") == "week"
    assert hits(page, "#focusResults") == ["d"]


def test_search_is_read_only(page):
    boot(page, week())
    before = page.evaluate("localStorage.getItem('woche.tracker.v1')")
    page.fill("#dayFocusSearch", "steuer")
    page.keyboard.press("Escape")
    assert page.evaluate("localStorage.getItem('woche.tracker.v1')") == before
