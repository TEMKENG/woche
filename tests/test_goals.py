"""Tests for the Goals system (`Idee -> Ziel -> Aufgaben`).

Covers data normalization, idempotent conversion, progress calculation,
task linking, status filtering, safe goal deletion, export/import,
multi-tab sync merge, and UI flows across desktop and mobile.
"""
from __future__ import annotations

import json
import pytest
from conftest import confirm_completion


def test_goals_domain_and_normalization(page, server):
    """Verify pure goals logic, idempotency, lifecycle rules, and state normalization."""
    page.goto(server)
    page.wait_for_function("() => typeof window.convertIdeaToGoal === 'function'")

    result = page.evaluate("""() => {
      const w = window;
      // 1. Legacy state without goal fields normalizes cleanly
      const legacy = w.normalizeState({
        version: 1,
        tasks: [{ id: "t1", title: "Alt", day: "2026-11-28", category: "arbeit", estimate: 30 }],
        sessions: [],
        ideas: [{ id: "i1", title: "Eigene App entwickeln", notes: "Konzept & Tests", category: "arbeit", createdAt: 1000 }],
      });
      const legacyTaskGoalId = legacy.tasks[0].goalId;

      // 2. Convert idea -> goal (preserves id, title, notes, category)
      const conv1 = w.convertIdeaToGoal(legacy.ideas[0], 2000);
      // 3. Idempotency: converting again returns alreadyGoal=true without duplication
      const conv2 = w.convertIdeaToGoal(conv1.goal, 3000);

      // 4. Archived and task-converted ideas respect lifecycle
      const archivedRefusal = w.convertIdeaToGoal({ ...legacy.ideas[0], archived: true }, 4000);
      const taskConvRefusal = w.convertIdeaToGoal({ ...legacy.ideas[0], convertedTo: { taskId: "t1", day: "2026-11-28" } }, 4000);

      // 5. Progress calculation is deterministic and empty goal yields 0%
      const emptyProg = w.computeGoalProgress(conv1.goal.id, []);
      const tasks = [
        { id: "a", title: "1", day: "2026-11-28", done: true, goalId: conv1.goal.id },
        { id: "b", title: "2", day: "2026-11-28", done: true, goalId: conv1.goal.id },
        { id: "c", title: "3", day: "2026-11-28", done: true, goalId: conv1.goal.id },
        { id: "d", title: "4", day: "2026-11-29", done: false, goalId: conv1.goal.id },
        { id: "e", title: "5", day: "2026-11-30", done: false, goalId: conv1.goal.id },
        { id: "f", title: "Unrelated", day: "2026-11-30", done: true, goalId: null },
      ];
      const prog = w.computeGoalProgress(conv1.goal.id, tasks);

      // 6. Orphaned goalId is cleaned during normalizeState
      const normalized = w.normalizeState({
        version: 1,
        tasks: [
          { id: "t-ok", title: "Linked", day: "2026-11-28", goalId: conv1.goal.id },
          { id: "t-orphan", title: "Orphan", day: "2026-11-28", goalId: "does-not-exist" },
        ],
        sessions: [],
        ideas: [conv1.goal],
      });

      return {
        legacyTaskGoalId,
        conv1Ok: conv1.ok,
        conv1Id: conv1.goal.id,
        conv1Kind: conv1.goal.kind,
        conv1Status: conv1.goal.goalStatus,
        conv1Notes: conv1.goal.notes,
        conv1Cat: conv1.goal.category,
        conv2Already: conv2.alreadyGoal,
        archivedReason: archivedRefusal.reason,
        taskConvReason: taskConvRefusal.reason,
        emptyProg,
        prog,
        linkedKept: normalized.tasks.find((t) => t.id === "t-ok").goalId,
        orphanCleared: normalized.tasks.find((t) => t.id === "t-orphan").goalId,
      };
    }""")

    assert result["legacyTaskGoalId"] is None
    assert result["conv1Ok"] is True
    assert result["conv1Id"] == "i1"
    assert result["conv1Kind"] == "goal"
    assert result["conv1Status"] == "active"
    assert result["conv1Notes"] == "Konzept & Tests"
    assert result["conv1Cat"] == "arbeit"
    assert result["conv2Already"] is True
    assert result["archivedReason"] == "archived"
    assert result["taskConvReason"] == "converted_to_task"
    assert result["emptyProg"] == {"total": 0, "done": 0, "open": 0, "percent": 0}
    assert result["prog"] == {"total": 5, "done": 3, "open": 2, "percent": 60}
    assert result["linkedKept"] == "i1"
    assert result["orphanCleared"] is None


def test_goals_sync_merge_and_deletion_preserves_tasks(page, server):
    """Verify mergeStates keeps goalId across tabs and deleting a goal never deletes tasks."""
    page.goto(server)
    page.wait_for_function("() => typeof window.convertIdeaToGoal === 'function'")

    result = page.evaluate("""() => {
      const w = window;
      const goal = w.createGoal({ id: "g1", title: "Marathon laufen", category: "gesundheit", now: 1000 });
      const base = w.normalizeState({
        version: 1,
        tasks: [{ id: "t1", title: "10km Lauf", day: "2026-11-28", category: "gesundheit", estimate: 60, goalId: "g1" }],
        sessions: [],
        ideas: [goal],
      });
      // Tab A edits task title; Tab B edits goal status
      const tabA = JSON.parse(JSON.stringify(base));
      const tabB = JSON.parse(JSON.stringify(base));
      tabA.tasks[0].title = "12km Lauf";
      w.stampChanges(tabA, base, 2000);
      tabB.ideas[0].goalStatus = "paused";
      w.stampChanges(tabB, base, 2500);
      const merged1 = w.mergeStates(tabA, tabB, base, { now: 3000 }).state;

      // Tab B deletes goal g1; Tab A still has task t1 -> task survives with goalId=null
      const tabBDel = JSON.parse(JSON.stringify(merged1));
      tabBDel.ideas = [];
      w.stampChanges(tabBDel, merged1, 4000);
      const merged2 = w.mergeStates(merged1, tabBDel, merged1, { now: 5000 }).state;

      return {
        m1Title: merged1.tasks[0].title,
        m1GoalId: merged1.tasks[0].goalId,
        m1GoalStatus: merged1.ideas[0].goalStatus,
        m2TaskCount: merged2.tasks.length,
        m2TaskGoalId: merged2.tasks[0].goalId,
        m2GoalCount: merged2.ideas.length,
      };
    }""")

    assert result["m1Title"] == "12km Lauf"
    assert result["m1GoalId"] == "g1"
    assert result["m1GoalStatus"] == "paused"
    assert result["m2TaskCount"] == 1
    assert result["m2TaskGoalId"] is None
    assert result["m2GoalCount"] == 0


def test_goals_ui_flow_convert_link_progress_and_delete(page, server):
    """End-to-end UI flow: idea -> goal -> add task -> complete -> progress -> delete goal."""
    page.goto(server)
    page.wait_for_function("() => typeof window.convertIdeaToGoal === 'function'")

    # Switch to Ideas view and convert first seed idea into a goal
    page.click('.view-tab[data-view="ideas"]')
    page.wait_for_selector('[data-idea-action="to-goal"]')
    first_idea_title = page.locator("#ideasList .idea-open strong").first.inner_text()
    page.locator('[data-idea-action="to-goal"]').first.click()

    # Should switch to Goals view and display the new goal card with 0% progress
    page.wait_for_selector("#goalsView:not([hidden])")
    card = page.locator(".goal-card").first
    assert first_idea_title in card.inner_text()
    assert "0 %" in card.inner_text()

    # Add a task directly from the goal card
    card.locator('[data-goal-action="add-task"]').click()
    page.wait_for_selector("#taskDialog[open]")
    assert page.locator("#taskGoal").input_value() != ""
    page.fill("#taskTitle", "Erster Meilenstein")
    page.click("#saveTaskBtn")
    page.wait_for_selector("#taskDialog", state="hidden")

    # Goal card now shows 0 von 1 Aufgabe erledigt
    assert "0 von 1 Aufgabe erledigt" in card.inner_text()
    assert "Erster Meilenstein" in card.inner_text()

    # Mark task done via its dialog -> progress becomes 100%, status stays Aktiv (manual decision)
    card.locator('[data-goal-open-task]').first.click()
    page.wait_for_selector("#taskDialog[open]")
    page.click("#completeTaskBtn")
    confirm_completion(page)
    assert "1 von 1 Aufgabe erledigt" in card.inner_text()
    assert "100 %" in card.inner_text()
    assert "AKTIV" in card.inner_text().upper()

    # Edit goal and delete it -> linked task must survive in state.tasks
    card.locator('[data-goal-action="edit"]').click()
    page.wait_for_selector("#goalDialog[open]")
    page.click("#deleteGoalBtn")
    page.wait_for_selector("#goalDialog", state="hidden")

    surviving = page.evaluate("""() => {
      const t = window.state.tasks.find((item) => item.title === "Erster Meilenstein");
      return t ? { exists: true, goalId: t.goalId } : { exists: false };
    }""")
    assert surviving == {"exists": True, "goalId": None}

    # Check mobile viewport has no horizontal overflow on Goals view
    page.set_viewport_size({"width": 390, "height": 844})
    page.wait_for_timeout(100)
    layout = page.evaluate("""() => {
      const cw = document.documentElement.clientWidth;
      const ti = document.querySelector(".topbar-inner");
      const vs = document.querySelector(".view-switch");
      const br = document.querySelector(".brand");
      const ac = document.querySelector(".topbar-actions");
      return {
        overflow: document.documentElement.scrollWidth - cw,
        cw,
        sw: document.documentElement.scrollWidth,
        ti: ti ? [Math.round(ti.getBoundingClientRect().width), getComputedStyle(ti).gridTemplateColumns] : null,
        br: br ? Math.round(br.getBoundingClientRect().width) : null,
        vs: vs ? [Math.round(vs.getBoundingClientRect().width), vs.scrollWidth] : null,
        ac: ac ? Math.round(ac.getBoundingClientRect().right) : null,
      };
    }""")
    assert layout["overflow"] <= 1, layout


def test_goal_hierarchy_domain_migration_and_sync(page, server):
    """Verify nested goals migration, deep nesting, cycle prevention, rollup progress, and sync merge."""
    page.goto(server)
    page.wait_for_function("() => typeof window.canNestGoal === 'function'")

    result = page.evaluate("""() => {
      const w = window;
      // 1. Legacy goal without parentGoalId migrates to parentGoalId: null
      const legacy = w.normalizeState({
        version: 1,
        tasks: [],
        sessions: [],
        ideas: [{ id: "g-old", title: "Alt-Ziel", kind: "goal", goalStatus: "active", createdAt: 1000 }],
      });
      const legacyParent = legacy.ideas[0].parentGoalId;

      // 2. Orphan parentGoalId and cycles are sanitized by normalizeState
      const sanitized = w.normalizeState({
        version: 1,
        tasks: [],
        sessions: [],
        ideas: [
          { id: "g-orphan", title: "Waise", kind: "goal", parentGoalId: "missing" },
          { id: "g-self", title: "Selbst", kind: "goal", parentGoalId: "g-self" },
          { id: "g-c1", title: "C1", kind: "goal", parentGoalId: "g-c2" },
          { id: "g-c2", title: "C2", kind: "goal", parentGoalId: "g-c1" },
        ],
      });
      const byId = Object.fromEntries(sanitized.ideas.map((g) => [g.id, g.parentGoalId]));

      // 3. 3-level hierarchy: Lebensziel -> Etappe -> Schritt
      const root = w.createGoal({ id: "root", title: "Lebensziel", now: 1000 });
      const mid = w.createGoal({ id: "mid", title: "Etappe", parentGoalId: "root", now: 1001 });
      const leaf = w.createGoal({ id: "leaf", title: "Schritt", parentGoalId: "mid", now: 1002 });
      const goals = [root, mid, leaf];
      const depthLeaf = w.goalDepth("leaf", goals);
      const ancestorIds = w.goalAncestors("leaf", goals).map((g) => g.id);
      const descendantIds = w.goalDescendants("root", goals).map((g) => g.id).sort();
      const cycleSelf = w.wouldCreateGoalCycle("root", "root", goals);
      const cycleDesc = w.wouldCreateGoalCycle("root", "leaf", goals);
      const canMoveLeafToRoot = w.canNestGoal("leaf", null, goals);
      const treeIds = w.goalTreeOrder(goals).map((e) => [e.goal.id, e.depth]);

      // 4. Aggregated progress from nested tasks
      const tasks = [
        { id: "t1", title: "A", day: "2026-11-28", done: true, goalId: "leaf" },
        { id: "t2", title: "B", day: "2026-11-28", done: false, goalId: "mid" },
      ];
      const rootProg = w.computeGoalProgress("root", tasks, goals);
      const midProg = w.computeGoalProgress("mid", tasks, goals);
      const directOnlyProg = w.computeGoalProgress("root", tasks);

      // 5. Aggregated fallback when subtree has no tasks (uses achieved direct children)
      const gNoTasksRoot = w.createGoal({ id: "nr", title: "NR", now: 1000 });
      const gNoTasksC1 = w.createGoal({ id: "nc1", title: "NC1", parentGoalId: "nr", goalStatus: "achieved", now: 1001 });
      const gNoTasksC2 = w.createGoal({ id: "nc2", title: "NC2", parentGoalId: "nr", goalStatus: "active", now: 1002 });
      const achievedFallback = w.computeGoalProgress("nr", [], [gNoTasksRoot, gNoTasksC1, gNoTasksC2]);

      // 6. Sync merge: parentGoalId syncs, explicit null detaches, concurrent cycles break
      const base = w.normalizeState({ version: 1, tasks: [], sessions: [], ideas: [
        w.createGoal({ id: "a", title: "A", now: 1000 }),
        w.createGoal({ id: "b", title: "B", now: 1000 }),
      ] });
      const tabA = JSON.parse(JSON.stringify(base));
      const tabB = JSON.parse(JSON.stringify(base));
      tabA.ideas.find((g) => g.id === "a").parentGoalId = "b";
      w.stampChanges(tabA, base, 2000);
      tabB.ideas.find((g) => g.id === "b").parentGoalId = "a";
      w.stampChanges(tabB, base, 2500);
      const mergedCycle = w.mergeStates(tabA, tabB, base, { now: 3000 }).state;
      const mergedA = mergedCycle.ideas.find((g) => g.id === "a").parentGoalId;
      const mergedB = mergedCycle.ideas.find((g) => g.id === "b").parentGoalId;

      const detachedBase = JSON.parse(JSON.stringify(mergedCycle));
      const tabDetach = JSON.parse(JSON.stringify(mergedCycle));
      tabDetach.ideas.find((g) => g.id === "b").parentGoalId = null;
      w.stampChanges(tabDetach, detachedBase, 4000);
      const mergedDetach = w.mergeStates(tabDetach, detachedBase, detachedBase, { now: 4500 }).state;
      const afterDetachB = mergedDetach.ideas.find((g) => g.id === "b").parentGoalId;

      return {
        legacyParent,
        byId,
        depthLeaf,
        ancestorIds,
        descendantIds,
        cycleSelf,
        cycleDesc,
        canMoveLeafToRoot,
        treeIds,
        rootProg,
        midProg,
        directOnlyProg,
        achievedFallback,
        mergedA,
        mergedB,
        afterDetachB,
      };
    }""")

    assert result["legacyParent"] is None
    assert result["byId"]["g-orphan"] is None
    assert result["byId"]["g-self"] is None
    assert not (result["byId"]["g-c1"] == "g-c2" and result["byId"]["g-c2"] == "g-c1")
    assert result["depthLeaf"] == 2
    assert result["ancestorIds"] == ["mid", "root"]
    assert result["descendantIds"] == ["leaf", "mid"]
    assert result["cycleSelf"] is True
    assert result["cycleDesc"] is True
    assert result["canMoveLeafToRoot"] is True
    assert result["treeIds"] == [["root", 0], ["mid", 1], ["leaf", 2]]
    assert result["rootProg"] == {"total": 2, "done": 1, "open": 1, "percent": 50}
    assert result["midProg"] == {"total": 2, "done": 1, "open": 1, "percent": 50}
    assert result["directOnlyProg"] == {"total": 0, "done": 0, "open": 0, "percent": 0}
    assert result["achievedFallback"] == {"total": 0, "done": 0, "open": 0, "percent": 50}
    assert result["mergedA"] is None
    assert result["mergedB"] == "a"
    assert result["afterDetachB"] is None


def test_goal_hierarchy_ui_nest_detach_and_delete(page, server):
    """Verify creating a subgoal, nesting via menu and drag-and-drop, detaching, and safe parent deletion."""
    page.goto(server)
    page.wait_for_function("() => typeof window.openGoalDialog === 'function'")

    page.click('[data-view="goals"]')
    page.wait_for_selector("#goalsView:not([hidden])")

    # Create parent goal "Lebensziel"
    page.click("#newGoalBtn")
    page.wait_for_selector("#goalDialog[open]")
    page.fill("#goalTitle", "Lebensziel")
    page.click("#saveGoalBtn")
    page.wait_for_selector("#goalDialog", state="hidden")

    # Create subgoal via "+ Unterziel" button
    card = page.locator(".goal-card").first
    card.locator('[data-goal-action="add-subgoal"]').click()
    page.wait_for_selector("#goalDialog[open]")
    page.fill("#goalTitle", "Etappe 1")
    page.click("#saveGoalBtn")
    page.wait_for_selector("#goalDialog", state="hidden")

    # Subgoal card shows breadcrumb to parent goal
    assert "Lebensziel" in page.locator(".goal-breadcrumb").inner_text()
    assert page.locator(".goal-row.is-subgoal").count() == 1

    # Add task on subgoal and verify parent shows rolled-up progress
    page.locator('.goal-card [data-goal-action="add-task"]').click()
    page.wait_for_selector("#taskDialog[open]")
    page.fill("#taskTitle", "Schritt A")
    page.click("#saveTaskBtn")
    page.wait_for_selector("#taskDialog", state="hidden")

    # Detach via breadcrumb button
    page.locator(".goal-breadcrumb-detach").click()
    assert page.locator(".goal-row.is-subgoal").count() == 0

    # Re-nest via move dropdown on the subgoal card
    root_id = page.evaluate("() => window.goalsFromIdeas(window.state.ideas).find((g) => g.title === 'Lebensziel').id")
    page.locator(".goal-move-select").select_option(root_id)
    assert page.locator(".goal-row.is-subgoal").count() == 1

    # Open parent goal -> see subgoal section & rolled-up task count
    page.locator(".goal-breadcrumb-link").click()
    assert "Etappe 1" in page.locator(".goal-subgoals").inner_text()
    assert "0 von 1 Aufgabe erledigt (inkl. Unterziele)" in page.locator(".goal-card").inner_text()

    # Collapse & expand subgoals in the goals index tree
    page.locator("[data-goal-toggle]").first.click()
    assert page.locator(".goal-row.is-subgoal").count() == 0
    page.locator("[data-goal-toggle]").first.click()
    assert page.locator(".goal-row.is-subgoal").count() == 1

    # Parent cockpit includes tasks from nested subgoals
    page.locator('.goal-card [data-goal-action="dashboard"]').click()
    page.wait_for_selector("#dashboardDialog[open]")
    cockpit_text = page.locator("#dashboardBody").inner_text()
    assert "inkl. 1 Unterziel" in cockpit_text
    assert "Schritt A" in cockpit_text
    page.keyboard.press("Escape")
    page.wait_for_selector("#dashboardDialog", state="hidden")

    # Drag & Drop event flow: drag subgoal onto root dropzone to detach
    sub_id = page.evaluate("() => window.goalsFromIdeas(window.state.ideas).find((g) => g.title === 'Etappe 1').id")
    root_id = page.evaluate("() => window.goalsFromIdeas(window.state.ideas).find((g) => g.title === 'Lebensziel').id")
    page.evaluate("""([subId, rootId]) => {
      const btn = document.querySelector(`.atlas-row[data-goal-id="${subId}"]`);
      const rootZone = document.querySelector("[data-goal-drop-root]");
      const targetRow = document.querySelector(`.goal-row[data-goal-id="${rootId}"]`);
      const dt = new DataTransfer();
      btn.dispatchEvent(new DragEvent("dragstart", { bubbles: true, cancelable: true, dataTransfer: dt }));
      rootZone.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: dt }));
      rootZone.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: dt }));
      btn.dispatchEvent(new DragEvent("dragend", { bubbles: true, cancelable: true, dataTransfer: dt }));
      // Verify it detached
      if (window.goalsFromIdeas(window.state.ideas).find((g) => g.id === subId).parentGoalId !== null) throw new Error("detach failed");
      // Now drag back onto parent row
      const btn2 = document.querySelector(`.atlas-row[data-goal-id="${subId}"]`);
      const target2 = document.querySelector(`.goal-row[data-goal-id="${rootId}"]`);
      const dt2 = new DataTransfer();
      btn2.dispatchEvent(new DragEvent("dragstart", { bubbles: true, cancelable: true, dataTransfer: dt2 }));
      target2.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: dt2 }));
      target2.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: dt2 }));
      btn2.dispatchEvent(new DragEvent("dragend", { bubbles: true, cancelable: true, dataTransfer: dt2 }));
    }""", [sub_id, root_id])
    assert page.locator(".goal-row.is-subgoal").count() == 1

    # Delete parent goal -> subgoal must survive at root level
    page.locator('.goal-card [data-goal-action="edit"]').click()
    page.wait_for_selector("#goalDialog[open]")
    page.click("#deleteGoalBtn")
    page.wait_for_selector("#goalDialog", state="hidden")

    after_delete = page.evaluate("""() => {
      const sub = window.goalsFromIdeas(window.state.ideas).find((g) => g.title === "Etappe 1");
      return sub ? { exists: true, parentGoalId: sub.parentGoalId } : { exists: false };
    }""")
    assert after_delete == {"exists": True, "parentGoalId": None}
