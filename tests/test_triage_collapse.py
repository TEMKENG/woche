"""Weichenstellung ein- und ausklappen.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).
"""
from __future__ import annotations

from conftest import stored
from test_triage import boot, click, rows, scenario


def collapsed(page) -> bool:
    return page.evaluate("document.querySelector('#dayTriage').classList.contains('is-collapsed')")


def test_toggle_folds_and_unfolds_the_triage(page):
    boot(page, scenario())
    toggle = page.locator("#dayTriageToggle")
    assert toggle.get_attribute("aria-expanded") == "true"
    assert toggle.get_attribute("aria-controls") == "dayTriageBody"
    full_height = page.locator("#dayTriage").bounding_box()["height"]
    toggle.click()
    assert collapsed(page)
    assert toggle.get_attribute("aria-expanded") == "false"
    assert page.locator("#dayTriageBody").is_hidden()
    assert page.locator("#dayTriageAllBtn").is_hidden()
    # Der Kopf mit der Anzahl bleibt sichtbar, der Rest spart sichtbar Platz.
    assert page.text_content("#dayTriageCount") == "3"
    assert page.locator("#dayTriage").bounding_box()["height"] < full_height / 2
    assert page.text_content("#dayTriageToggleLabel") == "Ausklappen"
    toggle.click()
    assert not collapsed(page)
    assert page.locator("#dayTriageBody").is_visible()
    assert sorted(rows(page)) == ["t1", "t2", "t3"]
    assert not page.errors


def test_toggle_works_with_the_keyboard(page):
    boot(page, scenario())
    page.focus("#dayTriageToggle")
    page.keyboard.press("Enter")
    assert collapsed(page)
    assert page.evaluate("document.activeElement.id") == "dayTriageToggle"
    page.keyboard.press("Space")
    assert not collapsed(page)


def test_collapsed_state_survives_reload_and_view_switch(page):
    boot(page, scenario())
    page.click("#dayTriageToggle")
    page.click(".view-tab[data-view='week']")
    page.click(".view-tab[data-view='day']")
    assert collapsed(page)
    page.reload()
    assert collapsed(page)
    assert page.locator("#dayTriageBody").is_hidden()


def test_actions_still_work_after_unfolding(page):
    boot(page, scenario())
    page.click("#dayTriageToggle")
    page.click("#dayTriageToggle")
    click(page, "today", "t1")
    assert {t["id"]: t["day"] for t in stored(page)["tasks"]}["t1"] == "2026-11-18"
    page.click("[data-triage-row='t3'] .triage-open")
    page.locator("#taskDialog").wait_for(state="visible")


def test_new_leftovers_keep_the_chosen_state(page):
    boot(page, scenario())
    page.click("#dayTriageToggle")
    page.evaluate("() => { taskById('a').day = '2026-11-17'; saveState(); renderAll(); }")
    assert collapsed(page)
    assert page.text_content("#dayTriageCount") == "4"
