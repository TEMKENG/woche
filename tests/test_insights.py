"""Wochen-Wetter: persönlicher Zeitfaktor, Kapazität und Prognose.

Die reinen Funktionen aus insights.js werden über die window-Hooks im
Browser aufgerufen; die Oberfläche wird mit fester Uhrzeit geprüft.
"""
from datetime import datetime
from zoneinfo import ZoneInfo

from conftest import make_state, open_app, show_view, stored, task

BERLIN = ZoneInfo("Europe/Berlin")
MON = "2026-11-09"
WED = "2026-11-11"
THU = "2026-11-12"
NOW = "2026-11-11T10:00:00"
HISTORY_DAYS = ["2026-10-26", "2026-10-27", "2026-10-28", "2026-10-29", "2026-10-30", "2026-11-02"]


def at(page, iso: str = NOW):
    page.clock.install(time=datetime.fromisoformat(iso).replace(tzinfo=BERLIN))


def history(ratio_seconds: int = 5400, category: str = "arbeit") -> list[dict]:
    """Sechs erledigte, gemessene Aufgaben: Schätzung 60 Min, Ist 90 Min (×1,5)."""
    return [task(f"h{i}", day, category=category, estimate=60, spent=ratio_seconds,
                 done=True, completedAt=1_762_000_000_000)
            for i, day in enumerate(HISTORY_DAYS)]


def week_days() -> list[str]:
    return ["2026-11-09", "2026-11-10", "2026-11-11", "2026-11-12",
            "2026-11-13", "2026-11-14", "2026-11-15"]


# --- reine Funktionen -------------------------------------------------------

def test_calibration_ignores_untimed_and_needs_minimum(page):
    open_app(page)
    result = page.evaluate("""() => {
        const t = (id, spent, extra = {}) => ({ id, day: '2026-11-02', category: 'arbeit',
            estimate: 30, spent, done: true, repeat: null, ...extra });
        const few = buildCalibration([t('a', 2700), t('b', 2700), t('c', 0), t('d', 2700), t('e', 30)]);
        const enough = buildCalibration([t('a', 2700), t('b', 2700), t('c', 1800), t('d', 3600), t('e', 900),
            t('f', 1800, { done: false })]);
        return { few: [few.ready, few.sampleCount], enough: [enough.ready, enough.sampleCount,
            enough.globalFactor, enough.categories.arbeit.factor] };
    }""")
    assert result["few"] == [False, 3]          # spent 0 und < 60 s zählen nicht
    assert result["enough"] == [True, 5, 1.5, 1.5]


def test_calibration_counts_series_and_clamps_outliers(page):
    open_app(page)
    result = page.evaluate("""() => {
        const series = { id: 's', day: '2026-11-01', category: 'gesundheit', estimate: 10, spent: 0, done: false,
            repeat: { frequency: 'daily', windowStart: '06:00', windowEnd: '08:00', occurrences: {
                '2026-11-01': { done: true, spent: 600 }, '2026-11-02': { done: true, spent: 1200 },
                '2026-11-03': { done: false, spent: 300 } } } };
        const outlier = { id: 'o', day: '2026-11-02', category: 'gesundheit', estimate: 1, spent: 36000,
            done: true, repeat: null };
        const c = buildCalibration([series, outlier]);
        return c.samples.byCategory.gesundheit.slice().sort((a, b) => a - b);
    }""")
    assert result == [1, 2, 5]


def test_daily_capacity_uses_good_days_before_today(page):
    open_app(page)
    result = page.evaluate("""(days) => {
        const tasks = days.map((day, i) => ({ id: 'c' + i, day, category: 'arbeit', estimate: 60,
            spent: (i + 1) * 1800, done: true, repeat: null }));
        tasks.push({ id: 'today', day: '2026-11-11', category: 'arbeit', estimate: 600, spent: 36000,
            done: true, repeat: null });
        tasks.push({ id: 'untimed', day: '2026-11-03', category: 'arbeit', estimate: 45, spent: 0,
            done: true, repeat: null });
        return {
            short: dailyCapacity(tasks.slice(0, 3), '2026-11-11'),
            full: dailyCapacity(tasks, '2026-11-11'),
        };
    }""", HISTORY_DAYS)
    assert result["short"] is None
    # Tage: 1800…10800 s plus 2700 s (ungemessen = Schätzung); heute zählt nicht.
    assert result["full"]["days"] == 7
    assert result["full"]["seconds"] == 8100


def test_forecast_is_deterministic_and_flags_overbooked_day(page):
    open_app(page)
    result = page.evaluate("""(days) => {
        const done = (i, spent) => ({ id: 'h' + i, day: '2026-11-0' + (i + 1), category: 'arbeit',
            estimate: 60, spent, done: true, repeat: null });
        const calibration = buildCalibration([done(0, 3600), done(1, 5400), done(2, 7200), done(3, 5400), done(4, 3600)]);
        const capacity = { seconds: 5 * 3600 };
        const open = (id, estimate) => ({ id, category: 'arbeit', estimate, spent: 0 });
        const openByDay = { '2026-11-11': [open('a', 60)], '2026-11-12': [open('b', 240), open('c', 240)] };
        const input = { days, openByDay, todayKey: '2026-11-11', calibration, capacity };
        const first = forecastWeek(input);
        const second = forecastWeek(input);
        return { same: JSON.stringify(first) === JSON.stringify(second), status: first.status,
            states: first.days.map((d) => d.state), probability: first.probability, weather: first.weather };
    }""", week_days())
    assert result["same"]
    assert result["status"] == "ready"
    assert result["states"] == ["past", "past", "ok", "over", "free", "free", "free"]
    assert result["probability"] == 1
    assert result["weather"] == "clear"


def test_forecast_states_without_data(page):
    open_app(page)
    result = page.evaluate("""(days) => {
        const calibration = buildCalibration([]);
        const openByDay = { '2026-11-12': [{ id: 'x', category: 'arbeit', estimate: 30, spent: 0 }] };
        return {
            learning: forecastWeek({ days, openByDay, todayKey: '2026-11-11', calibration, capacity: null }).status,
            empty: forecastWeek({ days, openByDay: {}, todayKey: '2026-11-11', calibration, capacity: null }).status,
            past: forecastWeek({ days, openByDay, todayKey: '2026-11-20', calibration, capacity: null }).status,
        };
    }""", week_days())
    assert result == {"learning": "learning", "empty": "empty", "past": "past"}


# --- Oberfläche ------------------------------------------------------------

def test_forecast_panel_learns_first(page):
    at(page)
    open_app(page, make_state([task("a", THU, title="Neu")]), query=f"?view=week&week={MON}")
    assert page.text_content("#forecastTitle") == "Prognose lernt noch."
    assert "0 / 5" in page.text_content("#forecastFactors")
    assert page.get_attribute("#forecastPanel", "data-weather") == "learning"


def test_forecast_panel_shows_weather_and_overbooked_day(page):
    at(page)
    tasks = history() + [
        task("w1", WED, title="Kurz", estimate=30),
        task("t1", THU, title="Lang 1", estimate=60),
        task("t2", THU, title="Lang 2", estimate=60),
        task("t3", THU, title="Lang 3", estimate=60),
    ]
    open_app(page, make_state(tasks), query=f"?view=week&week={MON}")
    assert page.text_content("#forecastTitle") == "Heiter – über 95 %."
    assert page.text_content("#forecastText").startswith("Über 95 % Chance")
    assert page.get_attribute("#forecastPanel", "data-weather") == "clear"
    assert page.get_attribute(f"[data-forecast-day='{WED}']", "data-state") == "ok"
    assert page.get_attribute(f"[data-forecast-day='{THU}']", "data-state") == "over"
    assert "Donnerstag ist überbucht" in page.text_content("#forecastText")
    assert "×1,5" in page.text_content("#forecastFactors")
    assert not page.errors


def test_forecast_turns_stormy_when_week_is_overloaded(page):
    at(page)
    heavy = [task(f"x{i}", WED, estimate=240) for i in range(6)]
    open_app(page, make_state(history() + heavy), query=f"?view=week&week={MON}")
    assert page.get_attribute("#forecastPanel", "data-weather") == "storm"
    assert page.text_content("#forecastTitle") == "Stürmisch – unter 5 %."


def test_estimate_hint_in_task_dialog(page):
    at(page)
    open_app(page, make_state(history()), query=f"?view=week&week={MON}")
    page.keyboard.press("n")
    page.locator("#taskDialog").wait_for(state="visible")
    page.select_option("#taskCategory", "arbeit")
    page.select_option("#taskEstimate", "30")
    hint = page.locator("#estimateHint")
    assert hint.is_visible()
    assert "Arbeit: Du brauchst meist ×1,5" in hint.text_content()
    assert "45 Min" in hint.text_content()
    page.select_option("#taskEstimate", "custom")
    page.fill("#taskEstimateCustom", "40")
    assert "1 Std" in hint.text_content()
    page.select_option("#taskCategory", "lernen")   # keine eigene Stichprobe -> Gesamtfaktor
    assert hint.text_content().startswith("Du brauchst meist ×1,5")


def test_estimate_hint_hidden_without_history(page):
    at(page)
    open_app(page, make_state([]), query=f"?view=week&week={MON}")
    page.keyboard.press("n")
    page.locator("#taskDialog").wait_for(state="visible")
    assert page.locator("#estimateHint").is_hidden()


def test_carry_over_leftovers_with_undo(page):
    at(page)
    evil = '<img src=x onerror="window.__xss=1">'
    tasks = [task("old", MON, title=evil), task("today", WED, title="Heute"),
             task("doneOld", MON, done=True, completedAt=1_762_700_000_000)]
    open_app(page, make_state(tasks), query=f"?view=week&week={MON}")
    leftover = page.locator("#forecastLeftover")
    assert leftover.is_visible()
    assert "1 Aufgabe von vergangenen Tagen" in leftover.text_content()
    assert page.locator("#forecastPanel img").count() == 0
    page.click("#forecastCarryBtn")
    days = {t["id"]: t["day"] for t in stored(page)["tasks"]}
    assert days == {"old": WED, "today": WED, "doneOld": MON}
    assert leftover.is_hidden()
    page.locator("#toast .toast-action").click()
    assert {t["id"]: t["day"] for t in stored(page)["tasks"]}["old"] == MON
    assert not page.evaluate("window.__xss === 1")


def test_leftovers_only_offered_in_current_week(page):
    at(page)
    open_app(page, make_state([task("old", MON)]), query="?view=week&week=2026-11-16")
    assert page.locator("#forecastLeftover").is_hidden()
    show_view(page, "review")
    show_view(page, "week")
    assert page.text_content("#forecastTitle") == "Freie Bahn."
