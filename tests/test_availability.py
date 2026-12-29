"""Verfügbarkeits-Layer: Kalender-Profile (Wochentags-Rahmen) & Abwesenheiten.

Testet normalizeAvailabilityProfile, resolveDayAvailability sowie das
Speichern/Laden über localStorage (saveAvailabilityProfile / loadAvailabilityProfile).
"""
from __future__ import annotations


def _boot(page, server) -> None:
    page.goto(server, wait_until="domcontentloaded")
    page.wait_for_function("() => typeof window.resolveDayAvailability === 'function'")


def test_normalize_availability_profile(page, server):
    _boot(page, server)
    result = page.evaluate("""() => window.normalizeAvailabilityProfile({
        weekdays: {
            "0": { start: "10:00", end: "18:00" },
            "6": { start: "09:30", end: "17:00" },
            "3": null,
            "7": { start: "08:00", end: "12:00" },
            "1": { start: "20:00", end: "08:00" },
        },
        absences: [
            { id: "  vac-1  ", label: "  Sommerurlaub   Süd  ", start: "2026-08-01", end: "2026-08-14" },
            { id: "rev", label: "Ungültig", start: "2026-08-20", end: "2026-08-10" },
            { id: "bad-date", label: "Falsch", start: "2026-02-30", end: "2026-03-01" },
            { label: "", start: "2026-12-24", end: "2026-12-26" },
        ],
    })""")

    assert result["weekdays"] == {
        "0": {"start": "10:00", "end": "18:00"},
        "1": {"start": "07:00", "end": "22:00"},
        "6": {"start": "09:30", "end": "17:00"},
    }
    assert len(result["absences"]) == 2
    assert result["absences"][0] == {
        "id": "vac-1",
        "label": "Sommerurlaub Süd",
        "start": "2026-08-01",
        "end": "2026-08-14",
        "unavailable": True,
    }
    assert result["absences"][1]["start"] == "2026-12-24"
    assert result["absences"][1]["end"] == "2026-12-26"
    assert result["absences"][1]["label"] == ""
    assert result["absences"][1]["unavailable"] is True
    assert result["absences"][1]["id"]


def test_resolve_day_availability_default_weekday_and_absence(page, server):
    _boot(page, server)
    results = page.evaluate("""() => {
        const profile = {
            weekdays: {
                "6": { start: "10:00", end: "16:00" },
                "0": { start: "11:00", end: "15:00" },
            },
            absences: [
                { id: "vac", label: "Urlaub", start: "2026-11-20", end: "2026-11-22", unavailable: true },
                { id: "nolabel", label: "", start: "2026-11-25", end: "2026-11-25", unavailable: true },
            ],
        };
        return {
            wedDefault: window.resolveDayAvailability("2026-11-18", profile),
            satCustom: window.resolveDayAvailability("2026-11-21", profile),
            satOutside: window.resolveDayAvailability("2026-11-14", profile),
            sunCustom: window.resolveDayAvailability("2026-11-15", profile),
            vacStart: window.resolveDayAvailability("2026-11-20", profile),
            vacEnd: window.resolveDayAvailability("2026-11-22", profile),
            vacNoLabel: window.resolveDayAvailability("2026-11-25", profile),
            customFallback: window.resolveDayAvailability("2026-11-18", { weekdays: {}, absences: [] }, { start: "08:00", end: "19:00" }),
        };
    }""")

    # Default weekday frame
    assert results["wedDefault"] == {
        "start": "07:00",
        "end": "22:00",
        "unavailable": False,
        "label": None,
        "source": "default",
    }
    # Custom weekend frames
    assert results["satOutside"] == {
        "start": "10:00",
        "end": "16:00",
        "unavailable": False,
        "label": None,
        "source": "weekday",
    }
    assert results["sunCustom"] == {
        "start": "11:00",
        "end": "15:00",
        "unavailable": False,
        "label": None,
        "source": "weekday",
    }
    # Inclusive absence overrides weekday override
    for key in ("satCustom", "vacStart", "vacEnd"):
        assert results[key] == {
            "start": None,
            "end": None,
            "unavailable": True,
            "label": "Urlaub",
            "source": "absence",
        }
    assert results["vacNoLabel"]["label"] == "Abwesend"
    assert results["vacNoLabel"]["unavailable"] is True
    assert results["vacNoLabel"]["source"] == "absence"
    # Custom fallback frame
    assert results["customFallback"] == {
        "start": "08:00",
        "end": "19:00",
        "unavailable": False,
        "label": None,
        "source": "default",
    }


def test_save_and_load_availability_profile_round_trip(page, server):
    _boot(page, server)
    data = page.evaluate("""() => {
        window.localStorage.removeItem("woche.availability.v1");
        const initial = window.loadAvailabilityProfile();
        const saved = window.saveAvailabilityProfile({
            weekdays: { "6": { start: "09:00", end: "14:00" } },
            absences: [{ id: "trip", label: "Reise", start: "2026-12-01", end: "2026-12-03" }],
        });
        const loaded = window.loadAvailabilityProfile();
        const rawStored = JSON.parse(window.localStorage.getItem("woche.availability.v1"));
        return { initial, saved, loaded, rawStored };
    }""")

    assert data["initial"] == {"weekdays": {}, "absences": []}
    expected = {
        "weekdays": {"6": {"start": "09:00", "end": "14:00"}},
        "absences": [
            {
                "id": "trip",
                "label": "Reise",
                "start": "2026-12-01",
                "end": "2026-12-03",
                "unavailable": True,
            }
        ],
    }
    assert data["saved"] == expected
    assert data["loaded"] == expected
    assert data["rawStored"] == expected
