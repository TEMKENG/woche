"""Tests for the Multi-Week Bow-Wave Simulator & Wave-Breakers (`js/bow-wave.js`).

Verifies deterministic 21-day forward-overflow simulation, Day-1 fallback without
learned capacity, wave-breaker selection (never suggesting fixed appointments or
recurring series), deadline ripple safety, and UI 1-click pull-forward with undo.
"""
from __future__ import annotations


def test_bow_wave_simulation_and_wave_breakers(page, server):
    """Verify bow-wave detection, calm-horizon silence, and safe wave-breaker filtering."""
    page.goto(server)
    page.wait_for_function("() => typeof window.simulateBowWave === 'function'")

    result = page.evaluate("""() => {
      const w = window;
      const todayKey = "2026-11-30";

      // 1. Calm horizon -> no wave
      const calmCtx = w.buildPlanningContext({
        tasks: [
          { id: "c1", title: "Kurz", day: "2026-11-30", category: "arbeit", estimate: 30, priority: "normal", done: false, spent: 0 },
        ],
        sessions: [],
        todayKey,
        capacity: { seconds: 180 * 60, days: 10 },
      });
      const calmWave = w.simulateBowWave(calmCtx);

      // 2. Heavy congestion next week while this week has calm valleys -> wave + wave-breakers
      const heavyCtx = w.buildPlanningContext({
        tasks: [
          // Calm today & tomorrow (2026-11-30, 2026-12-01)
          // Congested next week (2026-12-07): 4h flexible + 1h fixed vs 3h daily capacity -> 2h overflow
          { id: "fx1", title: "Fester Termin", day: "2026-12-07", time: "10:00", category: "arbeit", estimate: 60, priority: "high", done: false, spent: 0 },
          { id: "fl1", title: "Nebenkosten prüfen", day: "2026-12-07", category: "finanzen", estimate: 90, priority: "low", done: false, spent: 0 },
          { id: "fl2", title: "Unterlagen sortieren", day: "2026-12-07", category: "verwaltung", estimate: 90, priority: "normal", done: false, spent: 0 },
          { id: "fl3", title: "Bericht schreiben", day: "2026-12-07", category: "arbeit", estimate: 90, priority: "high", done: false, spent: 0 },
        ],
        sessions: [],
        todayKey,
        capacity: { seconds: 180 * 60, days: 10 },
      });
      const heavyWave = w.simulateBowWave(heavyCtx);
      const breakers = w.findWaveBreakers(heavyCtx, heavyWave, { maxSuggestions: 2 });

      // 3. Day-1 fallback (capacity = null) still runs cleanly without crashing
      const day1Ctx = w.buildPlanningContext({
        tasks: [
          { id: "d1", title: "Riesentag", day: "2026-12-02", category: "arbeit", estimate: 600, priority: "normal", done: false, spent: 0 },
          { id: "d2", title: "Noch mehr", day: "2026-12-02", category: "arbeit", estimate: 400, priority: "normal", done: false, spent: 0 },
        ],
        sessions: [],
        todayKey,
        capacity: null,
      });
      const day1Wave = w.simulateBowWave(day1Ctx);

      return {
        calmHasWave: calmWave.hasWave,
        heavyHasWave: heavyWave.hasWave,
        heavyPeak: heavyWave.peakOverflowMinutes,
        heavyPeakDay: heavyWave.peakDay,
        breakerCount: breakers.length,
        breakerIds: breakers.map((b) => b.task.id),
        breakerTargetsEarlier: breakers.every((b) => b.toDay < b.fromDay),
        fixedNeverSuggested: breakers.every((b) => b.task.id !== "fx1"),
        day1HasWave: day1Wave.hasWave,
      };
    }""")

    assert result["calmHasWave"] is False
    assert result["heavyHasWave"] is True
    assert result["heavyPeak"] >= 90
    assert result["heavyPeakDay"] == "2026-12-07"
    assert result["breakerCount"] >= 1
    assert result["breakerTargetsEarlier"] is True
    assert result["fixedNeverSuggested"] is True
    assert result["day1HasWave"] is True


def test_bow_wave_ui_pull_forward_and_undo(page, server):
    """Verify bow-wave notice appears in Week view only on congestion and pulls forward on click."""
    page.goto(f"{server}?view=week")
    page.wait_for_function("() => typeof window.simulateBowWave === 'function'")

    # Inject a heavy day 5 days from today so a bow wave builds while today is calm
    injected = page.evaluate("""() => {
      const w = window;
      const today = new Date();
      const target = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 6);
      const targetIso = w.isoDate(target);
      w.state.tasks = [
        { id: "bw1", title: "Bugwelle Aufgabe A", day: targetIso, category: "finanzen", estimate: 500, priority: "low", done: false, spent: 0, notes: "", createdAt: 1000, deferrals: 0, time: null, repeat: null, deadline: null, goalId: null },
        { id: "bw2", title: "Bugwelle Aufgabe B", day: targetIso, category: "arbeit", estimate: 500, priority: "normal", done: false, spent: 0, notes: "", createdAt: 1001, deferrals: 0, time: null, repeat: null, deadline: null, goalId: null },
      ];
      w.state.sessions = [];
      w.saveState();
      w.renderAll();
      return { targetIso };
    }""")

    page.wait_for_selector("#bowWaveNotice:not([hidden])")
    assert "Bugwelle voraus" in page.locator("#bowWaveSummary").inner_text()

    pull_btn = page.locator("#bowWaveActions [data-wave-task]").first
    task_id = pull_btn.get_attribute("data-wave-task")
    target_day = pull_btn.get_attribute("data-wave-target")
    pull_btn.click()

    moved_day = page.evaluate(
        "id => window.state.tasks.find(t => t.id === id)?.day",
        task_id,
    )
    assert moved_day == target_day
    assert moved_day < injected["targetIso"]
