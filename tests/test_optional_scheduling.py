"""Tests für Fix 2: Optionale Aufgabenplanung innerhalb von Zielen und Ideen."""
from __future__ import annotations

from datetime import date

from conftest import confirm_completion, make_state, open_app, show_view, stored, task


TODAY = date.today().isoformat()


def _base_state() -> dict:
    return make_state(
        [task("t-planned", TODAY, title="Bestehende Aufgabe")],
        ideas=[
            {
                "id": "g1",
                "title": "Wohnung renovieren",
                "notes": "Schritt für Schritt",
                "category": "haushalt",
                "kind": "goal",
                "goalStatus": "active",
                "createdAt": 1_700_000_000_000,
                "updatedAt": 1_700_000_000_000,
            },
            {
                "id": "i1",
                "title": "Gartenprojekt",
                "notes": "Hochbeet und Kräuter",
                "category": "haushalt",
                "createdAt": 1_700_000_100_000,
                "updatedAt": 1_700_000_100_000,
            },
        ],
    )


def test_unscheduled_goal_task_lifecycle_and_isolation(page):
    open_app(page, _base_state(), query=f"?week={TODAY}")
    forecast_before = page.evaluate("JSON.stringify(currentForecast())")
    focus_before = page.evaluate("focusCandidates(state.tasks, isoDate(new Date())).map(t => t.id)")

    show_view(page, "goals")
    card = page.locator("[data-goal-card='g1']")
    card.locator("[data-goal-action='add-task']").click()
    page.wait_for_selector("#taskDialog[open]")

    assert page.is_visible("#taskScheduleWrap")
    page.fill("#taskTitle", "Farbmuster besorgen")
    page.locator("#taskScheduleMode label", has_text="Ungeplant lassen").click()
    assert page.is_hidden("#taskDayDetails")
    page.click("#saveTaskBtn")
    page.wait_for_selector("#taskDialog", state="hidden")

    # Persists across reload with day=null and goalId='g1'
    page.reload()
    show_view(page, "goals")
    saved_task = page.evaluate("state.tasks.find(t => t.title === 'Farbmuster besorgen')")
    assert saved_task is not None
    assert saved_task["day"] is None
    assert saved_task["goalId"] == "g1"
    assert saved_task["time"] is None
    assert saved_task["repeat"] is None

    # Does not pollute forecast, focus candidates, or leftover triage
    assert page.evaluate("JSON.stringify(currentForecast())") == forecast_before
    assert page.evaluate("focusCandidates(state.tasks, isoDate(new Date())).map(t => t.id)") == focus_before
    assert page.evaluate("collectLeftovers(state.tasks, '2099-01-01').every(t => t.day !== null)")

    # Visible & editable in Goal card
    card = page.locator("[data-goal-card='g1']")
    assert "Farbmuster besorgen" in card.inner_text()
    assert "Ungeplant" in card.inner_text()

    card.locator("[data-goal-open-task]", has_text="Farbmuster besorgen").click()
    page.wait_for_selector("#taskDialog[open]")
    page.fill("#taskTitle", "Farbmuster & Pinsel besorgen")
    page.click("#saveTaskBtn")
    page.wait_for_selector("#taskDialog", state="hidden")
    assert "Farbmuster & Pinsel besorgen" in card.inner_text()

    # Completable directly from Goal card (with Fix 1 time capture)
    tid = saved_task["id"]
    card.locator(f"[data-goal-complete-task='{tid}']").click()
    confirm_completion(page, duration="20")
    assert "1 von 1 Aufgabe erledigt" in card.inner_text()
    assert "100 %" in card.inner_text()
    done_state = page.evaluate("(id) => ({ done: taskById(id).done, day: taskById(id).day, spent: taskById(id).spent })", tid)
    assert done_state == {"done": True, "day": None, "spent": 1200}
    assert page.errors == []


def test_unscheduled_idea_task_create_schedule_later_and_convert_to_goal(page):
    open_app(page, _base_state(), query=f"?week={TODAY}")
    show_view(page, "ideas")

    page.click("[data-idea-select='i1']")
    row = page.locator("[data-idea-detail='i1']")
    row.locator("[data-idea-action='add-task']").click()
    page.wait_for_selector("#taskDialog[open]")
    page.fill("#taskTitle", "Erde und Samen kaufen")
    page.locator("#taskScheduleMode label", has_text="Ungeplant lassen").click()
    page.click("#saveTaskBtn")
    page.wait_for_selector("#taskDialog", state="hidden")

    # Idea stays open in inbox and shows linked unscheduled task
    assert row.is_visible()
    assert "Erde und Samen kaufen" in row.inner_text()
    assert "Ungeplant" in row.inner_text()

    # Schedule later via "Einplanen" button (opens smart #moveDialog)
    tid = page.evaluate("state.tasks.find(t => t.title === 'Erde und Samen kaufen').id")
    row.locator(f"[data-idea-schedule-task='{tid}']").click()
    page.wait_for_selector("#moveDialog[open]")
    page.fill("#moveCustomDate", TODAY)
    page.click("#moveCustomApply")
    page.wait_for_selector("#moveDialog", state="hidden")

    scheduled = page.evaluate("(id) => ({ day: taskById(id).day, ideaId: taskById(id).ideaId })", tid)
    assert scheduled == {"day": TODAY, "ideaId": "i1"}

    # Unschedule again from task dialog
    row.locator(f"[data-idea-open-task='{tid}']").click()
    page.wait_for_selector("#taskDialog[open]")
    page.locator("#taskScheduleMode label", has_text="Ungeplant lassen").click()
    page.click("#saveTaskBtn")
    page.wait_for_selector("#taskDialog", state="hidden")
    assert page.evaluate("(id) => taskById(id).day", tid) is None

    # Convert idea to goal -> linked task migrates cleanly from ideaId to goalId
    row.locator("[data-idea-action='to-goal']").click()
    page.wait_for_selector("[data-goal-card='i1']")
    migrated = page.evaluate("(id) => ({ goalId: taskById(id).goalId, ideaId: taskById(id).ideaId, day: taskById(id).day })", tid)
    assert migrated == {"goalId": "i1", "ideaId": None, "day": None}
    assert "Erde und Samen kaufen" in page.locator("[data-goal-card='i1']").inner_text()

    # Delete goal -> unscheduled task receives fallback day so it survives normalizeState; Undo restores null day & goalId
    page.locator("[data-goal-card='i1'] [data-goal-action='edit']").click()
    page.wait_for_selector("#goalDialog[open]")
    page.click("#deleteGoalBtn")
    page.wait_for_selector("#goalDialog", state="hidden")

    after_delete = page.evaluate("(id) => ({ goalId: taskById(id).goalId, day: taskById(id).day })", tid)
    assert after_delete == {"goalId": None, "day": TODAY}
    roundtrip = page.evaluate("(id) => normalizeState(JSON.parse(JSON.stringify(state))).tasks.some(t => t.id === id)", tid)
    assert roundtrip is True

    page.click("#toast .toast-action")
    restored = page.evaluate("(id) => ({ goalId: taskById(id).goalId, day: taskById(id).day })", tid)
    assert restored == {"goalId": "i1", "day": None}
    assert page.errors == []


def test_normalize_rejects_unscheduled_task_without_goal_or_idea(page):
    open_app(page, _base_state(), query=f"?week={TODAY}")
    result = page.evaluate("""() => {
      const s = {
        version: 1,
        ideas: state.ideas,
        tasks: [
          { id: 'orphan', title: 'Ohne Link und Tag', day: null },
          { id: 'goal-linked', title: 'Mit Ziel ohne Tag', day: null, goalId: 'g1' },
          { id: 'idea-linked', title: 'Mit Idee ohne Tag', day: null, ideaId: 'i1' },
        ],
        sessions: [],
      };
      return normalizeState(s).tasks.map(t => ({ id: t.id, day: t.day, goalId: t.goalId, ideaId: t.ideaId }));
    }""")
    assert result == [
        {"id": "goal-linked", "day": None, "goalId": "g1", "ideaId": None},
        {"id": "idea-linked", "day": None, "goalId": None, "ideaId": "i1"},
    ]
    assert page.errors == []
