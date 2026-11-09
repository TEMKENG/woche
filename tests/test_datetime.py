"""Datums- und Zeitlogik aus app.js, direkt im Browser ausgewertet (Europe/Berlin)."""
import pytest

from conftest import open_app


@pytest.fixture()
def app(page):
    return open_app(page)


@pytest.mark.parametrize("day, week", [
    ("2026-12-28", 53),  # 2026 hat 53 ISO-Wochen
    ("2027-01-01", 53),  # Freitag gehört noch zu KW 53/2026
    ("2027-01-03", 53),
    ("2027-01-04", 1),
    ("2024-12-30", 1),   # Montag gehört schon zu KW 1/2025
    ("2021-01-03", 53),
    ("2026-11-09", 46),
])
def test_iso_week(app, day, week):
    assert app.evaluate(f"getISOWeek(parseISODate('{day}'))") == week


@pytest.mark.parametrize("day, monday", [
    ("2026-03-29", "2026-03-23"),  # Sonntag der Sommerzeit-Umstellung
    ("2026-10-25", "2026-10-19"),  # Sonntag der Winterzeit-Umstellung
    ("2026-11-09", "2026-11-09"),
    ("2027-01-03", "2026-12-28"),
])
def test_start_of_week(app, day, monday):
    assert app.evaluate(f"isoDate(startOfWeek(parseISODate('{day}')))") == monday


def test_add_days_over_dst(app):
    days = app.evaluate("[1,2,3].map(n => isoDate(addDays(parseISODate('2026-03-28'), n)))")
    assert days == ["2026-03-29", "2026-03-30", "2026-03-31"]
    days = app.evaluate("[1,2].map(n => isoDate(addDays(parseISODate('2026-10-24'), n)))")
    assert days == ["2026-10-25", "2026-10-26"]


def test_week_days_over_dst_are_seven_distinct(app):
    days = app.evaluate("weekDays(parseISODate('2026-03-25')).map(isoDate)")
    assert days == [f"2026-03-{d}" for d in range(23, 30)]


def test_days_between_over_dst(app):
    assert app.evaluate("daysBetween(parseISODate('2026-03-30'), parseISODate('2026-03-29'))") == 1


@pytest.mark.parametrize("value, ok", [
    ("2026-02-30", False), ("2028-02-29", True), ("2027-02-29", False),
    ("2026-1-05", False), ("", False), ("2026-12-31", True),
])
def test_is_iso_date(app, value, ok):
    assert app.evaluate(f"isISODate('{value}')") is ok


def test_week_range_across_year(app):
    assert app.evaluate("formatWeekRange(parseISODate('2026-12-28'))") == "28. Dez 2026 – 3. Jan 2027"


@pytest.mark.parametrize("seconds, text", [
    (0, "0 Min"), (29, "0 Min"), (59 * 60, "59 Min"), (3599, "1 Std"),
    (90 * 60, "1 Std 30"), (-5, "0 Min"),
])
def test_format_duration(app, seconds, text):
    assert app.evaluate(f"formatDuration({seconds})") == text
