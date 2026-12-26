"""Lückenlotse: echte freie Lücken zwischen festen Terminen und welche
flexiblen Aufgaben realistisch in die nächste passen.

Heute ist Mittwoch, 18.11.2026 (Europe/Berlin); die Uhrzeit variiert.
"""
from __future__ import annotations

from datetime import datetime
from zoneinfo import ZoneInfo

from conftest import make_state, stored, task
from test_triage import boot

BERLIN = ZoneInfo("Europe/Berlin")
WED, THU = "2026-11-18", "2026-11-19"


def at(hour: int, minute: int = 0, day: int = 18) -> datetime:
    return datetime(2026, 11, day, hour, minute, tzinfo=BERLIN)


def day_state(**extra) -> dict:
    tasks = [
        task("asr", WED, title="Asr", category="privat", time="14:30", estimate=15),
        task("pick", WED, title="Kinder abholen", category="familie", time="16:00", estimate=30),
        task("tax", WED, title="Steuer sortieren", category="finanzen", estimate=45),
        task("big", WED, title="Projekt Atlas", estimate=180, priority="high"),
        task("mail", WED, title="Mails", estimate=15, priority="low"),
        task("wander", WED, title="Keller aufräumen", category="haushalt", estimate=40, deferrals=4),
        task("done", WED, title="Erledigt", estimate=20, done=True, completedAt=1),
    ]
    return make_state(tasks, **extra)


# --- reine Funktionen ---------------------------------------------------------------

def test_gaps_between_blocks_frame_and_now(page):
    boot(page, make_state([]))
    gaps = page.evaluate("""computeGaps({ blocks: [{ start: 600, end: 660 }, { start: 640, end: 700 }, { start: 720, end: 730 }],
        frame: { start: '07:00', end: '22:00' }, now: 610 }).map(g => [g.start, g.end, g.minutes])""")
    # 10:10 is inside the (merged) 10:00–11:40 block; 11:40–12:00 is 20 min; 12:10–22:00 the rest
    assert gaps == [[700, 720, 20], [730, 1320, 590]]
    short = page.evaluate("computeGaps({ blocks: [{ start: 600, end: 650 }, { start: 660, end: 700 }], now: 600 }).map(g => g.start)")
    assert short == [700]  # the 10-minute transition is not free time
    assert page.evaluate("computeGaps({ blocks: [], frame: { start: '07:00', end: '22:00' }, now: 1330 })") == []
    whole = page.evaluate("computeGaps({ blocks: [{ start: 360, end: 480 }], frame: { start: '07:00', end: '22:00' } })")
    assert [(g["start"], g["end"]) for g in whole] == [(480, 1320)]
    invalid = page.evaluate("computeGaps({ frame: { start: '20:00', end: '08:00' } })")
    assert [(g["start"], g["end"]) for g in invalid] == [(420, 1320)]


def test_suggestions_rank_priority_wanderers_and_fit(page):
    boot(page, make_state([]))
    picked = page.evaluate("""suggestForGap(60, [
        { id: 'low', title: 'Mails', estimate: 15, priority: 'low' },
        { id: 'tax', title: 'Steuer', estimate: 45, priority: 'normal' },
        { id: 'wander', title: 'Keller', estimate: 40, priority: 'normal', deferrals: 4 },
        { id: 'high', title: 'Angebot', estimate: 30, priority: 'high' },
        { id: 'big', title: 'Atlas', estimate: 180, priority: 'high' },
        { id: 'fixed', title: 'Termin', estimate: 10, time: '15:00' },
        { id: 'done', title: 'Fertig', estimate: 10, done: true }]).map(s => s.task.id)""")
    assert picked == ["high", "wander", "tax"]


def test_personal_time_factor_is_used(page):
    boot(page, make_state([]))
    need = page.evaluate("""neededMinutes({ estimate: 40, category: 'arbeit', spent: 600 },
        { ready: true, globalFactor: 1.5, sampleCount: 9, categories: {} })""")
    assert need == 50  # 40 × 1.5 − 10 min already tracked


def test_balance_reports_overbooking_and_unfit(page):
    boot(page, make_state([]))
    balance = page.evaluate("""dayBalance([{ start: 840, end: 900, minutes: 60 }, { start: 960, end: 990, minutes: 30 }],
        [{ id: 'a', estimate: 45 }, { id: 'b', estimate: 120 }, { id: 'c', estimate: 20, time: '17:00' }])""")
    assert balance["needMinutes"] == 165 and balance["freeMinutes"] == 90 and balance["overbooked"] is True
    assert balance["unfit"] == [{"id": "b", "need": 120}]


# --- Tagesansicht --------------------------------------------------------------------

def test_next_gap_and_suggestions_in_day_view(page):
    # Angebrochene Minuten werden aufgerundet; die Ladezeit darf die Lücke nicht verkürzen.
    boot(page, day_state(), at=at(14, 50), fixed_time=True)
    assert page.is_visible("#gapPilot")
    assert "Jetzt frei bis 16:00" in page.text_content("#gapPilotTitle")
    ids = page.eval_on_selector_all("[data-gap-pick]", "els => els.map(e => e.dataset.gapPick)")
    assert ids == ["wander", "tax", "mail"]   # Atlas (3 h) does not fit 70 min
    gaps = page.eval_on_selector_all("#gapPilotGaps .gap-chip span", "els => els.map(e => e.textContent)")
    assert gaps == ["14:50–16:00", "16:30–22:00"]
    assert "Keine Lücke ist groß genug" not in page.text_content("#gapPilotBalance")


def test_short_gap_explains_instead_of_suggesting(page):
    boot(page, day_state(), at=at(14, 10))
    assert "Jetzt frei bis 14:30" in page.text_content("#gapPilotTitle")
    assert page.locator("[data-gap-pick]").count() == 1   # only "Mails" (15 min) fits 20 min


def test_gap_too_small_for_everything(page):
    state = make_state([task("tax", WED, title="Steuer", estimate=45), task("asr", WED, title="Asr", time="14:30", estimate=15)])
    boot(page, state, at=at(14, 10))
    assert page.locator("[data-gap-pick]").count() == 0
    assert "die kleinste braucht" in page.text_content("#gapPilotLead")


def test_overbooked_day_is_said_quietly(page):
    state = day_state()
    state["tasks"].append(task("huge", WED, title="Umzugskartons", estimate=400))
    boot(page, state, at=at(15, 0))
    balance = page.text_content("#gapPilotBalance")
    assert "passt heute nicht ganz" in balance and "Umzugskartons" in balance
    assert "is-over" in page.get_attribute("#gapPilot", "class")


def test_picking_selects_focus_without_starting_timer(page):
    boot(page, day_state(), at=at(14, 50))
    page.click("[data-gap-pick='tax']")
    assert page.evaluate("state.focusTaskId") == "tax"
    assert page.evaluate("state.activeTimer") is None
    assert page.text_content("#dayFocusTaskTitle") == "Steuer sortieren"


def test_running_timer_blocks_time_and_is_not_suggested(page):
    state = day_state()
    state["activeTimer"] = {"taskId": "tax", "startedAt": int(at(14, 50).timestamp() * 1000)}
    state["focusTaskId"] = "tax"
    boot(page, state, at=at(14, 50))
    ids = page.eval_on_selector_all("[data-gap-pick]", "els => els.map(e => e.dataset.gapPick)")
    assert "tax" not in ids
    # 45 min of Steuer still to do: the next gap starts at about 15:35
    first_gap = page.text_content("#gapPilotGaps .gap-chip span")
    assert first_gap.startswith("15:3")


def test_future_day_shows_free_total_past_day_hidden(page):
    state = day_state()
    state["tasks"].append(task("doc", THU, title="Arzt", time="09:00", estimate=60))
    boot(page, state, at=at(10, 0), query=f"?view=day&week={THU}")
    page.click(f"[data-day-strip='{THU}']")
    assert "frei an diesem Tag" in page.text_content("#gapPilotTitle")
    assert page.locator("[data-gap-pick]").count() == 0
    page.click("[data-day-strip='2026-11-17']")
    assert page.is_hidden("#gapPilot")


def test_day_frame_can_be_changed(page):
    boot(page, day_state(), at=at(14, 50))
    page.click("#gapPilotFrame summary")
    page.fill("#dayFrameEnd", "18:00")
    page.dispatch_event("#dayFrameEnd", "change")
    gaps = page.eval_on_selector_all("#gapPilotGaps .gap-chip span", "els => els.map(e => e.textContent)")
    assert gaps[-1] == "16:30–18:00"
    page.reload()
    assert "07:00–18:00" in page.text_content("#gapPilotFrameLabel")


def test_skipped_prayer_frees_its_slot(page):
    series = {**task("p", "2026-11-01", title="Asr", time="15:00", estimate=15),
              "repeat": {"frequency": "daily", "interval": 1, "occurrences": {WED: {"done": False, "completedAt": None, "spent": 0, "skipped": True}}}}
    boot(page, make_state([series]), at=at(14, 0), fixed_time=True)
    assert page.text_content("#gapPilotGaps .gap-chip span") == "14:00–22:00"


def test_nothing_is_changed_by_the_pilot(page):
    boot(page, day_state(), at=at(14, 50))
    before = stored(page)
    page.evaluate("renderAll(); renderAll();")
    after = stored(page)
    assert (before or {}).get("tasks") == (after or {}).get("tasks")
