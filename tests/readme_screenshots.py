"""Erzeugt die Screenshots für die README aus der echten, laufenden App.

    cd tests
    python readme_screenshots.py

Startet windows/serve.ps1 auf Port 4392, stellt die Uhr fest auf Mittwoch,
18.11.2026, 10:15 (Europe/Berlin) und lädt einen erfundenen, neutralen
Datenstand: zwei Wochen erledigte Aufgaben mit Timer-Buchungen (damit das
Wochen-Wetter lernen kann), die laufende Woche mit Liegengebliebenem und
einem laufenden Fokus-Timer, festen Terminen (Mittagsgebet, Kinder
abholen), zwei Aufgaben mit Frist und einigen geparkten Ideen. Keine
persönlichen Daten.

Der Server läuft mit eingeschaltetem gemeinsamem Speicher in einem
temporären Ordner, die echte Datei unter %LOCALAPPDATA% bleibt unberührt.

Ergebnis: docs/user/assets/screenshots/*.png
"""
from __future__ import annotations

import datetime as dt
import json
import tempfile
from pathlib import Path
from zoneinfo import ZoneInfo

from playwright.sync_api import Page, sync_playwright

import conftest as c

PORT = 4392
BASE = f"http://127.0.0.1:{PORT}"
OUT = c.ROOT / "docs" / "user" / "assets" / "screenshots"
BERLIN = ZoneInfo("Europe/Berlin")
NOW = dt.datetime(2026, 11, 18, 10, 15, tzinfo=BERLIN)
TODAY = NOW.date()


def ms(day: dt.date, hour: int, minute: int = 0) -> int:
    return int(dt.datetime(day.year, day.month, day.day, hour, minute, tzinfo=BERLIN).timestamp() * 1000)


def iso_utc(epoch_ms: int) -> str:
    return dt.datetime.fromtimestamp(epoch_ms / 1000, dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")


HISTORY = [  # title, category, estimate (min), real factor
    ("Wochenbericht schreiben", "arbeit", 60, 1.4),
    ("Code-Review Login-Formular", "arbeit", 45, 1.3),
    ("Kapitel 4 lesen", "lernen", 30, 1.1),
    ("Wäsche und Bad", "haushalt", 45, 0.9),
    ("Rechnungen ablegen", "finanzen", 30, 1.2),
    ("Laufen im Park", "gesundheit", 40, 1.0),
    ("Skizzen fürs Poster", "kreativ", 60, 1.5),
    ("Einkaufsliste und Einkauf", "orga", 30, 1.1),
]


def demo_state() -> dict:
    tasks: list[dict] = []
    sessions: list[dict] = []

    def done_task(tid: str, day: dt.date, title: str, cat: str, est: int, factor: float, hour: int):
        seconds = int(est * 60 * factor)
        end = ms(day, hour) + seconds * 1000
        tasks.append(c.task(tid, day.isoformat(), title=title, category=cat, estimate=est,
                            done=True, completedAt=end, createdAt=ms(day, 7)))
        sessions.append({"id": f"s-{tid}", "taskId": tid, "date": day.isoformat(), "seconds": seconds,
                         "endedAt": iso_utc(end), "source": "timer", "note": "", "createdAt": end})

    # Two finished weeks: Mon 2.11. – Sun 15.11.
    start = dt.date(2026, 11, 2)
    for offset in range(14):
        day = start + dt.timedelta(days=offset)
        weekend = day.weekday() >= 5
        picks = [5, 3, 7] if weekend else [0, 1, 2 + offset % 3, 4 + offset % 4, offset % 2]
        for slot, pick in enumerate(picks):
            title, cat, est, factor = HISTORY[pick]
            done_task(f"h{offset}-{slot}", day, title, cat, est, factor, 8 + slot * 2)

    monday = dt.date(2026, 11, 16)
    tuesday = dt.date(2026, 11, 17)
    done_task("m1", monday, "Sprint-Planung", "arbeit", 60, 1.3, 9)
    done_task("m2", monday, "Vokabeln wiederholen", "lernen", 20, 1.0, 18)
    done_task("d1", tuesday, "Kundentermin vorbereiten", "arbeit", 45, 1.2, 9)
    done_task("d2", tuesday, "Yoga", "gesundheit", 45, 1.0, 19)
    tasks.extend([
        c.task("l1", monday.isoformat(), title="Steuerunterlagen sortieren", category="finanzen",
               estimate=90, deferrals=4, deadline="2026-11-27", createdAt=ms(dt.date(2026, 11, 5), 8)),
        c.task("k1", "2026-11-19", title="Reisepass-Antrag ausfüllen", category="verwaltung", estimate=75,
               deadline="2026-11-19", notes="Foto, alter Pass, Meldebescheinigung", createdAt=ms(monday, 8)),
        c.task("pick", TODAY.isoformat(), title="Kinder vom Karate abholen", category="familie",
               estimate=30, time="16:30", createdAt=ms(monday, 8)),
        c.task("l2", tuesday.isoformat(), title="Angebot an Kunden schicken", category="arbeit",
               estimate=60, priority="high", createdAt=ms(tuesday, 8)),
        c.task("l3", tuesday.isoformat(), title="Zahnarzttermin vereinbaren", category="gesundheit",
               estimate=15, createdAt=ms(tuesday, 8)),
        c.task("w1", TODAY.isoformat(), title="Team-Sync vorbereiten", category="arbeit", estimate=45,
               priority="high", createdAt=ms(TODAY, 7)),
        c.task("w2", TODAY.isoformat(), title="Kapitel 5 lesen", category="lernen", estimate=40,
               createdAt=ms(TODAY, 7)),
        c.task("w3", TODAY.isoformat(), title="Geburtstagsgeschenk für Mama", category="familie",
               estimate=30, notes="Buch oder Konzertkarten?", createdAt=ms(TODAY, 7)),
        c.task("f1", "2026-11-19", title="Präsentation überarbeiten", category="arbeit", estimate=150,
               createdAt=ms(TODAY, 7)),
        c.task("f2", "2026-11-19", title="Abendessen mit Freunden", category="soziales", estimate=120,
               createdAt=ms(TODAY, 7)),
        c.task("f3", "2026-11-20", title="Wochenrückblick und Planung", category="orga", estimate=30,
               createdAt=ms(TODAY, 7)),
        c.task("f4", "2026-11-21", title="Fenster putzen", category="haushalt", estimate=60,
               priority="low", createdAt=ms(TODAY, 7)),
        c.task("f5", "2026-11-22", title="Ausflug an den See", category="erholung", estimate=180,
               createdAt=ms(TODAY, 7)),
        c.task("r1", monday.isoformat(), title="Spaziergang", category="gesundheit", estimate=30,
               repeat={"frequency": "daily", "windowStart": "12:30", "windowEnd": "13:30", "occurrences": {
                   monday.isoformat(): {"done": True, "completedAt": ms(monday, 13), "spent": 0},
                   tuesday.isoformat(): {"done": True, "completedAt": ms(tuesday, 13), "spent": 0},
               }}, createdAt=ms(monday, 7)),
        c.task("pray", "2026-11-02", title="Mittagsgebet", category="glaube", estimate=20, time="13:00",
               repeat={"frequency": "daily", "interval": 1, "occurrences": {}}, createdAt=ms(start, 7)),
    ])
    # Wiederkehr-Gedächtnis: things done at a steady rhythm without ever being a series.
    for index, day in enumerate(["2026-06-03", "2026-07-15", "2026-08-26", "2026-10-07"]):
        tasks.append(c.task(f"hair{index}", day, title="Haare schneiden", category="privat",
                            estimate=45, done=True, completedAt=ms(dt.date.fromisoformat(day), 17),
                            createdAt=ms(dt.date.fromisoformat(day), 8)))
    for index, day in enumerate(["2026-08-01", "2026-08-29", "2026-09-26", "2026-10-24"]):
        tasks.append(c.task(f"plant{index}", day, title="Pflanzen düngen", category="haushalt",
                            estimate=20, done=True, completedAt=ms(dt.date.fromisoformat(day), 10),
                            createdAt=ms(dt.date.fromisoformat(day), 8)))
    tasks.append(c.task("echo", "2025-11-24", title="Kfz-Steuer prüfen", category="finanzen", estimate=30,
                        done=True, completedAt=ms(dt.date(2025, 11, 24), 18), createdAt=ms(dt.date(2025, 11, 20), 8)))
    ideas = [
        {"id": "i1", "title": "Hochbeet auf dem Balkon bauen", "category": "haushalt",
         "notes": "Lärchenholz? Erst im Frühjahr.", "createdAt": ms(dt.date(2026, 11, 16), 20)},
        {"id": "i2", "title": "Podcast über Gartenplanung anhören", "category": "lernen",
         "createdAt": ms(dt.date(2026, 11, 13), 21)},
        {"id": "i3", "title": "Familienausflug an den See im Frühling", "category": "reisen",
         "notes": "Picknick, Fahrräder", "createdAt": ms(dt.date(2026, 11, 9), 19)},
        {"id": "i4", "title": "Ablagesystem für Behördenpost", "createdAt": ms(dt.date(2026, 11, 4), 18)},
        {"id": "i5", "title": "Fotobuch vom Sommer gestalten", "category": "kreativ", "archived": True,
         "convertedTo": {"taskId": "f4", "day": "2026-11-21"}, "createdAt": ms(dt.date(2026, 10, 28), 18)},
    ]
    return c.make_state(tasks, sessions, ideas=ideas, focusTaskId="w1",
                        activeTimer={"taskId": "w1", "startedAt": ms(TODAY, 9, 52)})


def open_page(browser, width: int, height: int, scheme: str = "light", query: str = "?view=day") -> Page:
    ctx = browser.new_context(timezone_id="Europe/Berlin", locale="de-DE", color_scheme=scheme,
                              viewport={"width": width, "height": height}, device_scale_factor=2)
    page = ctx.new_page()
    page.clock.install(time=NOW)
    state = json.dumps(json.dumps(demo_state()))
    page.add_init_script(f"""
        localStorage.setItem({json.dumps(c.STORAGE_KEY)}, {state});
        localStorage.setItem('woche.backup.exportedAt.v1', String(Date.now()));
    """)
    page.goto(f"{BASE}/{query}")
    page.clock.run_for(1500)  # entrance animation + one timer tick
    return page


def optimize_png(path: Path) -> None:
    """Compress opaque/transparent UI screenshots lossy-safely (256-color FASTOCTREE, no dither)."""
    try:
        import io
        from PIL import Image
    except ImportError:
        return
    before = path.stat().st_size
    with Image.open(path) as img:
        has_alpha = False
        if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
            min_alpha, _ = img.convert("RGBA").getchannel("A").getextrema()
            has_alpha = min_alpha < 255
        base = img.convert("RGBA" if has_alpha else "RGB")
        quant = base.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
        buf = io.BytesIO()
        quant.save(buf, format="PNG", optimize=True, compress_level=9)
        data = buf.getvalue()
    if len(data) < before:
        path.write_bytes(data)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    proc = c.start_server(PORT, env={"WOCHE_SHARED_STATE": "on",
                                     "WOCHE_DATA_DIR": tempfile.mkdtemp(prefix="woche-screens-")})
    c.wait_health(BASE)
    try:
        with sync_playwright() as pw:
            kwargs = {} if c.CHANNEL == "chromium" else {"channel": c.CHANNEL}
            browser = pw.chromium.launch(**kwargs)

            page = open_page(browser, 1440, 1180)
            page.screenshot(path=OUT / "day-view.png")
            page.screenshot(path=OUT / "day-full.png", full_page=True)
            page.locator("#dayTriage").screenshot(path=OUT / "weichenstellung.png")
            page.locator("#dayDeadlines").screenshot(path=OUT / "kipppunkte.png")
            page.locator("#gapPilot").screenshot(path=OUT / "lueckenlotse.png")
            page.fill("#quickEntryDay", "Kita-Antrag bis fr 1h #verwaltung !")
            page.wait_for_timeout(100)
            page.locator("[data-quick-entry='day']").screenshot(path=OUT / "quick-entry.png")
            page.fill("#quickEntryDay", "")
            page.evaluate("openTaskDialog('l1')")
            page.wait_for_timeout(300)
            page.locator("#taskForm").screenshot(path=OUT / "task-dialog.png")
            page.fill("#taskTitle", "Steuerunterlagen sortieren und abheften")
            page.keyboard.press("Alt+KeyQ")
            page.wait_for_timeout(150)
            page.locator("#taskForm").screenshot(path=OUT / "dialog-schliessen.png")
            page.click("[data-close-guard='discard']")
            page.evaluate("openMoveDialog('w1')")
            page.wait_for_timeout(200)
            page.locator("#moveWeekGrid [data-move-day='2026-11-19']").focus()
            page.wait_for_timeout(200)
            page.locator("#moveDialog .move-dialog-card").screenshot(path=OUT / "sehendes-umplanen.png")
            page.click("#moveDialogClose")
            page.click("#dayTriageToggle")
            page.wait_for_timeout(300)
            page.locator("#dayTriage").screenshot(path=OUT / "weichenstellung-eingeklappt.png")
            page.click("#dayTriageToggle")
            page.click("#menuBtn")
            page.wait_for_timeout(300)
            page.locator("#dataMenu").screenshot(path=OUT / "datenmenue.png")
            page.context.close()

            page = open_page(browser, 1440, 1180)
            page.evaluate("state.activeTimer = null; renderAll();")  # the search is locked while a timer runs
            page.wait_for_timeout(1300)  # CSS transitions run in real time, not on the fake clock
            page.locator("#dayFocusPanel").screenshot(path=OUT / "fokus-auswahl-tag.png")
            page.fill("#dayFocusSearch", "ka")
            page.wait_for_timeout(200)
            page.locator("#dayFocusPanel").screenshot(path=OUT / "fokus-suche.png")
            page.fill("#dayFocusSearch", "#Gebe")
            page.wait_for_timeout(200)
            page.locator("#dayFocusPanel").screenshot(path=OUT / "kategorie-suche.png")
            page.fill("#dayFocusSearch", "")

            # Two tabs of the same browser: tab B changes the title while tab A edits it too.
            other = page.context.new_page()
            other.goto(f"{BASE}/?view=day")
            page.evaluate("openTaskDialog('l1')")
            page.wait_for_timeout(300)
            other.evaluate("() => { taskById('l1').title = 'Steuerunterlagen 2025 sortieren'; saveState(); }")
            page.wait_for_timeout(300)
            page.fill("#taskTitle", "Steuerunterlagen sortieren und abheften")
            page.click("#saveTaskBtn")
            page.wait_for_timeout(1300)  # the dialog's entrance runs in real time
            page.locator("#taskForm").screenshot(path=OUT / "konflikt-dialog.png")
            page.context.close()

            page = open_page(browser, 1440, 1180, query="?view=week")
            page.screenshot(path=OUT / "week-view.png")
            page.locator("#forecastPanel").screenshot(path=OUT / "forecast.png")
            page.locator("#rhythmPanel").screenshot(path=OUT / "rhythm-memory.png")
            page.context.close()

            page = open_page(browser, 1440, 1180, query="?view=calendar&cal=week")
            page.screenshot(path=OUT / "kalender-woche.png")
            page.context.close()

            page = open_page(browser, 1440, 1000, query="?view=ideas")
            page.evaluate("document.getElementById('ideasArchive').open = true")
            page.screenshot(path=OUT / "ideen.png", full_page=True)
            page.keyboard.press("1")  # in the Ideen view itself, I focuses the capture field instead
            page.keyboard.press("i")
            page.wait_for_timeout(300)
            page.fill("#ideaTitle", "Geburtstagsfeier für Lina planen #familie")
            page.locator("#ideaForm").screenshot(path=OUT / "idee-parken.png")
            page.context.close()

            page = open_page(browser, 1440, 1180, query="?view=review")
            page.screenshot(path=OUT / "review.png", full_page=True)
            page.context.close()

            page = open_page(browser, 1440, 1000, scheme="dark", query="?view=week")
            page.screenshot(path=OUT / "week-dark.png")
            page.context.close()

            for name, query in [("mobile-day.png", "?view=day"), ("mobile-week.png", "?view=week"),
                                ("mobile-ideen.png", "?view=ideas")]:
                page = open_page(browser, 390, 844, query=query)
                page.screenshot(path=OUT / name)
                page.context.close()

            browser.close()
    finally:
        c.stop_server(BASE, proc)
    for path in sorted(OUT.glob("*.png")):
        optimize_png(path)
        print(path.relative_to(c.ROOT))


if __name__ == "__main__":
    main()
