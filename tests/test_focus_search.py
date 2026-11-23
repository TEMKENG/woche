"""Suche im Fokusmodus (Wochenansicht): filtert sofort beim Tippen, ändert
keine Aufgabe, lässt sich zurücksetzen und hat einen Leerzustand. Als Fokus
wählbar sind nur Treffer von heute; die übrigen öffnen die Details.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).
"""
from __future__ import annotations

from conftest import make_state, stored, task
from test_triage import boot


def week() -> dict:
    return make_state([
        task("a", "2026-11-16", title="Präsentation bauen", category="arbeit", notes="Folien für Atlas"),
        task("b", "2026-11-18", title="Steuer sortieren", category="finanzen", priority="high"),
        task("c", "2026-11-19", title="Kinder Karate", category="familie"),
        task("d", "2026-11-20", title="Zahnarzt anrufen", category="gesundheit"),
        task("e", "2026-11-18", title="Erledigt", done=True, completedAt=1),
    ], focusTaskId="a")


def results(page) -> list[str]:
    """All hits: today's can be picked (data-focus-pick), other days open the details (data-focus-open)."""
    return page.eval_on_selector_all("#focusResults button[data-focus-pick], #focusResults button[data-focus-open]",
                                     "els => els.map(e => e.dataset.focusPick || e.dataset.focusOpen)")


def test_filters_while_typing_by_title_category_notes_day(page):
    boot(page, week(), query="?view=week")
    assert page.is_hidden("#focusResults")
    page.fill("#focusSearch", "steu")
    assert results(page) == ["b"]
    page.fill("#focusSearch", "familie")
    assert results(page) == ["c"]
    page.fill("#focusSearch", "atlas")
    assert results(page) == ["a"]
    page.fill("#focusSearch", "freitag")
    assert results(page) == ["d"]
    page.fill("#focusSearch", "praesentation")  # umlaut folding
    assert results(page) == ["a"]
    page.fill("#focusSearch", "hoch steuer")  # AND of words, priority label
    assert results(page) == ["b"]
    assert "e" not in results(page)


def test_search_never_changes_tasks(page):
    boot(page, week(), query="?view=week")
    before = stored(page)
    page.fill("#focusSearch", "zahn")
    page.fill("#focusSearch", "")
    page.fill("#focusSearch", "xyz")
    after = stored(page)
    assert after == before or after is None or after["tasks"] == before["tasks"]
    assert page.evaluate("state.focusTaskId") == "a"


def test_empty_state_and_reset(page):
    boot(page, week(), query="?view=week")
    page.fill("#focusSearch", "gibtsnicht")
    assert "Keine offene Aufgabe" in page.text_content("#focusResults")
    page.click("#focusResults [data-focus-search-reset]")
    assert page.input_value("#focusSearch") == ""
    assert page.is_hidden("#focusResults")


def test_escape_and_clear_button(page):
    boot(page, week(), query="?view=week")
    page.fill("#focusSearch", "karate")
    assert page.is_visible("#focusSearchClear")
    page.click("#focusSearchClear")
    assert page.input_value("#focusSearch") == ""
    page.fill("#focusSearch", "karate")
    page.press("#focusSearch", "Escape")
    assert page.input_value("#focusSearch") == ""


def test_pick_by_enter_selects_focus_task(page):
    boot(page, week(), query="?view=week")
    # Only today's tasks can become the focus (Mittwoch: "Steuer sortieren").
    page.fill("#focusSearch", "steu")
    page.press("#focusSearch", "Enter")
    assert page.evaluate("state.focusTaskId") == "b"
    assert page.input_value("#focusTaskSelect") == "b"
    assert page.input_value("#focusSearch") == ""


def test_arrow_keys_and_click(page):
    boot(page, week(), query="?view=week")
    page.fill("#focusSearch", "a")  # many hits
    page.press("#focusSearch", "ArrowDown")
    page.keyboard.press("ArrowDown")
    focused = page.evaluate("document.activeElement.dataset.focusPick || document.activeElement.dataset.focusOpen")
    assert focused == results(page)[1]
    page.click("#focusResults [data-focus-pick='b']")
    assert page.evaluate("state.focusTaskId") == "b"


def test_slash_shortcut_and_disabled_while_timer_runs(page):
    boot(page, week(), query="?view=week")
    page.keyboard.press("/")
    assert page.evaluate("document.activeElement.id") == "focusSearch"
    page.press("#focusSearch", "Escape")
    page.click("#focusToggle")
    assert page.is_disabled("#focusSearch")
    assert "Timer läuft" in page.get_attribute("#focusSearch", "placeholder")


def test_search_stays_fast_with_many_tasks(page):
    tasks = [task(f"t{i}", "2026-11-18", title=f"Aufgabe {i} Projekt", notes="lorem " * 20) for i in range(3000)]
    boot(page, make_state(tasks), query="?view=week")
    elapsed = page.evaluate("""() => { const t = performance.now();
        const input = document.getElementById('focusSearch');
        for (const q of ['p', 'pr', 'pro', 'proj', 'projekt 29']) { input.value = q; input.dispatchEvent(new Event('input')); }
        return performance.now() - t; }""")
    assert elapsed < 500, elapsed
    assert len(results(page)) == 8
    assert "weitere" in page.text_content("#focusResults")
