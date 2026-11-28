"""Reproducible browser benchmark; never opens the user's shared state.

Run before and after with the same machine/browser:
    python tests/performance_benchmark.py before
    python tests/performance_benchmark.py after
    python tests/performance_benchmark.py after --clock real

`--clock fixed` (default) freezes Date at NOW: reproducible, but Playwright's
fake Date makes every `new Date()` noticeably more expensive. `--clock real`
keeps the browser clock and opens the week of NOW via ?week=; use it to judge
Date-heavy code fairly.

The fixed current week exercises Monte Carlo, deadlines and live planning.
Results are observations, not CI timing thresholds. Heap values are retained
Chromium JS heap after an explicit GC, not total browser/process memory.
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import platform
import random
import statistics
from pathlib import Path
from zoneinfo import ZoneInfo

from playwright.sync_api import sync_playwright

import conftest as c

NOW = dt.datetime(2026, 11, 25, 10, 0, tzinfo=ZoneInfo("Europe/Berlin"))
OUT = Path(__file__).parent / "reports"


def year_of_data() -> dict:
    """365 historical days plus an active planning horizon, with fixed seed."""
    rng = random.Random(27112026)
    tasks, sessions = [], []
    categories = ["arbeit", "privat", "orga", "familie", "gesundheit", "lernen"]
    for offset in range(-365, 21):
        day = (NOW.date() + dt.timedelta(days=offset)).isoformat()
        for index in range(6):
            tid = f"bench-{offset}-{index}"
            done = offset < -2 or (offset < 0 and index % 3 != 0)
            estimate = rng.choice([15, 30, 45, 60])
            spent = rng.randint(10, 75) * 60 if done else 0
            tasks.append(c.task(
                tid, day, title=f"Vorhaben {offset}/{index}",
                category=categories[index], estimate=estimate, done=done,
                spent=spent, completedAt=int(NOW.timestamp() * 1000) if done else None,
                time="12:00" if index == 5 else None,
                deadline=(NOW.date() + dt.timedelta(days=offset + 2)).isoformat()
                if offset >= 0 and index == 0 else None,
                notes="Lokale Benchmark-Daten; keine Nutzerdaten.",
            ))
            if spent:
                sessions.append({"id": f"s-{tid}", "taskId": tid, "date": day,
                                 "seconds": spent, "endedAt": f"{day}T13:00:00Z",
                                 "source": "timer", "note": ""})
    tasks.append(c.task("bench-series", "2025-11-25", title="Täglicher Anker",
                        estimate=10, category="gesundheit", time="08:00",
                        repeat={"frequency": "daily", "interval": 1, "occurrences": {}}))
    return c.make_state(tasks, sessions)


MEASURE = """async () => {
    const sample = (fn, count = 31) => {
        for (let i = 0; i < 5; i++) fn();
        const values = [];
        for (let i = 0; i < count; i++) {
            const start = performance.now(); fn(); values.push(performance.now() - start);
        }
        values.sort((a, b) => a - b);
        return {medianMs: +values[Math.floor(count / 2)].toFixed(3),
                p95Ms: +values[Math.floor(count * .95)].toFixed(3), samples: count};
    };
    const metrics = {};
    for (const view of ['day', 'week', 'calendar', 'review', 'ideas']) {
        document.querySelector(`[data-view='${view}']`).click();
        await new Promise(requestAnimationFrame);
        metrics[view] = sample(() => renderAll());
    }
    // Switching views: hidden views may be drawn only when shown, so the
    // switch itself has to be measured, not only renderAll().
    const tab = (view) => document.querySelector(`[data-view='${view}']`).click();
    tab('day');
    metrics.switchDayWeekDay = sample(() => { tab('week'); tab('day'); });
    metrics.renderAll = sample(() => renderAll());
    const candidate = state.tasks.find(task => !task.done && task.day === '2026-11-25' && !task.time);
    state.focusTaskId = candidate.id;
    state.activeTimer = {taskId: candidate.id, startedAt: Date.now() - 300000};
    metrics.focus = sample(() => renderAll());
    state.activeTimer = null;
    renderAll();
    const input = {tasks: state.tasks, sessions: state.sessions,
                   todayKey: '2026-11-25', nowMinutes: 600};
    const context = buildPlanningContext(input);
    metrics.planningContext = sample(() => buildPlanningContext(input));
    metrics.calibration = sample(() => buildCalibration(state.tasks));
    metrics.capacity = sample(() => dailyCapacity(state.tasks, input.todayKey, state.sessions));
    metrics.forecast = sample(() => currentForecast());
    metrics.gapPilot = sample(() => gapPilotModel('2026-11-25', tasksInRange('2026-11-25', '2026-11-25').get('2026-11-25')));
    metrics.deadlines = sample(() => deadlineModel());
    metrics.reschedule = sample(() => evaluateWeekTargets(context, candidate, weekDays().map(isoDate)));
    if (typeof rhythmSuggestions === 'function') {
        // Wiederkehr-Gedächtnis: clustering of all completed tasks (uncached).
        metrics.rhythmMemory = sample(() => rhythmSuggestions({tasks: state.tasks, sessions: state.sessions, todayKey: '2026-11-25'}));
    }
    metrics.merge = sample(() => mergeStates(state, state, state), 15);
    metrics.localSave = sample(() => saveState({push: false}), 15);
    // The 4-second poll asks "does this tab hold unsent data?" when the server
    // answers 304. Canonical check (sorted keys, both sides) vs. plain text.
    const sync = await import('/js/sync-merge.js');
    const base = JSON.parse(JSON.stringify(sync.sharedDocument(state)));
    const baseRaw = JSON.stringify(sync.sharedDocument(state));
    metrics.pollCanonicalCompare = sample(() => sync.sharedFingerprint(state) !== sync.sharedFingerprint(base), 15);
    metrics.pollTextCompare = sample(() => JSON.stringify(sync.sharedDocument(state)) !== baseRaw, 15);
    metrics.stampUnchanged = sample(() => sync.stampChanges(state, base, Date.now()), 15);
    return {metrics, tasks: state.tasks.length, sessions: state.sessions.length,
            forecastStatus: currentForecast().forecast.status,
            domNodes: document.getElementsByTagName('*').length,
            storageBytes: new TextEncoder().encode(localStorage.getItem('woche.tracker.v1')).length};
}"""


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("label", choices=["before", "after"])
    parser.add_argument("--output", type=Path)
    parser.add_argument("--clock", choices=["fixed", "real"], default="fixed")
    args = parser.parse_args()
    data = year_of_data()
    raw = json.dumps(data, ensure_ascii=False, sort_keys=True)
    proc = c.start_server(c.PORT)
    try:
        c.wait_health(c.BASE)
        with sync_playwright() as pw:
            kwargs = {} if c.CHANNEL == "chromium" else {"channel": c.CHANNEL}
            browser = pw.chromium.launch(**kwargs)
            errors, startup, first_paint = [], [], []
            result = {}
            for run in range(7):
                context = browser.new_context(viewport={"width": 1440, "height": 1000},
                                               timezone_id="Europe/Berlin", locale="de-DE",
                                               reduced_motion="reduce")
                context.add_init_script(
                    f"localStorage.setItem({json.dumps(c.STORAGE_KEY)}, {json.dumps(raw)});"
                    "localStorage.setItem('woche.view.v1', 'day');")
                page = context.new_page()
                page.on("pageerror", lambda error: errors.append(str(error)))
                if args.clock == "fixed":
                    page.clock.set_fixed_time(NOW)
                page.goto(f"{c.BASE}/?week=2026-11-25&view=day")
                page.wait_for_function("typeof window.renderAll === 'function'")
                startup.append(page.evaluate("performance.now()"))
                page.wait_for_timeout(100)
                first_paint.append(page.evaluate("performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null"))
                if run == 6:
                    result = page.evaluate(MEASURE)
                    session = context.new_cdp_session(page)
                    session.send("HeapProfiler.collectGarbage")
                    result["heap"] = session.send("Runtime.getHeapUsage")
                    result["browser"] = browser.version
                context.close()
            browser.close()
        def summary(values):
            values = sorted(value for value in values if value is not None)
            return {"medianMs": round(statistics.median(values), 3),
                    "minMs": round(min(values), 3), "maxMs": round(max(values), 3),
                    "samples": len(values)} if values else None
        result.update(label=args.label, clock=args.clock, fixedTime=NOW.isoformat() if args.clock == "fixed" else None, fixtureSha256=hashlib.sha256(raw.encode()).hexdigest(),
                      platform=platform.platform(), initialLoad=summary(startup), firstContentfulPaint=summary(first_paint),
                      errors=errors, methodology="7 fresh browser contexts; 5 warmups + 31 measured renders; no CPU throttle; fixed Date, real Performance clock")
        suffix = "" if args.clock == "fixed" else f"-{args.clock}"
        output = args.output or OUT / f"performance-{args.label}{suffix}.json"
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding="utf-8")
        print(json.dumps(result, indent=2, ensure_ascii=False))
        if errors:
            raise RuntimeError("Browser errors occurred; see report")
    finally:
        c.stop_server(c.BASE, proc)


if __name__ == "__main__":
    main()
