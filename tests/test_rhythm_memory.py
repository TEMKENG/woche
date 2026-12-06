"""Wiederkehr-Gedächtnis (js/rhythm-memory.js): Dinge, die regelmäßig wieder-
kehren, aber nie als Serie angelegt wurden, werden aus erledigten Aufgaben
erkannt und rechtzeitig wieder vorgeschlagen.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).
"""
from __future__ import annotations

import json

from conftest import DEVICE_KEY, STORAGE_KEY, make_state, show_view, stored, task
from test_triage import TODAY, boot

RHYTHM_KEY = "woche.rhythm.v1"

# Haare schneiden alle 6 Wochen; der nächste Termin ist genau heute.
HAIRCUT_DAYS = ["2026-06-03", "2026-07-15", "2026-08-26", "2026-10-07"]


def haircuts(**kw) -> list[dict]:
    return [task(f"h{index}", day, title="Haare schneiden", category="privat", done=True,
                 completedAt=1, estimate=45, spent=50 * 60, **kw)
            for index, day in enumerate(HAIRCUT_DAYS)]


def suggest(page, tasks: list[dict], dismissals: dict | None = None, today: str = TODAY) -> list[dict]:
    return page.evaluate(
        """([tasks, dismissals, todayKey]) => rhythmSuggestions({ tasks, sessions: [], todayKey, dismissals })""",
        [tasks, dismissals or {}, today])


def rhythm_state(extra: list[dict] | None = None) -> dict:
    return make_state(haircuts() + [task("today", TODAY, title="Team-Sync")] + (extra or []))


# --- Rechenkern -----------------------------------------------------------------

def test_title_tokens_fold_umlauts_and_drop_noise(page):
    boot(page, make_state([]))
    tokens = page.evaluate("titleTokens('Steuererklärung 2025 machen für März!')")
    assert tokens == ["steuer"]
    assert page.evaluate("titleTokens('Haare schneiden lassen')") == ["haare", "schnei"]
    assert page.evaluate("titleTokens('Zahnarzt')") == ["zahnar"]


def test_steady_rhythm_is_suggested_when_due(page):
    boot(page, make_state([]))
    result = suggest(page, haircuts())
    assert len(result) == 1
    item = result[0]
    assert item["kind"] == "rhythm"
    assert item["title"] == "Haare schneiden"
    assert item["intervalDays"] == 42
    assert item["spreadDays"] == 0
    assert item["nextDay"] == TODAY
    assert item["status"] == "due"
    assert item["suggestedDay"] == TODAY
    # Median of the really booked time (50 min), rounded to 5.
    assert item["estimate"] == 50
    assert item["seriesRule"] == {"frequency": "weekly", "interval": 6, "weekdays": [3]}


def test_rhythm_waits_until_its_window_opens(page):
    boot(page, make_state([]))
    # Two weeks earlier the next haircut is still far away: say nothing.
    assert suggest(page, haircuts(), today="2026-11-04") == []
    # A few days before it is "bald fällig".
    soon = suggest(page, haircuts(), today="2026-11-14")
    assert [item["status"] for item in soon] == ["soon"]


def test_long_overdue_rhythm_goes_quiet(page):
    boot(page, make_state([]))
    # Six weeks + three weeks later it was probably dropped on purpose.
    assert suggest(page, haircuts(), today="2026-12-10") == []


def test_irregular_history_is_not_a_rhythm(page):
    boot(page, make_state([]))
    days = ["2026-03-02", "2026-03-09", "2026-06-20", "2026-07-01", "2026-11-10"]
    tasks = [task(f"x{i}", day, title="Fenster putzen", category="haushalt", done=True, completedAt=1)
             for i, day in enumerate(days)]
    assert suggest(page, tasks) == []


def test_open_task_or_series_keeps_it_quiet(page):
    boot(page, make_state([]))
    planned = task("p", "2026-11-21", title="Haare schneiden lassen", category="privat")
    assert suggest(page, haircuts() + [planned]) == []
    series = task("s", "2026-01-07", title="Haare schneiden", category="privat",
                  repeat={"frequency": "weekly", "interval": 6, "weekdays": [3], "occurrences": {}})
    assert suggest(page, haircuts() + [series]) == []


def test_one_word_titles_need_the_same_category(page):
    boot(page, make_state([]))
    mixed = [task(f"m{i}", day, title="Einkaufen", category=("haushalt" if i % 2 else "arbeit"),
                  done=True, completedAt=1)
             for i, day in enumerate(["2026-09-09", "2026-09-30", "2026-10-21", "2026-11-11"])]
    # Alternating categories: neither group has three days, so no rhythm is claimed.
    assert suggest(page, mixed, today="2026-12-02") == []


def test_echo_of_last_year_only_for_life_admin(page):
    boot(page, make_state([]))
    tax = task("tax", "2025-11-25", title="Kfz-Steuer überweisen", category="finanzen", done=True, completedAt=1)
    work = task("work", "2025-11-25", title="Jahresbericht abgeben", category="arbeit", done=True, completedAt=1)
    result = suggest(page, [tax, work])
    assert [item["title"] for item in result] == ["Kfz-Steuer überweisen"]
    assert result[0]["kind"] == "echo"
    assert result[0]["nextDay"] == "2026-11-25"


def test_dismissals_are_respected(page):
    boot(page, make_state([]))
    signature = suggest(page, haircuts())[0]["signature"]
    assert suggest(page, haircuts(), {signature: {"until": "never"}}) == []
    assert suggest(page, haircuts(), {signature: {"until": "2026-11-25"}}) == []
    # An expired postponement no longer applies.
    assert len(suggest(page, haircuts(), {signature: {"until": TODAY}})) == 1


def test_one_year_of_data_stays_fast_and_bounded(page):
    boot(page, make_state([]))
    result = page.evaluate("""() => {
        const tasks = [];
        for (let offset = -365; offset < 0; offset++) {
            const day = isoDate(addDays(parseISODate('2026-11-18'), offset));
            for (let i = 0; i < 6; i++) tasks.push({ id: `b${offset}-${i}`, title: `Vorhaben ${offset}/${i}`,
                day, category: 'arbeit', estimate: 30, spent: 0, done: true, completedAt: 1, createdAt: 1 });
        }
        const start = performance.now();
        const items = rhythmSuggestions({ tasks, sessions: [], todayKey: '2026-11-18' });
        return { count: items.length, ms: performance.now() - start };
    }""")
    assert result["count"] <= 3
    # Generous bound (CI machines are slow); measured locally in the low milliseconds.
    assert result["ms"] < 1000


# --- Oberfläche -----------------------------------------------------------------

def test_week_band_offers_to_plan_it(page):
    boot(page, rhythm_state(), query="?view=week")
    assert page.is_visible("#rhythmPanel")
    row = page.locator("#rhythmList .rhythm-item")
    assert row.count() == 1
    assert "Haare schneiden" in row.inner_text()
    assert "alle 6 Wochen" in row.inner_text()
    page.click("#rhythmList [data-rhythm-plan]")
    data = stored(page)
    planned = [t for t in data["tasks"] if t["title"] == "Haare schneiden" and not t["done"]]
    assert len(planned) == 1
    assert planned[0]["day"] == TODAY
    assert planned[0]["category"] == "privat"
    assert planned[0]["estimate"] == 50
    # Planned now: the band goes quiet, the task is on today's column.
    assert not page.is_visible("#rhythmPanel")
    assert page.locator(f"#board .day-col[data-day='{TODAY}'] [data-task-id='{planned[0]['id']}']").count() == 1
    assert not page.errors


def test_plan_can_be_undone(page):
    boot(page, rhythm_state(), query="?view=week")
    page.click("#rhythmList [data-rhythm-plan]")
    page.click(".toast button")
    data = stored(page)
    assert not [t for t in data["tasks"] if t["title"] == "Haare schneiden" and not t["done"]]
    assert page.is_visible("#rhythmPanel")


def test_series_is_created_from_the_rhythm(page):
    boot(page, rhythm_state(), query="?view=week")
    page.click("#rhythmList [data-rhythm-series]")
    series = [t for t in stored(page)["tasks"] if t.get("repeat")]
    assert len(series) == 1
    assert series[0]["repeat"]["frequency"] == "weekly"
    assert series[0]["repeat"]["interval"] == 6
    assert series[0]["day"] == TODAY
    assert "Serie" in page.text_content(".toast")


def test_later_and_never_stay_on_this_device(page):
    boot(page, rhythm_state(), query="?view=week")
    page.click("#rhythmList [data-rhythm-snooze]")
    assert not page.is_visible("#rhythmPanel")
    device = json.loads(page.evaluate("k => localStorage.getItem(k)", RHYTHM_KEY))
    entry = next(iter(device.values()))
    assert entry == {"until": "2026-11-25"}
    # Nothing about it reaches the shared document.
    raw = page.evaluate("k => localStorage.getItem(k)", STORAGE_KEY)
    assert "rhythm" not in raw
    assert page.evaluate("k => localStorage.getItem(k)", DEVICE_KEY) is None or "rhythm" not in page.evaluate(
        "k => localStorage.getItem(k)", DEVICE_KEY)
    page.reload()
    show_view(page, "week")
    assert not page.is_visible("#rhythmPanel")


def test_never_can_be_undone(page):
    boot(page, rhythm_state(), query="?view=week")
    page.click("#rhythmList [data-rhythm-dismiss]")
    assert not page.is_visible("#rhythmPanel")
    page.click(".toast button")
    assert page.is_visible("#rhythmPanel")
    assert json.loads(page.evaluate("k => localStorage.getItem(k)", RHYTHM_KEY)) == {}


def test_day_view_shows_one_line_that_leads_to_the_week(page):
    boot(page, rhythm_state())
    assert page.is_visible("#dayRhythmHint")
    assert "„Haare schneiden“ steht nach deinem Rhythmus wieder an." in page.text_content("#dayRhythmHintText")
    page.click("#dayRhythmHint [data-rhythm-open]")
    assert page.evaluate("ui.view") == "week"
    assert page.is_visible("#rhythmPanel")


def test_titles_are_escaped(page):
    evil = [task(f"e{i}", day, title='<img src=x onerror="window.__xss=1">Haare schneiden',
                 category="privat", done=True, completedAt=1)
            for i, day in enumerate(HAIRCUT_DAYS)]
    boot(page, make_state(evil), query="?view=week")
    assert page.is_visible("#rhythmPanel")
    assert page.locator("#rhythmList img").count() == 0
    assert page.evaluate("window.__xss") is None


def test_other_weeks_do_not_show_the_band(page):
    boot(page, rhythm_state(), query="?view=week&week=2026-11-30")
    assert not page.is_visible("#rhythmPanel")
