"""Zeiterfassung unabhängig vom Timer: Buchungen sind die einzige Wahrheit.

Szenarien: manuelle Buchung ohne Timer, Timer, Kombination, Korrektur,
mehrere Buchungen und Tage, Doppelbuchungen, Statistiken, Zeitzonen.
Die Uhr steht auf Mittwoch, 11.11.2026, 10:00 (Europe/Berlin).
"""
from datetime import datetime
from zoneinfo import ZoneInfo

from conftest import make_state, open_app, show_view, stored, task, wait_for_condition

BERLIN = ZoneInfo("Europe/Berlin")
MON = "2026-11-09"
TUE = "2026-11-10"
WED = "2026-11-11"


def at(page, iso=f"{WED}T10:00:00"):
    page.clock.install(time=datetime.fromisoformat(iso).replace(tzinfo=BERLIN))


def base_state(**kw):
    return make_state([
        task("a", MON, title="Bericht schreiben", estimate=30),
        task("b", MON, title="Steuer erledigt", done=True, completedAt=1_762_700_000_000, estimate=60),
        task("c", TUE, title="Einkauf", category="haushalt"),
    ], **kw)

def on_day(state: dict, task_id: str, day: str) -> dict:
    """Moves one task of a fixture onto the given day (the focus only starts today's tasks)."""
    next(t for t in state["tasks"] if t["id"] == task_id)["day"] = day
    return state


def entries(page, task_id):
    return [e for e in stored(page)["sessions"] if e["taskId"] == task_id]


def spent(page, task_id):
    return next(t for t in stored(page)["tasks"] if t["id"] == task_id)["spent"]


def book(page, duration, date=None, note="", expect_saved=True):
    before = page.locator("#timeLogList .time-log-item").count()
    page.fill("#timeEntryDuration", duration)
    if date:
        page.fill("#timeEntryDate", date)
    page.fill("#timeEntryNote", note)
    page.click("#timeEntrySave")
    if expect_saved:
        # Polls from Python: requestAnimationFrame-based waits stall under the fake clock.
        try:
            wait_for_condition(page, "n => document.querySelectorAll('#timeLogList .time-log-item').length > n", arg=before)
        except AssertionError as error:  # surface the app's reason instead of a bare list mismatch
            hint = page.text_content("#timeEntryHint")
            value = page.input_value("#timeEntryDuration")
            raise AssertionError(f"Buchung {duration!r} am {date} nicht gespeichert (Feld: {value!r}): {hint}") from error


def open_task(page, task_id):
    page.evaluate("id => openTaskDialog(id)", task_id)
    page.locator("#timeLog").wait_for(state="visible")


# --- manuelle Buchung ohne Timer ---------------------------------------------

def test_manual_booking_without_timer_reaches_every_statistic(page):
    at(page)
    open_app(page, base_state(), query=f"?week={MON}")
    open_task(page, "a")
    book(page, "45", MON, "Entwurf geschrieben")

    [entry] = entries(page, "a")
    assert (entry["date"], entry["seconds"], entry["source"], entry["note"]) == (MON, 2700, "manual", "Entwurf geschrieben")
    assert spent(page, "a") == 2700
    assert page.evaluate("taskById('a').done") is False          # Status bleibt unberührt
    assert "45 Min" in page.text_content("#timeLogTotal")

    page.keyboard.press("Escape")
    show_view(page, "week")
    assert page.text_content("#focusMetric") == "45 Min"
    show_view(page, "review")
    assert page.text_content("#reviewTime") == "45 Min"
    assert "45 Min" in page.text_content("#dayChart .chart-day:first-child")
    assert "nachgetragen" in page.text_content("#sessionList")
    assert "Entwurf geschrieben" in page.text_content("#sessionList")


def test_completed_task_without_time_offers_booking(page):
    at(page)
    open_app(page, base_state(), query=f"?week={MON}")
    show_view(page, "review")
    page.click("#completedList [data-log-time-id='b']")
    page.locator("#timeLog").wait_for(state="visible")
    assert page.input_value("#timeEntryDuration") == "60"     # vorbelegt mit der Schätzung
    assert page.input_value("#timeEntryDate") == MON          # Arbeitstag der Aufgabe
    page.click("#timeEntrySave")
    assert spent(page, "b") == 3600
    assert page.evaluate("taskById('b').done") is True
    page.keyboard.press("Escape")
    assert page.locator("#completedList [data-log-time-id='b']").count() == 0
    assert "1 Std" in page.text_content("#completedList")


def test_enter_in_booking_field_books_and_keeps_dialog_open(page):
    at(page)
    open_app(page, base_state(), query=f"?week={MON}")
    open_task(page, "a")
    page.fill("#timeEntryDuration", "1:30")
    page.press("#timeEntryDuration", "Enter")
    assert [e["seconds"] for e in entries(page, "a")] == [5400]
    assert page.evaluate("dom.taskDialog.open")


# --- Timer, Kombination, mehrere Buchungen -----------------------------------

def test_timer_and_manual_bookings_add_up(page):
    at(page)
    open_app(page, on_day(base_state(focusTaskId="a"), "a", WED), query=f"?week={MON}")
    show_view(page, "week")
    page.click("#focusToggle")
    page.clock.fast_forward("10:00")
    page.click("#focusToggle")
    open_task(page, "a")
    book(page, "20", WED)
    sources = sorted((e["source"], e["seconds"], e["date"]) for e in entries(page, "a"))
    assert [(source, date) for source, _, date in sources] == [("manual", WED), ("timer", WED)]
    assert sources[0][1] == 1200
    # The fake clock keeps running in real time: allow runner latency on the timer part.
    assert abs(sources[1][1] - 600) <= 3
    assert spent(page, "a") == sources[0][1] + sources[1][1]
    assert page.locator("#timeLogList .time-log-item").count() == 2


def test_work_over_several_days_is_shown_per_day(page):
    at(page)
    open_app(page, base_state(), query=f"?week={MON}")
    open_task(page, "c")
    book(page, "30", MON)
    book(page, "1 h", WED, "Rest")
    assert spent(page, "c") == 5400
    page.keyboard.press("Escape")
    show_view(page, "review")
    values = page.locator("#dayChart .chart-day-value").all_text_contents()
    assert values[0] == "30 Min" and values[1] == "—" and values[2] == "1 Std"


def test_manual_booking_blocked_while_timer_runs_for_task(page):
    at(page)
    open_app(page, on_day(base_state(focusTaskId="a"), "a", WED), query=f"?week={MON}")
    show_view(page, "week")
    page.click("#focusToggle")
    open_task(page, "a")
    book(page, "15", WED, expect_saved=False)
    assert entries(page, "a") == []
    assert "Timer" in page.text_content("#timeEntryHint")


# --- Korrektur, Löschen, Doppelbuchungen -------------------------------------

def test_correcting_a_booking_does_not_duplicate_it(page):
    at(page)
    open_app(page, base_state(), query=f"?week={MON}")
    open_task(page, "a")
    book(page, "45", MON)
    page.click("[data-edit-entry]")
    assert page.input_value("#timeEntryDuration") == "45"
    page.fill("#timeEntryDuration", "1:00")
    page.fill("#timeEntryDate", TUE)
    page.click("#timeEntrySave")
    [entry] = entries(page, "a")
    assert (entry["seconds"], entry["date"]) == (3600, TUE)
    assert spent(page, "a") == 3600


def test_correcting_a_timer_booking(page):
    at(page)
    open_app(page, base_state(sessions=[{"id": "t1", "taskId": "a", "date": MON, "seconds": 3600,
                                         "endedAt": "2026-11-09T10:00:00Z"}]), query=f"?week={MON}")
    open_task(page, "a")
    page.click("[data-edit-entry='t1']")
    page.fill("#timeEntryDuration", "50")
    page.click("#timeEntrySave")
    [entry] = entries(page, "a")
    assert (entry["id"], entry["seconds"], entry["source"]) == ("t1", 3000, "timer")
    assert spent(page, "a") == 3000


def test_deleting_a_booking_can_be_undone(page):
    at(page)
    open_app(page, base_state(), query=f"?week={MON}")
    open_task(page, "a")
    book(page, "25", MON)
    page.click("[data-delete-entry]")
    assert entries(page, "a") == [] and spent(page, "a") == 0
    assert "gelöscht" in page.text_content("#timeEntryHint")
    page.click("#timeEntryHint [data-undo-entry]")      # Undo direkt im Dialog, nicht im verdeckten Toast
    assert [e["seconds"] for e in entries(page, "a")] == [1500]
    assert spent(page, "a") == 1500


def test_identical_booking_twice_is_rejected(page):
    at(page)
    open_app(page, base_state(), query=f"?week={MON}")
    open_task(page, "a")
    book(page, "45", MON, "gleich")
    book(page, "45", MON, "gleich", expect_saved=False)
    assert len(entries(page, "a")) == 1
    assert "gerade eben" in page.text_content("#timeEntryHint")


def test_invalid_bookings_are_rejected_with_a_reason(page):
    at(page)
    open_app(page, base_state(), query=f"?week={MON}")
    open_task(page, "a")
    book(page, "irgendwann", expect_saved=False)
    assert "Dauer" in page.text_content("#timeEntryHint")
    book(page, "30", "2026-11-12", expect_saved=False)
    assert "Zukunft" in page.text_content("#timeEntryHint")
    book(page, "20:00", MON)
    book(page, "5:00", MON, expect_saved=False)
    assert "24 Stunden" in page.text_content("#timeEntryHint")
    assert [e["seconds"] for e in entries(page, "a")] == [72000]


# --- Modell, Migration, Zeitzonen --------------------------------------------

def test_legacy_spent_becomes_a_booking_without_changing_totals(page):
    open_app(page, make_state([task("x", MON, spent=1800, done=True, completedAt=1_762_700_000_000)],
                              sessions=[{"id": "s", "taskId": "x", "date": MON, "seconds": 600,
                                         "endedAt": "2026-11-09T09:00:00Z"}]),
             query=f"?week={MON}")
    data = page.evaluate("state")
    assert data["tasks"][0]["spent"] == 1800
    legacy = [e for e in data["sessions"] if e["id"] != "s"]
    assert len(legacy) == 1 and legacy[0]["seconds"] == 1200 and legacy[0]["source"] == "manual"


def test_series_bookings_keep_occurrences_in_sync(page):
    at(page)
    series = task("r", MON, title="Laufen", repeat={"frequency": "daily", "windowStart": "06:00",
                                                    "windowEnd": "08:00", "occurrences": {}})
    open_app(page, make_state([series]), query=f"?week={MON}")
    open_task(page, f"r~{TUE}")
    book(page, "40", TUE)
    occurrences = stored(page)["tasks"][0]["repeat"]["occurrences"]
    assert occurrences[TUE]["spent"] == 2400 and occurrences[TUE]["done"] is False
    page.click("[data-delete-entry]")
    assert TUE not in stored(page)["tasks"][0]["repeat"]["occurrences"]


def test_duration_parser_and_day_split(page):
    open_app(page)
    parsed = page.evaluate("""() => ['45', '45 min', '1:30', '1,5 h', '2h 15m', '90m', '0:00', 'abc', '']
        .map((value) => parseDuration(value))""")
    assert parsed == [2700, 2700, 5400, 5400, 8100, 5400, 0, None, None]


def test_timer_booking_respects_berlin_midnight_and_dst(page):
    # Ende der Sommerzeit: 25.10.2026, 03:00 -> 02:00. 23:30 bis 03:30 Ortszeit sind 5 echte Stunden.
    at(page, "2026-10-24T23:30:00")
    open_app(page, make_state([task("n", "2026-10-24", title="Nachtschicht", estimate=300)], focusTaskId="n"),
             query="?week=2026-10-19")
    show_view(page, "week")
    page.click("#focusToggle")
    page.clock.fast_forward("05:00:00")
    page.click("#focusToggle")
    parts = [(e["date"], e["seconds"]) for e in entries(page, "n")]
    assert [date for date, _ in parts] == ["2026-10-24", "2026-10-25"]
    # Start liegt etwas nach der vollen Sekunde und die Uhr läuft real weiter: Teile auf ±5 s, Summe gleich spent.
    assert abs(parts[0][1] - 1800) <= 5 and abs(parts[1][1] - 16200) <= 5
    assert sum(seconds for _, seconds in parts) == spent(page, "n")
    assert abs(spent(page, "n") - 18000) <= 5


def test_live_timer_counts_in_day_statistics(page):
    at(page)
    open_app(page, on_day(base_state(focusTaskId="a"), "a", WED), query=f"?week={WED}")
    show_view(page, "week")
    page.click("#focusToggle")
    page.clock.fast_forward("20:00")
    wait_for_condition(page, "document.getElementById('focusMetric').textContent === '20 Min'")
    show_view(page, "day")
    assert page.text_content("#dayFocusMetric") == "20 Min"


def test_manual_time_feeds_the_personal_estimation_factor(page):
    at(page)
    open_app(page, base_state(), query=f"?week={MON}")
    before = page.evaluate("buildCalibration(state.tasks).sampleCount")
    open_task(page, "b")
    book(page, "90", MON)
    assert page.evaluate("buildCalibration(state.tasks).sampleCount") == before + 1
