"""Audit-Lauf: axe-core, Performance mit einem Jahr Daten, Screenshots.

Aufruf:  python tests/audit.py
Ergebnis: tests/reports/axe.json, perf.json, screenshots/*.png
"""
from __future__ import annotations

import json
import random
import sys
from pathlib import Path

from axe_playwright_python.sync_playwright import Axe
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).parent))
import conftest as c  # noqa: E402

OUT = Path(__file__).parent / "reports"
SHOTS = OUT / "screenshots"


def year_of_data(seed: int = 7) -> dict:
    rng = random.Random(seed)
    cats = ["arbeit", "familie", "privat", "soziales", "haushalt", "finanzen", "orga",
            "gesundheit", "erholung", "lernen", "kreativ", "sonstiges",
            "reisen", "glaube", "verwaltung"]
    tasks, sessions = [], []
    import datetime as dt
    start = dt.date(2025, 11, 10)
    for d in range(364):
        day = (start + dt.timedelta(days=d)).isoformat()
        for i in range(rng.randint(3, 8)):
            tid = f"t{d}-{i}"
            done = rng.random() < 0.7
            spent = rng.randint(5, 90) * 60 if done else 0
            tasks.append(c.task(tid, day, title=f"Aufgabe {d}/{i} – {rng.choice(cats)}",
                                category=rng.choice(cats), estimate=rng.choice([15, 30, 45, 60, 90]),
                                priority=rng.choice(["high", "normal", "low"]), done=done,
                                spent=spent, completedAt=1_700_000_000_000 + d * 86_400_000 if done else None,
                                notes="Notiz " * rng.randint(0, 10)))
            if spent:
                sessions.append({"id": f"s-{tid}", "taskId": tid, "date": day, "seconds": spent,
                                 "endedAt": f"{day}T12:00:00Z"})
    return c.make_state(tasks, sessions)


def main() -> None:
    OUT.mkdir(exist_ok=True)
    SHOTS.mkdir(exist_ok=True)
    proc = c.start_server(c.PORT)
    c.wait_health(c.BASE)
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel=c.CHANNEL)
            axe = Axe()

            # 1) Screenshots mit Beispielwoche
            for name, vp in {"desktop": (1440, 1000), "handy": (390, 844)}.items():
                ctx = browser.new_context(viewport={"width": vp[0], "height": vp[1]},
                                          device_scale_factor=1, timezone_id="Europe/Berlin", locale="de-DE")
                pg = ctx.new_page()
                c.open_app(pg)
                pg.screenshot(path=str(SHOTS / f"{name}-start.png"))
                for view in ("day", "week", "review"):
                    c.show_view(pg, view)
                    pg.wait_for_timeout(600)
                    pg.screenshot(path=str(SHOTS / f"{name}-{view}.png"), full_page=True)
                ctx.close()

            # 2) axe-core pro Ansicht
            ctx = browser.new_context(viewport={"width": 1440, "height": 1000})
            pg = ctx.new_page()
            c.open_app(pg)
            axe_report = {}
            for view in ("day", "week", "review"):
                c.show_view(pg, view)
                res = axe.run(pg).response
                axe_report[view] = [{"id": v["id"], "impact": v["impact"], "help": v["help"],
                                     "nodes": len(v["nodes"]),
                                     "beispiel": v["nodes"][0]["target"] if v["nodes"] else None}
                                    for v in res["violations"]]
            c.show_view(pg, "week")
            pg.evaluate("openTaskDialog(state.tasks[0].id)")
            pg.wait_for_timeout(300)
            res = axe.run(pg).response
            axe_report["dialog"] = [{"id": v["id"], "impact": v["impact"], "help": v["help"],
                                     "nodes": len(v["nodes"])} for v in res["violations"]]
            ctx.close()
            (OUT / "axe.json").write_text(json.dumps(axe_report, ensure_ascii=False, indent=2), encoding="utf-8")

            # 3) Performance mit einem Jahr Daten
            data = year_of_data()
            raw = json.dumps(data)
            ctx = browser.new_context(viewport={"width": 1440, "height": 1000})
            pg = ctx.new_page()
            c.open_app(pg, raw=raw, query="?week=2026-11-02")
            c.show_view(pg, "week")
            perf = pg.evaluate("""() => {
                const t = [];
                for (let i = 0; i < 10; i++) { const a = performance.now(); renderAll(); t.push(performance.now() - a); }
                const shown = weekDays().map(isoDate); const id = (state.tasks.find(task => !task.repeat && shown.includes(task.day)) || state.tasks[0]).id;
                const s = performance.now(); setTaskDone(taskById(id), !taskById(id).done); const toggle = performance.now() - s;
                const s2 = performance.now(); saveState(); const save = performance.now() - s2;
                t.sort((a, b) => a - b);
                return { tasks: state.tasks.length, sessions: state.sessions.length,
                         renderAllMedianMs: +t[5].toFixed(1), renderAllMaxMs: +t[9].toFixed(1),
                         toggleDoneMs: +toggle.toFixed(1), saveStateMs: +save.toFixed(1),
                         storageKB: Math.round(localStorage.getItem('woche.tracker.v1').length / 1024),
                         domNodes: document.getElementsByTagName('*').length };
            }""")
            ctx.close()
            (OUT / "perf.json").write_text(json.dumps(perf, indent=2), encoding="utf-8")
            print(json.dumps({"axe": {k: [(v["id"], v["impact"], v["nodes"]) for v in vs]
                                      for k, vs in axe_report.items()}, "perf": perf},
                             ensure_ascii=False, indent=1))
            browser.close()
    finally:
        c.stop_server(c.BASE, proc)


if __name__ == "__main__":
    main()
