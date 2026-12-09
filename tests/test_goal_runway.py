"""Tests für Feature-Discovery-Gewinner Runde 5: Ziel-Flugbahn & Sehendes Vorrats-Einplanen."""
from __future__ import annotations

from datetime import date, timedelta

from conftest import make_state, open_app, show_view, task


TODAY = date.today().isoformat()


def _day_plus(days: int) -> str:
    return (date.today() + timedelta(days=days)).isoformat()


def test_goal_runway_pure_metrics_and_edf_competition(page):
    target_near = _day_plus(5)
    target_far = _day_plus(40)
    target_past = _day_plus(-2)

    state = make_state(
        [
            task("t-g1", None, goalId="g1", title="Steuern vorbereiten", estimate=120, spent=3600),
            task("t-g2", None, goalId="g2", title="Keller ausmisten", estimate=450),
            task("t-g3", None, goalId="g3", title="Langfristiges Buchprojekt", estimate=180),
            task("t-g4", None, goalId="g4", title="Abgelaufenes Ziel", estimate=60),
            task("t-g5", TODAY, goalId="g5", title="Bereits fertig", done=True, estimate=30, spent=1800),
        ],
        ideas=[
            {"id": "g1", "title": "Frühes Ziel", "kind": "goal", "goalStatus": "active", "targetDate": target_near, "createdAt": 1_700_000_000_000, "updatedAt": 1_700_000_000_000},
            {"id": "g2", "title": "Konkurrierendes Ziel", "kind": "goal", "goalStatus": "active", "targetDate": _day_plus(6), "createdAt": 1_700_000_100_000, "updatedAt": 1_700_000_100_000},
            {"id": "g3", "title": "Weites Ziel", "kind": "goal", "goalStatus": "active", "targetDate": target_far, "createdAt": 1_700_000_200_000, "updatedAt": 1_700_000_200_000},
            {"id": "g4", "title": "Überfälliges Ziel", "kind": "goal", "goalStatus": "active", "targetDate": target_past, "createdAt": 1_700_000_300_000, "updatedAt": 1_700_000_300_000},
            {"id": "g5", "title": "Erledigtes Ziel", "kind": "goal", "goalStatus": "active", "targetDate": target_near, "createdAt": 1_700_000_400_000, "updatedAt": 1_700_000_400_000},
        ],
        settings={"dayCapacityMinutes": 60},
    )
    open_app(page, state, query=f"?week={TODAY}")

    report = page.evaluate("""async () => {
      const mod = await import('./js/goal-runway.js');
      const ctx = buildPlanningContext({
        tasks: state.tasks,
        sessions: state.sessions,
        todayKey: isoDate(new Date()),
        nowMinutes: 9 * 60,
        frame: { start: 9 * 60, end: 10 * 60 },
        capacity: { seconds: 3600 },
        spentOf: (t) => Number(t.spent) || 0,
      });
      const { byGoalId, competingOverrunCount } = mod.evaluateAllGoalsRunway(state.ideas, state.tasks, ctx);
      return {
        competingOverrunCount,
        g1: byGoalId.get('g1'),
        g2: byGoalId.get('g2'),
        g3: byGoalId.get('g3'),
        g4: byGoalId.get('g4'),
        g5: byGoalId.get('g5'),
      };
    }""")

    # 60 min spent of (60 spent + 120 remaining) -> remaining calibrated, spentMinutes=60
    assert report["g1"]["spentMinutes"] == 60
    assert 0 < report["g1"]["timePercent"] < 100
    assert report["competingOverrunCount"] >= 1
    assert report["g2"]["status"] == "overrun"
    assert report["g3"]["extrapolated"] is True
    assert report["g4"]["status"] == "past"
    assert report["g5"]["status"] == "achieved"


def test_goal_runway_ui_quick_schedule_undo_and_dialog_preview(page):
    target_near = _day_plus(10)
    state = make_state(
        [
            task("t-u1", None, goalId="g1", title="Fundament gießen", estimate=45, priority="high"),
            task("t-i1", None, ideaId="i1", title="Skizze anfertigen", estimate=30),
        ],
        ideas=[
            {"id": "g1", "title": "Terrasse bauen", "kind": "goal", "goalStatus": "active", "targetDate": target_near, "createdAt": 1_700_000_000_000, "updatedAt": 1_700_000_000_000},
            {"id": "i1", "title": "Leseecke", "createdAt": 1_700_000_100_000, "updatedAt": 1_700_000_100_000},
        ],
        settings={"dayCapacityMinutes": 180},
    )
    open_app(page, state, query=f"?week={TODAY}")

    # Keyboard shortcut "6" switches directly to Ziele view
    page.keyboard.press("6")
    page.wait_for_selector("#goalsView:not([hidden])")

    card = page.locator("[data-goal-card='g1']")
    assert card.locator(".goal-runway").is_visible()
    assert card.locator(".goal-time-pct").is_visible()

    # 1-click "Nächster Schritt → ..." schedules the highest-priority unscheduled task
    quick_btn = card.locator("[data-goal-quick-schedule='t-u1']")
    assert quick_btn.is_visible()
    target_day = quick_btn.get_attribute("data-target-day")
    quick_btn.click()

    assert page.evaluate("taskById('t-u1').day") == target_day

    # Undo puts task back into unscheduled backlog (day: null)
    page.click("#toast .toast-action")
    assert page.evaluate("taskById('t-u1').day") is None

    # Returning a scheduled task via #moveDialog "Zurück in Vorrat (ungeplant)" works
    card.locator("[data-goal-schedule-task='t-u1']").click()
    page.wait_for_selector("#moveDialog[open]")
    page.fill("#moveCustomDate", TODAY)
    page.click("#moveCustomApply")
    page.wait_for_selector("#moveDialog", state="hidden")
    assert page.evaluate("taskById('t-u1').day") == TODAY

    page.evaluate("openMoveDialog('t-u1')")
    page.wait_for_selector("#moveDialog[open]")
    assert page.is_visible("#moveUnscheduleBtn")
    page.click("#moveUnscheduleBtn")
    page.wait_for_selector("#moveDialog", state="hidden")
    assert page.evaluate("taskById('t-u1').day") is None

    # Goal dialog live preview updates immediately on targetDate change
    card.locator("[data-goal-action='edit']").click()
    page.wait_for_selector("#goalDialog[open]")
    page.fill("#goalTargetDate", _day_plus(-1))
    page.dispatch_event("#goalTargetDate", "input")
    assert page.is_visible("#goalRunwayHint")
    assert "vergangen" in page.inner_text("#goalRunwayHintText").lower()
    page.click("[data-close-goal]")
    page.wait_for_selector("#goalDialog", state="hidden")
    assert page.errors == []


def test_week_pool_dialog_and_import_preserves_unscheduled_tasks(page):
    state = make_state(
        [
            task("t-u1", None, goalId="g1", title="Entwurf prüfen", estimate=30, priority="high"),
            task("t-u2", None, ideaId="i1", title="Farben testen", estimate=25),
        ],
        ideas=[
            {"id": "g1", "title": "Portfolio aktualisieren", "kind": "goal", "goalStatus": "active", "targetDate": _day_plus(12), "createdAt": 1_700_000_000_000, "updatedAt": 1_700_000_000_000},
            {"id": "i1", "title": "Wohnzimmer", "createdAt": 1_700_000_100_000, "updatedAt": 1_700_000_100_000},
        ],
        settings={"dayCapacityMinutes": 180},
    )
    open_app(page, state, query=f"?week={TODAY}")
    show_view(page, "week")

    assert page.is_visible("#weekPoolBtn")
    assert "2" in page.inner_text("#weekPoolBtn")

    # Shortcut U opens pool dialog
    page.keyboard.press("u")
    page.wait_for_selector("#poolDialog[open]")
    assert page.locator(".pool-item").count() == 2

    # Accept suggestion for first item
    page.locator("[data-pool-accept='t-u1']").click()
    assert page.evaluate("taskById('t-u1').day") is not None
    assert page.locator(".pool-item").count() == 1

    # Accept second item -> pool empties & closes/updates button
    page.locator("[data-pool-accept='t-u2']").click()
    assert page.evaluate("taskById('t-u2').day") is not None
    page.click("#poolDialogClose")
    page.wait_for_selector("#poolDialog", state="hidden")
    assert page.is_hidden("#weekPoolBtn")

    # Export/import prepareImport accepts unscheduled goal/idea tasks without dropping them
    imp = page.evaluate("""() => {
      const payload = {
        version: 1,
        tasks: [
          { id: 'imp-u', title: 'Ungeplante Import-Aufgabe', day: null, goalId: 'g1', estimate: 30, category: 'arbeit' },
        ],
        ideas: [
          { id: 'g1', title: 'Portfolio aktualisieren', kind: 'goal', goalStatus: 'active' },
        ],
      };
      return prepareImport(payload);
    }""")
    assert imp["tasks"][0]["day"] is None
    assert imp["tasks"][0]["goalId"] == "g1"
    assert page.errors == []
