"""Kategorien und Kategoriensuche.

Die Kategorieliste entspricht der verbindlichen Zielkonfiguration. Die Suche
findet Kategorien über ihre sichtbare Bezeichnung und ihren Schlüssel:
"#Gebe" findet "Glaube & Gebet", für alle Kategorien nach derselben Regel.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).
"""
from __future__ import annotations

import pytest

from conftest import make_state, stored, task
from test_triage import TODAY, boot

TARGET = {
    "arbeit": ("Arbeit", "#e86c4b", "#a94930"),
    "familie": ("Familie & Kinder", "#d75f88", "#a63c63"),
    "privat": ("Privat", "#6d8fe4", "#4968b3"),
    "soziales": ("Soziales", "#4f9fc7", "#2d7492"),
    "haushalt": ("Haushalt", "#4c9b87", "#256b5b"),
    "finanzen": ("Finanzen", "#7d8f5a", "#5d6c3c"),
    "verwaltung": ("Behörden & Papiere", "#6f8296", "#4a5a6b"),
    "orga": ("Orga", "#bd9551", "#896428"),
    "gesundheit": ("Gesundheit", "#4d9f76", "#357554"),
    "glaube": ("Glaube & Gebet", "#5866b8", "#3c478f"),
    "reisen": ("Reisen & Ausflüge", "#1f9eb3", "#14707f"),
    "erholung": ("Erholung", "#d1935d", "#a36532"),
    "lernen": ("Lernen", "#9575d3", "#6d4dab"),
    "kreativ": ("Kreativ", "#b263ad", "#803f7c"),
    "sonstiges": ("Sonstiges", "#969187", "#6b675e"),
}


def match(page, term):
    return page.evaluate("async (t) => (await import('/js/category-search.js')).matchCategories(t).map((m) => m.key)", term)


def scenario():
    return make_state([
        task("gebet", TODAY, title="Abendgebet", category="glaube"),
        task("bibel", TODAY, title="Bibelkreis vorbereiten", category="glaube"),
        task("amt", TODAY, title="Ausweis verlängern", category="verwaltung"),
        task("see", TODAY, title="Ausflug planen", category="reisen"),
        task("job", TODAY, title="Gebetsraum-Plan fürs Büro", category="arbeit"),
        task("kind", TODAY, title="Elternabend", category="familie"),
    ])


def results(page, box="#dayFocusResults"):
    return page.eval_on_selector_all(f"{box} [data-focus-pick], {box} [data-focus-open]",
                                     "els => els.map(e => e.dataset.focusPick || e.dataset.focusOpen)")


def test_categories_match_the_target_configuration(page):
    boot(page, scenario())
    actual = page.evaluate("async () => (await import('/js/state-model.js')).CATEGORIES")
    assert list(actual) == list(TARGET)
    for key, (label, color, ink) in TARGET.items():
        assert actual[key] == {"label": label, "color": color, "ink": ink}
    options = page.eval_on_selector_all("#taskCategory option", "els => els.map(e => [e.value, e.textContent.trim()])")
    assert options == [[key, label] for key, (label, _, _) in TARGET.items()]


def test_existing_tasks_keep_their_categories(page):
    boot(page, scenario())
    page.evaluate("() => { taskById('gebet').notes = 'x'; saveState(); }")
    saved = {t["id"]: t["category"] for t in stored(page)["tasks"]}
    assert saved == {"gebet": "glaube", "bibel": "glaube", "amt": "verwaltung", "see": "reisen",
                     "job": "arbeit", "kind": "familie"}


@pytest.mark.parametrize("term, expected", [
    ("#Gebe", ["glaube"]),
    ("#gebet", ["glaube"]),
    ("#GLAUBE", ["glaube"]),
    ("#behörde", ["verwaltung"]),
    ("#behoerde", ["verwaltung"]),
    ("#behorde", ["verwaltung"]),
    ("#papier", ["verwaltung"]),
    ("#ausflüge", ["reisen"]),
    ("#ausfluge", ["reisen"]),
    ("#kinder", ["familie"]),
    ("#verw", ["verwaltung"]),
    ("#er", ["erholung"]),
    ("#reat", ["kreativ"]),
    ("#xyz", []),
])
def test_category_matching_by_label_and_key(page, term, expected):
    boot(page, scenario())
    assert match(page, term) == expected


def test_hash_gebe_filters_to_glaube_und_gebet(page):
    boot(page, scenario())
    page.fill("#dayFocusSearch", "#Gebe")
    # Nur Aufgaben der Kategorie – nicht die Arbeitsaufgabe, die "Gebet" im Titel trägt.
    assert sorted(results(page)) == ["bibel", "gebet"]
    chips = page.eval_on_selector_all("#dayFocusResults [data-focus-category]", "els => els.map(e => e.textContent.trim())")
    assert chips == ["Glaube & Gebet"]


def test_category_and_words_combine(page):
    boot(page, scenario())
    page.fill("#dayFocusSearch", "#gebe bibel")
    assert results(page) == ["bibel"]


def test_other_categories_by_label(page):
    boot(page, scenario())
    page.fill("#dayFocusSearch", "#Behörden")
    assert results(page) == ["amt"]
    page.fill("#dayFocusSearch", "#ausfl")
    assert results(page) == ["see"]
    page.fill("#dayFocusSearch", "#Kinder")
    assert results(page) == ["kind"]


def test_choosing_a_category_chip_makes_the_filter_exact(page):
    boot(page, scenario())
    page.fill("#dayFocusSearch", "#beh")
    page.click("#dayFocusResults [data-focus-category='verwaltung']")
    assert page.input_value("#dayFocusSearch") == "#verwaltung"
    assert results(page) == ["amt"]


def test_week_search_understands_categories_too(page):
    boot(page, scenario(), query="?view=week")
    page.fill("#focusSearch", "#Gebe")
    assert sorted(results(page, "#focusResults")) == ["bibel", "gebet"]


def test_idea_search_understands_categories(page):
    state = scenario()
    state["ideas"] = [
        {"id": "i1", "title": "Gebetskreis gründen", "category": "glaube", "createdAt": 1},
        {"id": "i2", "title": "Gebet im Büro?", "category": "arbeit", "createdAt": 2},
    ]
    boot(page, state, query="?view=ideas")
    page.fill("#ideaSearch", "#gebe")
    titles = page.eval_on_selector_all("#ideasList .idea-open strong",
                                       "els => els.map(e => e.textContent.trim())")
    assert titles == ["Gebetskreis gründen"]


def test_quick_entry_accepts_category_labels(page):
    boot(page, scenario())
    parsed = page.evaluate("parseQuickEntry('Rosenkranz #gebet', '2026-11-18')")
    assert parsed["category"] == "glaube"
    assert page.evaluate("parseQuickEntry('Bericht #arbeit', '2026-11-18').category") == "arbeit"
