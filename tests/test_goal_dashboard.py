"""Zielcockpit, Zielatlas und Ideenatlas: Modell, Oberfläche und Datenverträge.

Geprüft wird mit Zielen unterschiedlicher Größe (0, 1, 30, 150 und 600
Aufgaben). Historische Aussagen dürfen ausschließlich aus vorhandenen Feldern
stammen; fehlende Zeitpunkte erscheinen als Datenlücke, nie als erfundenes
Ereignis.
"""
from __future__ import annotations

import json
import subprocess
from datetime import date, datetime, timedelta
from pathlib import Path

import pytest

from conftest import BASE, make_state, open_app, show_view, stored, task

ROOT = Path(__file__).resolve().parent.parent
TODAY = date.today()
TODAY_KEY = TODAY.isoformat()
DAY_MS = 86_400_000
NOW_MS = int(datetime.combine(TODAY, datetime.min.time()).timestamp() * 1000) + 15 * 3_600_000


def day(offset: int) -> str:
    return (TODAY + timedelta(days=offset)).isoformat()


def goal_tasks(gid: str, size: int) -> list[dict]:
    """Deterministic mix: every 3rd done, every 4th unplanned, some overdue, a dependency chain."""
    items = []
    for i in range(size):
        done = i % 3 == 0
        unplanned = not done and i % 4 == 1
        offset = -2 if (not done and i % 5 == 2) else (i % 7)
        created = NOW_MS - (40 - (i % 30)) * DAY_MS
        t = task(f"{gid}-{i}", None if unplanned else day(offset), title=f"{gid} Schritt {i}",
                 goalId=gid, done=done, createdAt=created,
                 completedAt=created + 2 * DAY_MS if done else None, estimate=30)
        if i and i % 6 == 0:
            t["dependsOn"] = [f"{gid}-{i - 1}"]
        items.append(t)
    return items


def goal(gid: str, title: str, **kw) -> dict:
    base = {"id": gid, "title": title, "kind": "goal", "goalStatus": "active",
            "createdAt": NOW_MS - 60 * DAY_MS, "updatedAt": NOW_MS - DAY_MS}
    base.update(kw)
    return base


def model(page, parent_id: str) -> dict:
    return page.evaluate("""async ([id, today, now]) => {
      const mod = await import('/js/goal-dashboard.js');
      const parent = state.ideas.find((item) => item.id === id);
      const m = mod.buildDashboardModel({ parent, tasks: state.tasks, sessions: state.sessions, todayKey: today, now });
      return {
        counts: m.counts, percent: m.percent, gaps: m.history.gaps,
        events: m.history.events.map((e) => [e.type, e.taskId]),
        points: m.timeline.points, nodes: m.graph.nodes.map((n) => [n.id, n.layer, n.external]),
        edges: m.graph.edges, independent: m.graph.independent, nextUp: m.nextUp.map((t) => t.id),
        weekly: m.weekly.length,
      };
    }""", [parent_id, TODAY_KEY, NOW_MS])


@pytest.mark.parametrize("size", [0, 1, 30, 150])
def test_progress_counts_and_curves_for_different_goal_sizes(page, size):
    state = make_state(goal_tasks("g", size), ideas=[goal("g", "Ziel")])
    open_app(page, state)
    m = model(page, "g")
    tasks = goal_tasks("g", size)
    done = sum(1 for t in tasks if t["done"])
    assert m["counts"]["total"] == size
    assert m["counts"]["done"] == done
    assert m["counts"]["open"] == size - done
    assert m["counts"]["planned"] + m["counts"]["overdue"] + m["counts"]["unplanned"] == size - done
    assert m["counts"]["blocked"] + m["counts"]["ready"] == size - done
    assert m["percent"] == (round(done / size * 100) if size else 0)
    # The page's progress for the same goal agrees with the dashboard.
    assert page.evaluate("computeGoalProgress('g', state.tasks).percent") == m["percent"]
    if size == 0:
        assert m["points"] == [] and m["events"] == []
        return
    points = m["points"]
    assert points[-1]["day"] == TODAY_KEY
    assert points[-1]["created"] == size and points[-1]["done"] == done
    assert all(a["created"] <= b["created"] and a["done"] <= b["done"] for a, b in zip(points, points[1:]))
    assert all(p["done"] <= p["created"] for p in points)
    first_created = min(t["createdAt"] for t in tasks)
    assert points[0]["day"] == datetime.fromtimestamp(first_created / 1000).date().isoformat()
    assert sorted(e for e, _ in m["events"]).count("created") == size
    assert [e for e, _ in m["events"]].count("completed") == done
    assert m["weekly"] == 12


def test_history_uses_only_real_timestamps(page):
    tasks = [
        task("known", day(0), goalId="g", createdAt=NOW_MS - 5 * DAY_MS),
        task("no-created", day(0), goalId="g", createdAt=None),
        task("done-ok", day(-1), goalId="g", done=True, createdAt=NOW_MS - 4 * DAY_MS, completedAt=NOW_MS - 3 * DAY_MS),
        task("done-before-created", day(-1), goalId="g", done=True,
             createdAt=NOW_MS - 2 * DAY_MS, completedAt=NOW_MS - 9 * DAY_MS),
        task("future", day(0), goalId="g", createdAt=NOW_MS + 9 * DAY_MS),
    ]
    sessions = [{"id": "s1", "taskId": "known", "date": day(-1), "seconds": 1800,
                 "endedAt": datetime.fromtimestamp((NOW_MS - DAY_MS) / 1000).astimezone().isoformat()}]
    open_app(page, make_state(tasks, sessions, ideas=[goal("g", "Ziel")]))
    # Records without a usable timestamp go through the model untouched.
    page.evaluate("""() => {
      state.tasks.find((t) => t.id === 'no-created').createdAt = null;
      const future = state.tasks.find((t) => t.id === 'future');
      future.createdAt = Date.now() + 9 * 86400000;
    }""")
    result = page.evaluate("""async () => {
      const mod = await import('/js/goal-dashboard.js');
      return mod.collectHistory(state.tasks, state.sessions, { now: Date.now() });
    }""")
    by_type = {}
    for event in result["events"]:
        by_type.setdefault(event["type"], []).append(event["taskId"])
    assert "no-created" not in by_type.get("created", [])
    assert "future" not in by_type.get("created", [])
    assert by_type.get("completed") == ["done-ok"]
    assert by_type.get("started") == ["known"]
    # Without revision stamps there is no invented "changed" event.
    assert "changed" not in by_type
    assert result["gaps"] == {"created": 2, "completed": 0, "inconsistent": 1}


def test_changed_event_comes_from_revision_stamps(page):
    t = task("t", day(1), goalId="g", createdAt=NOW_MS - 10 * DAY_MS)
    t["meta"] = {"rev": 3, "updatedAt": NOW_MS - DAY_MS,
                 "fields": {"title": NOW_MS - 10 * DAY_MS, "day": NOW_MS - DAY_MS, "estimate": NOW_MS - DAY_MS}}
    open_app(page, make_state([t], ideas=[goal("g", "Ziel")]))
    events = page.evaluate("""async (now) => {
      const mod = await import('/js/goal-dashboard.js');
      return mod.collectHistory(state.tasks, [], { now }).events.filter((e) => e.type === 'changed');
    }""", NOW_MS)
    assert len(events) == 1
    assert sorted(events[0]["fields"]) == ["Dauer", "Planung"]


def test_dependency_graph_layers_cycles_and_normalization(page):
    tasks = [
        task("a", day(0), goalId="g"),
        task("b", day(1), goalId="g", dependsOn=["a"]),
        task("c", day(2), goalId="g", dependsOn=["b", "a", "a", "c", "missing", "x"]),
        task("d", None, goalId="g"),
        task("x", day(0), goalId="other", title="Fremd"),
    ]
    open_app(page, make_state(tasks, ideas=[goal("g", "Ziel"), goal("other", "Anderes Ziel")]))
    # Normalization: duplicates, self references and unknown IDs are dropped.
    assert page.evaluate("taskById('c').dependsOn") == ["b", "a", "x"]
    assert page.evaluate("'dependsOn' in taskById('d')") is False
    m = model(page, "g")
    layers = {node[0]: node[1] for node in m["nodes"]}
    assert layers["a"] < layers["b"] < layers["c"]
    assert layers["x"] < layers["c"]
    assert [n for n in m["nodes"] if n[2]] == [["x", 0, True]]
    assert m["independent"] == 1
    cycle = page.evaluate("""async () => {
      const mod = await import('/js/goal-dashboard.js');
      return [mod.wouldCreateCycle(state.tasks, 'a', 'c'), mod.wouldCreateCycle(state.tasks, 'd', 'a'),
              mod.wouldCreateCycle(state.tasks, 'a', 'a')];
    }""")
    assert cycle == [True, False, True]
    # A task whose prerequisite is still open waits; the chain's root is next.
    assert m["counts"]["blocked"] == 2
    assert m["nextUp"][0] == "a"


def test_large_goal_model_stays_fast(page):
    open_app(page, make_state(goal_tasks("g", 600), ideas=[goal("g", "Riesenziel")]))
    elapsed = page.evaluate("""async (args) => {
      const mod = await import('/js/goal-dashboard.js');
      const view = await import('/js/goal-dashboard-view.js');
      const parent = state.ideas[0];
      const start = performance.now();
      const m = mod.buildDashboardModel({ parent, tasks: state.tasks, sessions: state.sessions, todayKey: args[0], now: args[1] });
      view.dashboardMarkup(m, { allTasks: state.tasks, historyTypes: new Set(view.HISTORY_TYPES) });
      return performance.now() - start;
    }""", [TODAY_KEY, NOW_MS])
    assert elapsed < 400


def test_cockpit_opens_from_goal_and_edits_dependencies_with_undo(page):
    tasks = goal_tasks("g", 30)
    for t in tasks:
        t.pop("dependsOn", None)
    open_app(page, make_state(tasks, ideas=[goal("g", "Website relaunchen")]))
    show_view(page, "goals")
    page.click("[data-goal-card='g'] [data-goal-action='dashboard']")
    page.wait_for_selector("#dashboardDialog[open]")
    body = page.locator("#dashboardBody")
    assert "Website relaunchen" in body.locator("h2").inner_text()
    assert "10/30 erledigt" in body.inner_text()
    assert body.locator(".dash-graph-empty").is_visible()
    # Connect two tasks through the form.
    page.select_option("[data-dash-link-form] select[name='task']", "g-5")
    page.select_option("[data-dash-link-form] select[name='prerequisite']", "g-4")
    page.click("[data-dash-link-form] button[type='submit']")
    assert page.evaluate("taskById('g-5').dependsOn") == ["g-4"]
    assert body.locator("[data-dash-node]").count() == 2
    assert body.locator(".dash-edge").count() == 1
    saved = next(t for t in stored(page)["tasks"] if t["id"] == "g-5")
    assert saved["dependsOn"] == ["g-4"]
    assert "dependsOn" in saved["meta"]["fields"]
    # The reverse direction would close a circle and is not offered.
    page.click("[data-dash-node='g-4']")
    options = page.eval_on_selector_all("[data-dash-add-dep] option", "els => els.map((e) => e.value)")
    assert "g-5" not in options
    # Remove and undo.
    page.click("[data-dash-node='g-5']")
    page.click("[data-dash-remove-dep='g-5']")
    assert page.evaluate("taskById('g-5').dependsOn") == []
    page.click("#toast .toast-action")
    assert page.evaluate("taskById('g-5').dependsOn") == ["g-4"]
    # History filter toggles a type off.
    created = body.locator(".dash-event.is-created").count()
    assert created > 0
    page.click("[data-dash-history-type='created']")
    assert body.locator(".dash-event.is-created").count() == 0
    page.keyboard.press("Escape")
    page.wait_for_selector("#dashboardDialog", state="hidden")
    assert page.errors == []


def test_cockpit_for_idea_and_task_dialog_on_top(page):
    tasks = [task("i-a", None, ideaId="i", title="Erste Ideenaufgabe"),
             task("i-b", None, ideaId="i", title="Zweite", done=True, completedAt=NOW_MS - DAY_MS)]
    open_app(page, make_state(tasks, ideas=[{"id": "i", "title": "Podcast", "createdAt": NOW_MS - 9 * DAY_MS}]))
    show_view(page, "ideas")
    page.click("[data-idea-detail='i'] [data-idea-action='dashboard']")
    page.wait_for_selector("#dashboardDialog[open]")
    assert page.locator(".dash-kind").text_content() == "Idee"
    page.locator("#dashboardBody [data-dash-open-task='i-a']").first.click()
    page.wait_for_selector("#taskDialog[open]")
    page.fill("#taskTitle", "Erste Ideenaufgabe (neu)")
    page.click("#saveTaskBtn")
    page.wait_for_selector("#taskDialog", state="hidden")
    # The cockpit redraws with the saved change and stays open.
    assert page.evaluate("document.getElementById('dashboardDialog').open")
    assert "Erste Ideenaufgabe (neu)" in page.locator("#dashboardBody").inner_text()
    assert page.errors == []


def test_goal_atlas_scales_to_many_goals(page):
    ideas = [goal(f"g{i}", f"Ziel {i:03d}", goalStatus=["active", "paused", "achieved"][i % 3]) for i in range(120)]
    tasks = goal_tasks("g7", 40) + goal_tasks("g8", 3)
    open_app(page, make_state(tasks, ideas=ideas))
    show_view(page, "goals")
    assert page.locator("#goalsIndex [data-goal-select]").count() == 120
    assert page.locator("#goalsList [data-goal-card]").count() == 1
    assert page.locator("[data-goal-filter-count='paused']").inner_text() == "40"
    page.click("[data-goal-select='g7']")
    card = page.locator("[data-goal-card='g7']")
    assert card.locator(".mosaic-cell").count() == 40
    # Filtering inside a large goal hides non-matching tasks without re-rendering.
    page.fill("[data-parent-task-filter='g7']", "Schritt 12")
    visible = page.locator("[data-goal-card='g7'] .goal-task-item:visible").count()
    assert visible == 1
    page.select_option("#goalSort", "open")
    first = page.get_attribute("#goalsIndex [data-goal-select]", "data-goal-select")
    assert first == "g7"
    # The index stays a compact list: the page does not grow with the goal count.
    height = page.evaluate("document.querySelector('#goalsAtlas').getBoundingClientRect().height")
    assert height < 1600
    assert page.errors == []


def test_atlas_narrow_screen_switches_between_index_and_detail(page):
    page.set_viewport_size({"width": 390, "height": 900})
    open_app(page, make_state(goal_tasks("g1", 5), ideas=[goal("g1", "Eins"), goal("g2", "Zwei")]))
    show_view(page, "goals")
    assert page.locator("#goalsIndex").is_visible()
    assert not page.locator("#goalsList").is_visible()
    page.click("[data-goal-select='g2']")
    assert page.locator("[data-goal-card='g2']").is_visible()
    assert not page.locator("#goalsIndex").is_visible()
    page.click("[data-atlas-back='goals']")
    assert page.locator("#goalsIndex").is_visible()
    width = page.evaluate("document.documentElement.scrollWidth")
    assert width <= 390


@pytest.mark.parametrize("theme", ["light", "dark"])
def test_selected_text_stays_readable(page, theme):
    open_app(page, make_state([task("a", TODAY_KEY, title="Markierter Text")]))
    page.evaluate("(theme) => document.documentElement.dataset.theme = theme", theme)
    ratio = page.evaluate("""() => {
      const parse = (value) => value.match(/[\\d.]+/g).slice(0, 3).map(Number);
      const lum = ([r, g, b]) => {
        const c = [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      };
      const ratios = [document.body, document.querySelector('input, textarea')].filter(Boolean).map((el) => {
        const style = getComputedStyle(el, '::selection');
        const a = lum(parse(style.color));
        const b = lum(parse(style.backgroundColor));
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      });
      return Math.min(...ratios);
    }""")
    assert ratio >= 4.5, (theme, ratio)


def test_dependencies_survive_merge_and_older_clients(page):
    page.goto(BASE)
    page.wait_for_function("() => typeof window.mergeStates === 'function'")
    result = page.evaluate("""() => {
      const w = window;
      const base = w.normalizeState({ version: 1, ideas: [{ id: 'g', title: 'Z', kind: 'goal' }], sessions: [], tasks: [
        { id: 'a', title: 'A', day: '2026-12-01', goalId: 'g' },
        { id: 'b', title: 'B', day: '2026-12-02', goalId: 'g' },
      ] });
      w.stampChanges(base, null, 1000);
      const tabA = JSON.parse(JSON.stringify(base));
      const tabB = JSON.parse(JSON.stringify(base));
      tabA.tasks[1].dependsOn = ['a'];
      w.stampChanges(tabA, base, 2000);
      tabB.tasks[1].title = 'B neu';
      w.stampChanges(tabB, base, 2500);
      const merged = w.mergeStates(tabA, tabB, base, { now: 3000 }).state;
      const b = merged.tasks.find((t) => t.id === 'b');
      return { dependsOn: b.dependsOn, title: b.title, roundtrip: w.normalizeState(JSON.parse(JSON.stringify(merged))).tasks.find((t) => t.id === 'b').dependsOn };
    }""")
    assert result == {"dependsOn": ["a"], "title": "B neu", "roundtrip": ["a"]}


def test_pre_commit_hook_is_lf_and_executable():
    hook = ROOT / ".githooks" / "pre-commit"
    raw = hook.read_bytes()
    assert raw.startswith(b"#!/bin/sh\n")
    assert b"\r" not in raw
    attributes = (ROOT / ".gitattributes").read_text(encoding="utf-8")
    assert ".githooks/* text eol=lf" in attributes
    if (ROOT / ".git").exists():
        listed = subprocess.run(["git", "ls-files", "-s", ".githooks/pre-commit"], cwd=ROOT,
                                capture_output=True, text=True, check=False).stdout
        if listed:
            assert listed.startswith("100755"), listed


def test_cancelled_prerequisite_releases_successor(page):
    tasks = [task('a', TODAY_KEY, goalId='g', createdAt=NOW_MS-2*DAY_MS, cancelledAt=NOW_MS-DAY_MS),
             task('b', TODAY_KEY, goalId='g', createdAt=NOW_MS-2*DAY_MS, dependsOn=['a'])]
    open_app(page, make_state(tasks, ideas=[goal('g', 'Ziel')]))
    m = model(page, 'g')
    assert m['counts']['total'] == m['counts']['ready'] == 1
    assert m['nextUp'] == ['b']
    assert [p['created'] for p in m['points']] == [2, 1, 1]
