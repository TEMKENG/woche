"""Kategorien: die neuen Lebensbereiche (Reisen, Glaube, Behörden) sind
überall auswählbar und sichtbar, alte Daten bleiben unverändert."""
from __future__ import annotations

from conftest import make_state, open_app, show_view, stored, task
from test_triage import boot

NEW = {"reisen": "Reisen & Ausflüge", "glaube": "Glaube & Gebet", "verwaltung": "Behörden & Papiere"}


def test_new_categories_are_selectable(page):
    open_app(page, make_state([]))
    page.evaluate("openTaskDialog()")
    options = page.eval_on_selector_all("#taskCategory option", "els => els.map(e => [e.value, e.textContent])")
    values = dict(options)
    for key, label in NEW.items():
        assert values[key] == label
    assert values["familie"] == "Familie & Kinder"
    assert len(values) == len(set(values.values())), "labels must be unique"


def test_every_category_has_an_icon(page):
    open_app(page, make_state([]))
    missing = page.evaluate("Object.keys(CATEGORIES).filter(k => !document.getElementById('i-cat-' + k))")
    assert missing == []


def test_new_category_survives_save_and_reload(page):
    open_app(page, make_state([task("r", "2026-11-18", title="Flug buchen", category="reisen"),
                               task("old", "2026-11-18", category="arbeit")]))
    page.reload()
    cats = {t["id"]: t["category"] for t in stored(page)["tasks"]}
    assert cats == {"r": "reisen", "old": "arbeit"}


def test_unknown_category_still_falls_back(page):
    open_app(page, make_state([task("x", "2026-11-18", category="gibtsnicht")]))
    assert page.evaluate("taskById('x').category") == "sonstiges"


def test_quick_entry_knows_new_categories(page):
    open_app(page, make_state([]))
    result = page.evaluate("""[
      parseQuickEntry('Koffer packen', { todayKey: '2026-11-18' }).category,
      parseQuickEntry('Moschee Freitag', { todayKey: '2026-11-18' }).category,
      parseQuickEntry('Antrag Bürgeramt', { todayKey: '2026-11-18' }).category,
      parseQuickEntry('Etwas #reisen', { todayKey: '2026-11-18' }).category,
    ]""")
    assert result == ["reisen", "glaube", "verwaltung", "reisen"]


def test_new_categories_in_statistics(page):
    state = make_state([task("r", "2026-11-18", title="Ausflug", category="reisen"),
                        task("g", "2026-11-18", title="Gebet", category="glaube", done=True, completedAt=1)])
    boot(page, state)
    names = page.eval_on_selector_all(".day-category-name", "els => els.map(e => e.textContent.trim())")
    assert set(names) == {"Reisen & Ausflüge", "Glaube & Gebet"}
    assert page.locator(".day-category-name .cat-icon").count() == 2
    show_view(page, "review")
    review = page.text_content("#categoryList")
    assert "Reisen & Ausflüge" in review and "Glaube & Gebet" in review
