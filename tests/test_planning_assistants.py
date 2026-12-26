"""Tests für Wochenfahrplan, Tagesdrehbuch und Wiedereinstiegs-Zettel."""
from __future__ import annotations

from playwright.sync_api import expect

from conftest import make_state, stored, task
from test_triage import boot


def test_resume_note_normalization_sync_and_ui(page):
    t = task("t1", "2026-11-18", title="Steuererklärung", category="finanzen", estimate=60)
    boot(page, make_state([t]))

    # Domain: normalization and sync merge preserve nextStep
    res = page.evaluate("""() => {
      const s = window.normalizeState({
        version: 1,
        tasks: [{ id: "a", title: "A", day: "2026-11-18", nextStep: "  Belege Nov fehlen  " }],
        sessions: [],
        ideas: [],
      });
      const base = JSON.parse(JSON.stringify(s));
      const tabA = JSON.parse(JSON.stringify(s));
      const tabB = JSON.parse(JSON.stringify(s));
      tabA.tasks[0].title = "A neu";
      window.stampChanges(tabA, base, 2000);
      tabB.tasks[0].nextStep = "Anlage N prüfen";
      window.stampChanges(tabB, base, 2500);
      const merged = window.mergeStates(tabA, tabB, base, { now: 3000 }).state;
      return { normalized: s.tasks[0].nextStep, mergedTitle: merged.tasks[0].title, mergedNext: merged.tasks[0].nextStep };
    }""")
    assert res == {"normalized": "Belege Nov fehlen", "mergedTitle": "A neu", "mergedNext": "Anlage N prüfen"}

    # Stop timer with elapsed > 0 shows inline non-modal prompt
    page.evaluate("""() => {
      window.state.focusTaskId = "t1";
      window.state.activeTimer = { taskId: "t1", startedAt: Date.now() - 120000 };
      window.saveState();
      window.renderAll();
    }""")
    page.click("#dayFocusToggle")
    bar = page.locator("#dayFocusResumeBar")
    expect(bar).to_be_visible()
    page.fill("#dayFocusResumeInput", "Belege Nov fehlen")
    bar.locator('button[type="submit"]').click()
    expect(bar).to_be_hidden()
    expect(page.locator("#dayFocusResumeNote")).to_contain_text("Belege Nov fehlen")
    assert stored(page)["tasks"][0]["nextStep"] == "Belege Nov fehlen"

    # Stopping at 0 seconds does NOT show prompt
    page.evaluate("""() => {
      window.state.activeTimer = { taskId: "t1", startedAt: Date.now() + 5000 };
      window.saveState();
      window.renderAll();
    }""")
    page.click("#dayFocusToggle")
    expect(bar).to_be_hidden()
    assert not page.errors


def test_day_script_domain_and_gap_pilot_ui(page):
    tasks = [
        task("fix1", "2026-11-18", title="Meeting", time="14:00", estimate=60),
        task("f1", "2026-11-18", title="Bericht", priority="high", estimate=45),
        task("f2", "2026-11-18", title="Mails", priority="normal", estimate=30),
    ]
    boot(page, make_state(tasks))

    res = page.evaluate("""() => {
      const gaps = [{ start: 600, end: 690, minutes: 90 }]; // 10:00-11:30
      const fitAll = window.computeDayScript(gaps, [
        { id: "a", title: "A", priority: "high", estimate: 30, done: false, cancelledAt: null },
        { id: "b", title: "B", priority: "normal", estimate: 45, done: false, cancelledAt: null },
      ]);
      const overflow = window.computeDayScript([{ start: 600, end: 640, minutes: 40 }], [
        { id: "a", title: "A", priority: "high", estimate: 30, done: false, cancelledAt: null },
        { id: "b", title: "B", priority: "normal", estimate: 30, done: false, cancelledAt: null },
      ]);
      return {
        fitFinish: fitAll.finishMinute,
        fitCount: fitAll.entries.length,
        fitOverflow: fitAll.overflow.length,
        overCount: overflow.overflow.length,
      };
    }""")
    assert res == {"fitFinish": 675, "fitCount": 2, "fitOverflow": 0, "overCount": 1}

    script_el = page.locator("#gapDayScript")
    expect(script_el).to_be_visible()
    expect(script_el).to_contain_text("Tagesdrehbuch")
    assert not page.errors


def test_week_plan_domain_and_dialog_ui(page):
    tasks = [
        task("t1", "2026-11-18", title="Dringende Abgabe", priority="high", estimate=60, deadline="2026-11-19"),
        task("t2", "2026-11-18", title="Konzept", priority="normal", estimate=60),
        task("t3", "2026-11-18", title="Doku", priority="normal", estimate=60),
        task("t4", "2026-11-18", title="Orga", priority="low", estimate=60),
        task("t5", "2026-11-18", title="Aufräumen", priority="low", estimate=60),
    ]
    boot(page, make_state(tasks), query="?view=week")

    res = page.evaluate("""() => {
      const days = ["2026-11-16", "2026-11-17", "2026-11-18", "2026-11-19", "2026-11-20"];
      const ctx = {
        calibration: null,
        capacityMinutes: 120,
        byDay: new Map(days.map((d) => [d, []])),
      };
      const plan = window.buildWeekPlan({
        tasks: [
          { id: "a", title: "A", day: "2026-11-18", estimate: 90, priority: "high", done: false, cancelledAt: null },
          { id: "b", title: "B", day: "2026-11-18", estimate: 90, priority: "normal", done: false, cancelledAt: null },
        ],
        weekDays: days,
        todayKey: "2026-11-18",
        planningContext: ctx,
      });
      return { moves: plan.moves.length, kept: plan.keptCount, unplaced: plan.unplaced.length };
    }""")
    assert res == {"moves": 1, "kept": 1, "unplaced": 0}

    page.click("#weekPlanBtn")
    page.wait_for_selector("#weekPlanDialog[open]")
    expect(page.locator("#weekPlanIntro")).to_contain_text("Vorschläge zur Umplanung")
    page.locator("#applyAllWeekPlanBtn").click()
    page.wait_for_selector("#weekPlanDialog", state="hidden")
    # Undo toast restores original days
    page.locator(".toast-action").click()
    assert not page.errors
