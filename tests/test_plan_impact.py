"""Sehendes Umplanen & Echtzeit-Auswirkungs-Kompass (js/plan-impact.js).

Prüft Rechenkern (Kollisionen, Lücken-Passung, Kapazität, Frist-Dominoeffekt,
Alternativtag), Bedienung (Taste M, Verschieben-Dialog, Aufgabendialog-Vorschau,
klickbares Wochen-Wetter, Weichenstellung-Konflikte, Tagesrahmen-Refresh),
Mehr-Tab-Synchronisierung, Mitternachtswechsel und Performance.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).
"""
from __future__ import annotations

from datetime import datetime

from conftest import BASE, STORAGE_KEY, make_state, open_app, stored, task
from test_triage import BERLIN, TODAY, boot

MON, TUE, WED, THU, FRI, SAT, SUN = (
    "2026-11-16",
    "2026-11-17",
    "2026-11-18",
    "2026-11-19",
    "2026-11-20",
    "2026-11-21",
    "2026-11-22",
)


def work_series() -> dict:
    """Fester Block 08:00–18:00 jeden Tag: 300 freie Minuten (07–08, 18–22) pro Tag."""
    return {
        **task("work", "2026-11-01", title="Arbeit", category="arbeit", time="08:00", estimate=600),
        "repeat": {"frequency": "daily", "interval": 1, "occurrences": {}},
    }


# --- Rechenkern (js/plan-impact.js) -------------------------------------------


def test_detects_fixed_time_conflict_against_single_and_series(page):
    boot(page, make_state([
        {**task("karate", "2026-11-01", title="Karate", time="16:30", estimate=60),
         "repeat": {"frequency": "daily", "interval": 1, "occurrences": {}}},
        task("dentist", THU, title="Zahnarzt", time="14:00", estimate=60),
        task("call", WED, title="Telefonat", time="14:30", estimate=30),
    ]))
    ev_thu = page.evaluate("""() => {
        const ctx = buildPlanningContext({ tasks: state.tasks, sessions: state.sessions, todayKey: '2026-11-18' });
        return evaluateTaskPlacement(ctx, taskById('call'), { targetDay: '2026-11-19' });
    }""")
    assert ev_thu["severity"] == "conflict"
    assert len(ev_thu["timeConflicts"]) == 1
    assert ev_thu["timeConflicts"][0]["title"] == "Zahnarzt"
    assert ev_thu["bestAlternative"] is not None
    assert ev_thu["bestAlternative"]["day"] == FRI

    ev_series = page.evaluate("""() => {
        const ctx = buildPlanningContext({ tasks: state.tasks, sessions: state.sessions, todayKey: '2026-11-18' });
        return evaluateTaskPlacement(ctx, { title: 'Test', day: '2026-11-19', time: '17:00', estimate: 30, category: 'arbeit' }, { targetDay: '2026-11-19' });
    }""")
    assert ev_series["severity"] == "conflict"
    assert ev_series["timeConflicts"][0]["title"] == "Karate"


def test_detects_deadline_domino_ripple_and_suggests_safe_alternative(page):
    # Work 08–18 leaves 300 free min/day (on Wed from 09:30 -> 240 min free).
    # Tax (deadline Fri, 540 min) uses Fri 300 + Thu 240 -> baseline kipp is Thu ("knapp").
    # Adding 120 min flexible work on Thu leaves only 180 min on Thu, pushing Tax to Wed ("heute")!
    # Wed already has 200 min planned so Wed is also tight/busy; clean itself is on next Mon.
    boot(page, make_state([
        work_series(),
        task("wed_busy", WED, title="Mittwoch voll", estimate=160),
        task("tax", FRI, title="Steuererklärung", estimate=540, deadline=FRI),
        task("clean", "2026-11-23", title="Keller aufräumen", estimate=120),
    ]))
    ev = page.evaluate("""() => {
        const ctx = buildPlanningContext({ tasks: state.tasks, sessions: state.sessions, todayKey: '2026-11-18', nowMinutes: 570 });
        return evaluateTaskPlacement(ctx, taskById('clean'), { targetDay: '2026-11-19' });
    }""")
    assert ev["severity"] == "over"
    assert len(ev["deadlineRipples"]) == 1
    ripple = ev["deadlineRipples"][0]
    assert ripple["id"] == "tax"
    assert ripple["nextStatus"] == "heute"
    assert ev["bestAlternative"] is not None
    assert ev["bestAlternative"]["day"] > FRI
    assert ev["bestAlternative"]["severity"] == "ok"


def test_detects_past_deadline_and_split_only_gap_fit(page):
    boot(page, make_state([
        task("m1", THU, title="Termin 1", time="07:00", estimate=360),   # 07:00-13:00
        task("m2", THU, title="Termin 2", time="14:00", estimate=420),   # 14:00-21:00 -> gaps 60m + 60m = 120m
        task("big", WED, title="Großes Konzept", estimate=90, deadline=THU),
    ]))
    ev_split = page.evaluate("""() => {
        const ctx = buildPlanningContext({ tasks: state.tasks, sessions: state.sessions, todayKey: '2026-11-18' });
        return evaluateTaskPlacement(ctx, taskById('big'), { targetDay: '2026-11-19' });
    }""")
    assert ev_split["gapFit"] == "split-only"
    assert ev_split["severity"] == "tight"

    ev_late = page.evaluate("""() => {
        const ctx = buildPlanningContext({ tasks: state.tasks, sessions: state.sessions, todayKey: '2026-11-18' });
        return evaluateTaskPlacement(ctx, taskById('big'), { targetDay: '2026-11-20' });
    }""")
    assert ev_late["pastDeadline"] is True
    assert ev_late["severity"] == "past-deadline"


def test_zero_schema_change_on_state_and_export(page):
    boot(page, make_state([task("a", WED, title="Bericht", estimate=45)]))
    result = page.evaluate("""() => {
        const s = normalizeState(state);
        return { version: s.version, keys: Object.keys(s.tasks[0]).sort() };
    }""")
    assert result["version"] == 1
    assert "impact" not in result["keys"]
    assert not page.errors


# --- Bedienung: Verschieben-Dialog (Taste M, Klick, Pfeiltasten, Undo) --------


def test_keyboard_m_opens_move_dialog_moves_and_undoes(page):
    boot(page, make_state([
        task("a", WED, title="Angebot prüfen", estimate=45),
        task("b", THU, title="Termin", time="10:00", estimate=60),
    ]))
    # Focus the open task row in Day view and press M
    row = page.locator("[data-day-task-id='a']")
    row.focus()
    page.keyboard.press("m")
    assert page.evaluate("document.getElementById('moveDialog').open")
    assert "Angebot prüfen" in page.text_content("#moveTaskTitle")

    # ArrowRight previews Thursday and updates live detail text
    page.keyboard.press("ArrowRight")
    detail = page.text_content("#moveImpactText")
    assert "Do" in detail

    # Clicking Friday moves the task and closes the dialog
    page.click(f"#moveWeekGrid [data-move-day='{FRI}']")
    assert not page.evaluate("document.getElementById('moveDialog').open")
    assert next(t for t in stored(page)["tasks"] if t["id"] == "a")["day"] == FRI

    # Undo restores Wednesday cleanly
    page.click("#toast button")
    assert next(t for t in stored(page)["tasks"] if t["id"] == "a")["day"] == WED
    assert not page.errors


def test_move_dialog_conflict_and_best_alternative_button(page):
    boot(page, make_state([
        task("fixed1", THU, title="Arzttermin", time="14:00", estimate=60),
        task("fixed2", WED, title="Kundengespräch", time="14:15", estimate=45),
    ]))
    page.click("[data-move-id='fixed2']")
    assert page.evaluate("document.getElementById('moveDialog').open")

    thu_btn = page.locator(f"#moveWeekGrid [data-move-day='{THU}']")
    assert thu_btn.get_attribute("data-impact") == "conflict"
    thu_btn.focus()
    assert "Arzttermin" in page.text_content("#moveImpactText")

    # Best alternative button should appear and move the task to a conflict-free day
    alt_btn = page.locator("#moveBestAltBtn")
    assert alt_btn.is_visible()
    alt_day = alt_btn.get_attribute("data-alt-day")
    assert alt_day and alt_day != THU
    alt_btn.click()
    assert not page.evaluate("document.getElementById('moveDialog').open")
    assert next(t for t in stored(page)["tasks"] if t["id"] == "fixed2")["day"] == alt_day


def test_move_dialog_closes_with_alt_q_and_moves_single_occurrence(page):
    boot(page, make_state([
        # Weekly on Monday + Wednesday: moving Wednesday to Thursday succeeds; Monday shows series clash!
        {**task("s1", MON, title="Laufen", estimate=30),
         "repeat": {"frequency": "weekly", "interval": 1, "weekdays": [1, 3], "occurrences": {}}},
    ]))
    occ_id = f"s1~{WED}"
    page.click(f"[data-move-id='{occ_id}']")
    assert page.evaluate("document.getElementById('moveDialog').open")
    assert "einzelner Termin" in page.text_content("#moveDialogKicker")
    assert page.locator(f"#moveWeekGrid [data-move-day='{MON}']").get_attribute("data-impact") == "conflict"

    # Alt+Q closes without changing anything
    page.keyboard.press("Alt+q")
    assert not page.evaluate("document.getElementById('moveDialog').open")

    # Reopen and move occurrence to Thursday
    page.click(f"[data-move-id='{occ_id}']")
    page.click(f"#moveWeekGrid [data-move-day='{THU}']")
    series = next(t for t in stored(page)["tasks"] if t["id"] == "s1")
    assert series["repeat"]["occurrences"][WED]["day"] == THU
    # Undo restores original occurrence day
    page.click("#toast button")
    series_after = next(t for t in stored(page)["tasks"] if t["id"] == "s1")
    assert WED not in series_after["repeat"]["occurrences"]


# --- Aufgabendialog: Live-Auswirkung & 1-Klick-Alternativtag ------------------


def test_task_dialog_shows_live_conflict_and_switches_to_alternative(page):
    boot(page, make_state([
        task("existing", THU, title="Konzept-Review", time="10:00", estimate=60),
    ]))
    page.evaluate(f"openTaskDialog(null, '{THU}')")
    page.fill("#taskTitle", "Abstimmung")
    page.click("#taskTiming input[value='fixed'] + span")
    page.fill("#taskTime", "10:15")
    hint = page.locator("#taskImpactHint")
    assert hint.is_visible()
    assert hint.get_attribute("data-severity") == "conflict"
    assert "Konzept-Review" in page.text_content("#taskImpactText")

    alt_btn = page.locator("#taskImpactAltBtn")
    assert alt_btn.is_visible()
    alt_day = alt_btn.get_attribute("data-alt-day")
    alt_btn.click()
    assert page.input_value("#taskDayInput") == alt_day
    assert hint.get_attribute("data-severity") == "ok"


# --- Wochenboard, klickbares Wochen-Wetter, Weichenstellung & Tagesrahmen -----


def test_week_board_gauges_and_clickable_forecast_days(page):
    boot(page, make_state([
        task("a", WED, title="Aufgabe Mi", estimate=60),
        task("b", THU, title="Aufgabe Do", estimate=60),
    ]))
    page.click(".view-tab[data-view='week']")
    assert page.locator(".day-col .day-load-gauge").count() == 7
    assert page.locator("#forecastDays .forecast-day-btn").count() == 7

    page.click(f"#forecastDays [data-forecast-jump='{THU}']")
    assert "is-jump-highlight" in page.locator(f".day-col[data-day='{THU}']").get_attribute("class")


def test_triage_warns_about_fixed_conflict_on_suggested_day(page):
    boot(page, make_state([
        task("leftover", TUE, title="Arzt anrufen", time="10:00", estimate=60),
        task("busy_thu", THU, title="Team-Sync", time="10:00", estimate=60),
        task("busy_fri", FRI, title="Wochenreview", time="14:00", estimate=60),
    ]))
    # Thu and Fri have equal load (60m), so earliest day Thu is suggested -> collides with Team-Sync at 10:00
    triage_text = page.text_content("#dayTriageList")
    assert "Konflikt" in triage_text and "Team-Sync" in triage_text


def test_changing_day_frame_refreshes_deadlines(page):
    # With default 07:00-22:00 (900 min) a 400 min deadline on Fri fits easily on Fri (status ok).
    # Narrowing the frame to 17:00-20:00 (180 min/day) makes 400 min require Thu + Wed (status heute!).
    boot(page, make_state([
        task("tax", FRI, title="Steuer", estimate=400, deadline=FRI),
    ]))
    assert page.is_hidden("#dayDeadlines")
    page.locator("#gapPilotFrame summary").click()
    page.fill("#dayFrameStart", "17:00")
    page.fill("#dayFrameEnd", "20:00")
    page.locator("#dayFrameEnd").dispatch_event("change")
    assert page.is_visible("#dayDeadlines")
    assert "Steuer" in page.text_content("#dayDeadlinesList")


# --- Mehr-Tab-Sync, Mitternachtswechsel & Performance -------------------------


def test_two_tabs_refresh_open_move_dialog_on_remote_conflict(context, server):
    tab_a = context.new_page()
    tab_b = context.new_page()
    boot(tab_a, make_state([
        task("call", WED, title="Beratung", time="14:00", estimate=60),
    ]))
    tab_b.clock.install(time=datetime(2026, 11, 18, 9, 30, tzinfo=BERLIN))
    tab_b.goto(f"{BASE}/")
    assert tab_b.evaluate("typeof window.renderAll === 'function'")

    # Tab A opens move dialog: Thursday is currently ok
    tab_a.click("[data-move-id='call']")
    assert tab_a.locator(f"#moveWeekGrid [data-move-day='{THU}']").get_attribute("data-impact") == "ok"

    # Tab B adds a conflicting 14:00 fixed task on Thursday
    tab_b.evaluate("""() => {
        state.tasks.push({
            id: 'remote-fixed', title: 'Notartermin', notes: '', day: '2026-11-19',
            category: 'verwaltung', priority: 'high', estimate: 60, spent: 0,
            done: false, completedAt: null, createdAt: Date.now(), deferrals: 0,
            time: '14:00', repeat: null, deadline: null
        });
        saveState();
        renderAll();
    }""")

    # Tab A's open move dialog updates automatically via storage sync
    tab_a.wait_for_function(
        "() => document.querySelector('#moveWeekGrid [data-move-day=\"2026-11-19\"]')?.dataset.impact === 'conflict'",
        timeout=5000,
    )
    tab_a.locator(f"#moveWeekGrid [data-move-day='{THU}']").focus()
    assert "Notartermin" in tab_a.text_content("#moveImpactText")


def test_midnight_transition_refreshes_open_move_dialog(page):
    page.clock.install(time=datetime(2026, 11, 18, 23, 59, 50, tzinfo=BERLIN))
    open_app(page, make_state([
        task("a", WED, title="Spätabend-Plan", estimate=30),
    ]), query="?view=day")
    page.click("[data-move-id='a']")
    assert page.locator(f"#moveWeekGrid [data-move-day='{WED}']").evaluate("el => el.classList.contains('is-today')")

    # Cross midnight to Thursday 00:00:10
    page.clock.fast_forward(20_000)
    assert page.locator(f"#moveWeekGrid [data-move-day='{THU}']").evaluate("el => el.classList.contains('is-today')")
    assert not page.errors


def test_plan_impact_performance_large_dataset(page):
    tasks = [
        task(f"t-{i}", f"2026-11-{16 + (i % 7):02d}", title=f"Aufgabe {i}",
             estimate=30, time=f"{9 + (i % 8):02d}:00" if i % 5 == 0 else None,
             deadline=FRI if i in (1, 2, 3) else None)
        for i in range(180)
    ]
    boot(page, make_state(tasks))
    elapsed_ms = page.evaluate("""() => {
        const t0 = performance.now();
        const ctx = buildPlanningContext({ tasks: state.tasks, sessions: state.sessions, todayKey: '2026-11-18' });
        evaluateWeekTargets(ctx, state.tasks[0], ['2026-11-16','2026-11-17','2026-11-18','2026-11-19','2026-11-20','2026-11-21','2026-11-22']);
        return performance.now() - t0;
    }""")
    assert elapsed_ms < 50, f"plan-impact too slow: {elapsed_ms:.1f} ms"
    assert not page.errors
