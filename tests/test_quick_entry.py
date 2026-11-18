"""Schnellzeile: eine Zeile wird zur Aufgabe.

Parser-Tabelle (reine Funktion über window-Hooks), lernende Kategorie und
Bedienung im Browser. Uhr: Mittwoch, 11.11.2026, 10:00 (Europe/Berlin).
"""
from datetime import datetime
from zoneinfo import ZoneInfo

import pytest

from conftest import make_state, open_app, show_view, stored, task

BERLIN = ZoneInfo("Europe/Berlin")
TODAY = "2026-11-11"   # Mittwoch
MON = "2026-11-09"


def at(page, iso=f"{TODAY}T10:00:00"):
    page.clock.install(time=datetime.fromisoformat(iso).replace(tzinfo=BERLIN))


def parse(page, text, today=TODAY, base=None, tasks=None):
    return page.evaluate(
        """([text, today, base, tasks]) => parseQuickEntry(text, {
            todayKey: today, baseDay: base || undefined, categoryIndex: buildCategoryIndex(tasks || []) })""",
        [text, today, base, tasks or []],
    )


CASES = [
    # text, title, day, estimate, estimateExplicit, category, priority
    ("Steuer morgen 1,5h #finanzen !", "Steuer", "2026-11-12", 90, True, "finanzen", "high"),
    ("3 Kinder abholen", "3 Kinder abholen", TODAY, 30, False, "familie", "normal"),
    ("Bericht schreiben freitag 45min #arbeit", "Bericht schreiben", "2026-11-13", 45, True, "arbeit", "normal"),
    ("Mo. Arzt", "Arzt", "2026-11-16", 30, False, "gesundheit", "normal"),
    ("Mo Bericht", "Mo Bericht", TODAY, 30, False, "arbeit", "normal"),
    ("mittwoch Yoga", "Yoga", TODAY, 30, False, "gesundheit", "normal"),
    ("Präsentation übermorgen 1h30", "Präsentation", "2026-11-13", 90, True, "arbeit", "normal"),
    ("Präsentation uebermorgen 2 h", "Präsentation", "2026-11-13", 120, True, "arbeit", "normal"),
    ("Rechnung 24.11. 20 min", "Rechnung", "2026-11-24", 20, True, "finanzen", "normal"),
    ("Kalender 2.1. #orga", "Kalender", "2027-01-02", 30, False, "orga", "normal"),
    ("Steuer 1:30", "Steuer 1:30", TODAY, 30, False, "finanzen", "normal"),
    ("Projekt 600h", "Projekt", TODAY, 600, True, "arbeit", "normal"),
    ("Projekt dringend!", "Projekt dringend", TODAY, 30, False, "arbeit", "high"),
    ("Etwas #fin", "Etwas", TODAY, 30, False, "finanzen", "normal"),
    ("Etwas #xyz", "Etwas #xyz", TODAY, 30, False, "sonstiges", "normal"),
    ("Spaziergang #erh 45 Minuten", "Spaziergang", TODAY, 45, True, "erholung", "normal"),
    ("Lesen Ausrufe!punkt", "Lesen Ausrufe!punkt", TODAY, 30, False, "lernen", "normal"),
]


@pytest.mark.parametrize("text, title, day, estimate, explicit, category, priority", CASES)
def test_parser_table(page, text, title, day, estimate, explicit, category, priority):
    open_app(page)
    result = parse(page, text)
    assert (result["title"], result["day"], result["estimate"], result["estimateExplicit"],
            result["category"], result["priority"]) == (title, day, estimate, explicit, category, priority)


def test_conflicts_and_invalid_input(page):
    open_app(page)
    both = parse(page, "morgen heute Wäsche")
    assert both["day"] == TODAY and both["title"] == "morgen Wäsche" and both["hints"]
    clamp = parse(page, "Projekt 600h")
    assert any("begrenzt" in hint for hint in clamp["hints"])
    unknown = parse(page, "Etwas #xyz")
    assert any("unbekannt" in hint for hint in unknown["hints"])
    only_marker = parse(page, "! morgen 30min")
    assert only_marker["valid"] is False and only_marker["title"] == ""


def test_weekday_from_a_sunday_and_base_day(page):
    open_app(page)
    assert parse(page, "Plan montag", today="2026-11-15")["day"] == "2026-11-16"
    assert parse(page, "Plan sonntag", today="2026-11-15")["day"] == "2026-11-15"
    assert parse(page, "Plan", base="2026-11-20")["day"] == "2026-11-20"
    assert parse(page, "Plan heute", base="2026-11-20")["day"] == TODAY


def test_category_learns_from_own_titles_with_a_threshold(page):
    open_app(page)
    one = [{"title": "Atlas Kickoff", "category": "kreativ"}]
    assert parse(page, "Atlas Review", tasks=[]) ["category"] == "arbeit"       # Wörterbuch: review
    assert parse(page, "Atlas weiter", tasks=one)["categorySource"] == "default"  # 1 Treffer reicht nicht
    two_of_three = one + [{"title": "Atlas Skizzen", "category": "kreativ"},
                          {"title": "Atlas Budget", "category": "finanzen"}]
    learned = parse(page, "Atlas weiter", tasks=two_of_three)
    assert (learned["category"], learned["categorySource"]) == ("kreativ", "learned")
    explicit = parse(page, "Atlas weiter #privat", tasks=two_of_three)
    assert (explicit["category"], explicit["categorySource"]) == ("privat", "tag")


# --- Bedienung ---------------------------------------------------------------

def test_enter_plans_task_and_keeps_focus(page):
    at(page)
    open_app(page, make_state([]), query=f"?week={MON}")
    show_view(page, "week")
    page.keyboard.press("s")
    assert page.evaluate("document.activeElement.id") == "quickEntryWeek"
    page.keyboard.type("Steuer freitag 1,5h #finanzen !")
    chips = page.text_content("#quickEntryWeekChips")
    assert "Fr, 13. Nov" in chips and "1 Std 30" in chips and "! Hoch" in chips
    page.keyboard.press("Enter")

    saved = stored(page)["tasks"]
    assert [(t["title"], t["day"], t["estimate"], t["category"], t["priority"]) for t in saved] == [
        ("Steuer", "2026-11-13", 90, "finanzen", "high")]
    assert page.input_value("#quickEntryWeek") == ""
    assert page.evaluate("document.activeElement.id") == "quickEntryWeek"
    assert page.locator("#board .day-col[data-day='2026-11-13'] .task-title").inner_text() == "Steuer"
    assert "geplant" in page.text_content("#quickEntryStatus")
    page.reload()
    assert stored(page)["tasks"][0]["estimate"] == 90


def test_day_view_uses_the_selected_day(page):
    at(page)
    open_app(page, make_state([]), query=f"?week={MON}")
    show_view(page, "day")
    page.fill("#quickEntryDay", "Krafttraining 45min")
    page.press("#quickEntryDay", "Enter")
    [saved] = stored(page)["tasks"]
    assert (saved["day"], saved["category"], saved["estimate"]) == (MON, "gesundheit", 45)


def test_category_chip_can_be_changed_before_saving(page):
    at(page)
    open_app(page, make_state([]), query=f"?week={MON}")
    show_view(page, "week")
    page.fill("#quickEntryWeek", "Etwas Neues")
    page.select_option("#quickEntryWeekChips [data-quick-category]", "kreativ")
    assert "gewählt" in page.text_content("#quickEntryWeekChips")
    page.press("#quickEntryWeek", "Enter")
    assert stored(page)["tasks"][0]["category"] == "kreativ"


def test_ctrl_enter_opens_prefilled_dialog(page):
    at(page)
    open_app(page, make_state([]), query=f"?week={MON}")
    show_view(page, "week")
    page.fill("#quickEntryWeek", "Präsentation donnerstag 75min #arbeit !")
    page.press("#quickEntryWeek", "Control+Enter")
    assert page.evaluate("dom.taskDialog.open")
    assert page.input_value("#taskTitle") == "Präsentation"
    assert page.input_value("#taskEstimate") == "75"
    assert page.input_value("#taskPriority") == "high"
    assert page.evaluate("ui.modalDay") == "2026-11-12"
    assert stored(page)["tasks"] == []


def test_escape_clears_and_empty_title_is_not_saved(page):
    at(page)
    open_app(page, make_state([]), query=f"?week={MON}")
    show_view(page, "week")
    page.fill("#quickEntryWeek", "morgen 30min")
    page.press("#quickEntryWeek", "Enter")
    assert stored(page)["tasks"] == []
    assert "Titel" in page.text_content("#quickEntryWeekChips")
    page.press("#quickEntryWeek", "Escape")
    assert page.input_value("#quickEntryWeek") == ""


def test_task_outside_shown_week_offers_to_show_it(page):
    at(page)
    open_app(page, make_state([]), query=f"?week={MON}")
    show_view(page, "week")
    page.fill("#quickEntryWeek", "Zahnarzt 24.11.")
    page.press("#quickEntryWeek", "Enter")
    page.locator("#toast .toast-action").click()
    assert page.evaluate("isoDate(ui.anchor)") == "2026-11-24"


def test_n_still_opens_the_full_dialog(page):
    at(page)
    open_app(page, make_state([]), query=f"?week={MON}")
    show_view(page, "week")
    page.keyboard.press("n")
    assert page.evaluate("dom.taskDialog.open")


def test_quick_entry_fits_a_small_phone(page):
    page.set_viewport_size({"width": 375, "height": 800})
    at(page)
    open_app(page, make_state([]), query=f"?week={MON}")
    show_view(page, "week")
    page.fill("#quickEntryWeek", "Ein sehr langer Titel für eine Aufgabe morgen 1,5h #finanzen ! #xyz")
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    names = page.evaluate("""() => Array.from(document.querySelectorAll('#quickEntryWeekChips select'))
        .map((el) => el.getAttribute('aria-label'))""")
    assert names and names[0].startswith("Kategorie")
