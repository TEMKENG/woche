"""Fix 1: Aufgabenabschluss erfordert vorherige Zeiterfassung ohne Doppelbuchung."""
from __future__ import annotations

from datetime import date, timedelta

from conftest import make_state, open_app, show_view, task


TODAY = date.today().isoformat()
YESTERDAY = (date.today() - timedelta(days=1)).isoformat()


def test_complete_without_timer_requires_time_and_stays_open_on_cancel(page):
    state = make_state([task("a", TODAY, title="Angebot schreiben", estimate=45)])
    open_app(page, state, query=f"?week={TODAY}")
    show_view(page, "day")

    # Klick auf Erledigen öffnet den Abschluss-Dialog statt sofort abzuschließen
    page.click("[data-day-check-id='a']")
    page.wait_for_selector("#completeTaskDialog[open]")
    assert not page.evaluate("taskById('a').done")

    # Leeres Absenden ohne vorhandene Zeit wird abgelehnt, Aufgabe bleibt offen
    page.click("#completeConfirmBtn")
    assert page.locator("#completeTaskDialog[open]").is_visible()
    assert not page.locator("#completeTimeError").is_hidden()
    assert not page.evaluate("taskById('a').done")

    # Abbrechen über Button -> Aufgabe bleibt offen, keine Buchung
    page.click("#completeCancelBtn")
    page.wait_for_selector("#completeTaskDialog", state="hidden")
    assert not page.evaluate("taskById('a').done")
    assert page.evaluate("state.sessions.length") == 0

    # Erneut öffnen und über Esc abbrechen -> Aufgabe bleibt offen
    page.click("[data-day-check-id='a']")
    page.wait_for_selector("#completeTaskDialog[open]")
    page.keyboard.press("Escape")
    page.wait_for_selector("#completeTaskDialog", state="hidden")
    assert not page.evaluate("taskById('a').done")

    # Erneut öffnen, 35 Min eingeben und bestätigen -> Zeit gebucht + Aufgabe erledigt
    page.click("[data-day-check-id='a']")
    page.wait_for_selector("#completeTaskDialog[open]")
    page.fill("#completeDurationInput", "35")
    page.fill("#completeNoteInput", "Endfassung")
    page.click("#completeConfirmBtn")
    page.wait_for_selector("#completeTaskDialog", state="hidden")

    result = page.evaluate("""() => ({
      done: taskById('a').done,
      spent: taskById('a').spent,
      sessions: state.sessions.filter(s => s.taskId === 'a'),
    })""")
    assert result["done"] is True
    assert result["spent"] == 35 * 60
    assert len(result["sessions"]) == 1
    assert result["sessions"][0]["source"] == "manual"
    assert result["sessions"][0]["note"] == "Endfassung"


def test_complete_considers_existing_time_and_prevents_double_booking(page):
    sessions = [{
        "id": "s1",
        "taskId": "a",
        "date": TODAY,
        "seconds": 1800,
        "endedAt": f"{TODAY}T10:00:00.000Z",
        "source": "manual",
        "note": "Teil 1",
    }]
    state = make_state([task("a", TODAY, title="Steuerbelege", estimate=60, spent=1800)], sessions=sessions)
    open_app(page, state, query=f"?week={TODAY}")
    show_view(page, "week")

    page.click("#board [data-check-id='a']")
    page.wait_for_selector("#completeTaskDialog[open]")
    info = page.locator("#completeExistingInfo").inner_text()
    assert "30 Min" in info

    # Ohne weitere Eingabe bestätigen -> keine zusätzliche Doppelbuchung!
    page.click("#completeConfirmBtn")
    page.wait_for_selector("#completeTaskDialog", state="hidden")

    after = page.evaluate("""() => ({
      done: taskById('a').done,
      spent: taskById('a').spent,
      count: state.sessions.filter(s => s.taskId === 'a').length,
    })""")
    assert after == {"done": True, "spent": 1800, "count": 1}

    # Wieder öffnen und erneut abschließen mit +15 Min Zusatzzeit -> exakt 45 Min in 2 Buchungen
    page.click("#board [data-check-id='a']")
    assert not page.evaluate("taskById('a').done")
    page.click("#board [data-check-id='a']")
    page.wait_for_selector("#completeTaskDialog[open]")
    page.fill("#completeDurationInput", "15")
    page.click("#completeConfirmBtn")
    page.wait_for_selector("#completeTaskDialog", state="hidden")

    final = page.evaluate("""() => ({
      done: taskById('a').done,
      spent: taskById('a').spent,
      count: state.sessions.filter(s => s.taskId === 'a').length,
    })""")
    assert final == {"done": True, "spent": 2700, "count": 2}


def test_complete_with_running_timer_only_books_once_and_preserves_timer_on_cancel(page):
    started_ms = page.evaluate("Date.now()") if False else None
    state = make_state([task("a", TODAY, title="Fokus-Arbeit", estimate=30)], focusTaskId="a")
    open_app(page, state, query=f"?week={TODAY}")
    # Timer künstlich vor 12 Minuten gestartet
    page.evaluate("""() => {
      state.activeTimer = { taskId: 'a', startedAt: Date.now() - 12 * 60 * 1000 };
      saveState();
      renderAll();
    }""")
    show_view(page, "day")

    # Im Abschlussdialog abbrechen -> Timer läuft weiter, keine Buchung!
    page.click("#dayFocusDone")
    page.wait_for_selector("#completeTaskDialog[open]")
    assert "Timer läuft" in page.locator("#completeExistingInfo").inner_text()
    page.click("#completeCancelBtn")
    page.wait_for_selector("#completeTaskDialog", state="hidden")
    assert page.evaluate("Boolean(state.activeTimer && state.activeTimer.taskId === 'a')")
    assert page.evaluate("state.sessions.length") == 0
    assert not page.evaluate("taskById('a').done")

    # Erneut abschließen und bestätigen -> Timer wird genau einmal gestoppt & gebucht
    page.click("#dayFocusDone")
    page.wait_for_selector("#completeTaskDialog[open]")
    page.click("#completeConfirmBtn")
    page.wait_for_selector("#completeTaskDialog", state="hidden")

    res = page.evaluate("""() => ({
      done: taskById('a').done,
      activeTimer: state.activeTimer,
      sessions: state.sessions.filter(s => s.taskId === 'a'),
      spent: taskById('a').spent,
    })""")
    assert res["done"] is True
    assert res["activeTimer"] is None
    assert len(res["sessions"]) == 1
    assert res["sessions"][0]["source"] == "timer"
    assert 700 <= res["spent"] <= 760


def test_undo_completion_removes_newly_created_completion_session(page):
    state = make_state([task("a", TODAY, title="Kurzaufgabe", estimate=20)])
    open_app(page, state, query=f"?week={TODAY}")
    show_view(page, "week")

    page.click("#board [data-check-id='a']")
    page.wait_for_selector("#completeTaskDialog[open]")
    page.click("#completeEstimateBtn")
    page.click("#completeConfirmBtn")
    page.wait_for_selector("#completeTaskDialog", state="hidden")

    assert page.evaluate("taskById('a').done") is True
    assert page.evaluate("state.sessions.length") == 1

    # Toast-Rückgängig öffnet wieder und entfernt die eben erzeugte Abschlussbuchung (keine Doppelbuchung beim nächsten Mal)
    page.click("#toast button")
    assert page.evaluate("taskById('a').done") is False
    assert page.evaluate("state.sessions.length") == 0
    assert page.evaluate("taskById('a').spent") == 0


def test_complete_from_task_dialog_and_day_limit_validation(page):
    sessions = [{
        "id": "s-full",
        "taskId": "other",
        "date": YESTERDAY,
        "seconds": 23 * 3600 + 30 * 60,
        "endedAt": f"{YESTERDAY}T23:00:00.000Z",
        "source": "manual",
        "note": "",
    }]
    state = make_state([
        task("other", YESTERDAY, title="Vorarbeit", done=True, spent=23 * 3600 + 30 * 60),
        task("a", YESTERDAY, title="Nachzügler", estimate=30),
    ], sessions=sessions)
    # Am Montag liegt die Aufgabe in der Vorwoche.
    open_app(page, state, query=f"?week={YESTERDAY}")
    show_view(page, "week")

    page.click("#board [data-task-id='a']")
    page.wait_for_selector("#taskDialog[open]")
    page.click("#completeTaskBtn")
    page.wait_for_selector("#completeTaskDialog[open]")

    # 1h am Vortag überschreitet das 24h-Tageslimit -> Fehlermeldung, Aufgabe bleibt offen
    page.fill("#completeDurationInput", "60")
    page.fill("#completeDateInput", YESTERDAY)
    page.click("#completeConfirmBtn")
    assert page.locator("#completeTaskDialog[open]").is_visible()
    assert not page.locator("#completeTimeError").is_hidden()
    assert not page.evaluate("taskById('a').done")

    # 20 Min passt -> Abschluss klappt
    page.fill("#completeDurationInput", "20")
    page.click("#completeConfirmBtn")
    page.wait_for_selector("#completeTaskDialog", state="hidden")
    assert page.evaluate("taskById('a').done") is True
