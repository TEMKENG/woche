"""Tagesband mit Passform-Echo: reine Segmentberechnung (window.buildDayBand)
und optionale DOM-Prüfung auf Passform-Echo in der Tagesansicht.
"""
from __future__ import annotations

import pytest


def _wait_for_day_band(page, server: str) -> None:
    page.goto(server, wait_until="domcontentloaded")
    page.wait_for_function("() => typeof window.buildDayBand === 'function'")


def test_day_band_segments_order_width_and_now_pct(page, server):
    _wait_for_day_band(page, server)
    band = page.evaluate(
        """() => window.buildDayBand({
            frame: { start: '08:00', end: '18:00' },
            now: 600,
            blocks: [
                { start: 540, end: 660, title: 'Morning block' },
                { start: 780, end: 840, title: 'Meeting' },
                { start: 810, end: 900, title: 'Overlap' },
            ],
        })"""
    )

    assert band["frameStart"] == 480
    assert band["frameEnd"] == 1080
    assert band["totalMinutes"] == 600
    assert band["nowPct"] == pytest.approx(20.0, abs=1e-6)

    segments = band["segments"]
    assert [s["kind"] for s in segments] == ["past", "busy", "free", "busy", "free"]
    assert [(s["start"], s["end"]) for s in segments] == [
        (480, 600),
        (600, 660),
        (660, 780),
        (780, 900),
        (900, 1080),
    ]
    assert sum(s["widthPct"] for s in segments) == pytest.approx(100.0, abs=1e-6)
    assert segments[1]["title"] == "Morning block"
    assert segments[2]["label"] == "11:00–13:00"


def test_day_band_now_pct_clamped_and_null(page, server):
    _wait_for_day_band(page, server)
    before = page.evaluate(
        """() => window.buildDayBand({
            frame: { start: '08:00', end: '12:00' },
            now: 300,
        })"""
    )
    assert before["nowPct"] == 0
    assert [s["kind"] for s in before["segments"]] == ["free"]

    after = page.evaluate(
        """() => window.buildDayBand({
            frame: { start: '08:00', end: '12:00' },
            now: 900,
        })"""
    )
    assert after["nowPct"] == 100
    assert [s["kind"] for s in after["segments"]] == ["past"]

    future = page.evaluate(
        """() => window.buildDayBand({
            frame: { start: '08:00', end: '12:00' },
            now: null,
        })"""
    )
    assert future["nowPct"] is None
    assert [s["kind"] for s in future["segments"]] == ["free"]


def test_day_band_fitting_tasks_and_best_fit(page, server):
    _wait_for_day_band(page, server)
    band = page.evaluate(
        """() => window.buildDayBand({
            frame: { start: '09:00', end: '12:00' },
            blocks: [{ start: 600, end: 660, title: 'Fix' }],
            tasks: [
                { id: 'short', title: 'Quick mail', estimate: 15 },
                { id: 'best', title: 'Exact fit', estimate: 55 },
                { id: 'huge', title: 'Too big', estimate: 90 },
                { id: 'fixed', title: 'Scheduled', estimate: 20, time: '09:30' },
                { id: 'done', title: 'Done', estimate: 20, done: true },
                { id: 'skip', title: 'Excluded', estimate: 50 },
            ],
            exclude: ['skip'],
        })"""
    )

    first_gap = band["segments"][0]
    assert first_gap["kind"] == "free"
    assert first_gap["minutes"] == 60
    assert first_gap["fittingTaskIds"] == ["best", "short"]
    assert first_gap["bestFitId"] == "best"

    busy_seg = band["segments"][1]
    assert busy_seg["kind"] == "busy"
    assert busy_seg["fittingTaskIds"] == []
    assert busy_seg["bestFitId"] is None


def test_day_band_passform_echo_toggle_if_wired(page, server):
    _wait_for_day_band(page, server)
    gap = page.locator(".day-band-gap").first
    if gap.count() == 0:
        pytest.skip("Day-band DOM wiring not yet present")

    gap.click()
    assert page.locator(".day-task.is-gap-fit, .day-task.is-gap-dim").count() > 0
    gap.click()
    assert page.locator(".day-task.is-gap-fit, .day-task.is-gap-dim").count() == 0
