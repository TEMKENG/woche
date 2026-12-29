"""Tests für die zentrale Schema-Registry & Vorwärtskompatibilität."""
from __future__ import annotations


def test_schema_registry_completeness_and_forward_compat(page, server):
    page.goto(server)
    page.wait_for_function("() => typeof window.registryFieldNames === 'function'")

    result = page.evaluate("""() => {
      const taskFields = Array.from(window.registryFieldNames(window.TASK_FIELD_REGISTRY));
      const ideaFields = Array.from(window.registryFieldNames(window.IDEA_FIELD_REGISTRY));
      const dialogFields = window.registryDialogFields(window.TASK_FIELD_REGISTRY, "task");
      const occFields = window.registryDialogFields(window.TASK_FIELD_REGISTRY, "occurrence");
      const labels = window.registryConflictLabels();

      // Forward compatibility: unknown future field survives normalizeState & mergeStates
      const futureDoc = {
        version: 1,
        tasks: [{
          id: "t-future",
          title: "Zukunftsaufgabe",
          day: "2026-12-29",
          category: "arbeit",
          priority: "normal",
          estimate: 30,
          done: false,
          createdAt: 1000,
          futureFlagV2: { enabled: true, mode: "calm" },
        }],
        sessions: [],
        ideas: [{
          id: "i-future",
          title: "Zukunftsidee",
          createdAt: 1000,
          futureIdeaTag: "horizon-2027",
        }],
      };
      const norm = window.normalizeState(futureDoc);
      const taskKept = norm.tasks[0].futureFlagV2;
      const ideaKept = norm.ideas[0].futureIdeaTag;

      const merged = window.mergeStates(norm, window.normalizeState({
        version: 1,
        tasks: [{
          id: "t-future",
          title: "Zukunftsaufgabe",
          day: "2026-12-29",
          category: "arbeit",
          priority: "normal",
          estimate: 30,
          done: false,
          createdAt: 1000,
        }],
        sessions: [],
        ideas: [],
      }));
      const mergedTask = merged.state.tasks.find((t) => t.id === "t-future");
      const preserved = window.preserveUnknownFields(
        { id: "x", title: "Neu" },
        { id: "x", title: "Alt", futureCustom: 42 },
        window.TASK_FIELD_REGISTRY,
      );

      return {
        hasNextStep: taskFields.includes("nextStep"),
        hasParentGoal: ideaFields.includes("parentGoalId"),
        dialogHasTitle: dialogFields.includes("title") && dialogFields.includes("deadline"),
        occHasNoDeadline: occFields.includes("nextStep") && !occFields.includes("deadline"),
        nextStepLabel: labels.nextStep,
        taskKept,
        ideaKept,
        mergedFuture: mergedTask ? mergedTask.futureFlagV2 : null,
        preserved,
      };
    }""")

    assert result["hasNextStep"] is True
    assert result["hasParentGoal"] is True
    assert result["dialogHasTitle"] is True
    assert result["occHasNoDeadline"] is True
    assert result["nextStepLabel"] == "Nächster Schritt"
    assert result["taskKept"] == {"enabled": True, "mode": "calm"}
    assert result["ideaKept"] == "horizon-2027"
    assert result["mergedFuture"] == {"enabled": True, "mode": "calm"}
    assert result["preserved"] == {"id": "x", "title": "Neu", "futureCustom": 42}
