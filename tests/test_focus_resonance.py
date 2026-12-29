"""Tests for js/focus-resonance.js (Chronotype / Energy & Focus Resonance)."""
from __future__ import annotations


def _boot_resonance(page, server) -> None:
    page.goto(f"{server}/")
    page.wait_for_function("() => typeof window.computeFocusResonance === 'function'")


def test_minimum_sample_guard(page, server):
    _boot_resonance(page, server)
    result = page.evaluate("""() => {
        const tasks = [
            { id: 't1', category: 'arbeit', estimate: 30 },
            { id: 't2', category: 'arbeit', estimate: 30 },
        ];
        const sessions = [
            { taskId: 't1', seconds: 1800, endedAt: new Date(2026, 10, 18, 9, 0).getTime() },
            { taskId: 't2', seconds: 1500, endedAt: new Date(2026, 10, 19, 9, 30).getTime() },
        ];
        const resonance = window.computeFocusResonance(tasks, sessions);
        const morning = window.resonanceForGap({ start: 540, end: 600 }, tasks[0], resonance);
        return { resonance, morning };
    }""")
    assert result["resonance"]["ready"] is False
    assert result["resonance"]["overallBestWindowId"] is None
    assert result["morning"]["strong"] is False


def test_qualifying_morning_window_and_gap_matching(page, server):
    _boot_resonance(page, server)
    result = page.evaluate("""() => {
        const tasks = [
            { id: 'a1', category: 'arbeit', estimate: 30 },
            { id: 'a2', category: 'arbeit', estimate: 45 },
            { id: 'a3', category: 'arbeit', estimate: 60 },
        ];
        const sessions = [
            { taskId: 'a1', seconds: 1500, endedAt: new Date(2026, 10, 16, 8, 45).getTime() },
            { taskId: 'a2', seconds: 2400, endedAt: new Date(2026, 10, 17, 9, 15).getTime() },
            { taskId: 'a3', seconds: 3300, endedAt: new Date(2026, 10, 18, 10, 0).getTime() },
        ];
        const resonance = window.computeFocusResonance(tasks, sessions);
        const morningMatch = window.resonanceForGap({ start: 540, end: 600 }, tasks[0], resonance);
        const eveningMiss = window.resonanceForGap({ start: 1200, end: 1260 }, tasks[0], resonance);
        return { resonance, morningMatch, eveningMiss };
    }""")
    res = result["resonance"]
    assert res["ready"] is True
    assert res["overallBestWindowId"] == "morning"
    assert res["byCategory"]["arbeit"]["bestWindowId"] == "morning"
    assert res["byCategory"]["arbeit"]["bestWindowLabel"] == "Morgens"
    assert res["byCategory"]["arbeit"]["count"] == 3

    morning = result["morningMatch"]
    assert morning["strong"] is True
    assert morning["windowId"] == "morning"
    assert morning["reason"] == "Starkes Fokusfenster (Morgens)"
    assert morning["score"] > 0

    evening = result["eveningMiss"]
    assert evening["strong"] is False
    assert evening["windowId"] == "evening"
    assert evening["score"] == 0
    assert evening["reason"] == ""
