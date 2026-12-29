"""Tests for the read-only RFC 5545 ICS parser & blocker storage (`js/ics-bridge.js`)."""
from __future__ import annotations


def test_ics_parsing_and_day_expansion(page, server):
    """Verify line unfolding, timed/DURATION/all-day/UTC events, and weekly RRULE."""
    page.goto(server)
    page.wait_for_function("() => typeof window.parseIcs === 'function'")

    result = page.evaluate("""() => {
      const sample = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "BEGIN:VEVENT",
        "UID:timed-1",
        "SUMMARY:Team\\, Sync & ",
        " Planung\\; Q4\\\\End\\\\nDetail",
        "DTSTART:20261130T090000",
        "DTEND:20261130T103000",
        "END:VEVENT",
        "BEGIN:VEVENT",
        "UID:dur-1",
        "SUMMARY:Workshop",
        "DTSTART;TZID=Europe/Berlin:20261130T140000",
        "DURATION:PT1H15M",
        "END:VEVENT",
        "BEGIN:VEVENT",
        "UID:allday-1",
        "SUMMARY:Urlaub",
        "DTSTART;VALUE=DATE:20261201",
        "DTEND;VALUE=DATE:20261202",
        "END:VEVENT",
        "BEGIN:VEVENT",
        "UID:utc-1",
        "SUMMARY:Global Call",
        "DTSTART:20261202T120000Z",
        "DTEND:20261202T130000Z",
        "END:VEVENT",
        "BEGIN:VEVENT",
        "UID:rrule-1",
        "SUMMARY:Standup",
        "DTSTART:20261130T083000",
        "DURATION:PT30M",
        "RRULE:FREQ=WEEKLY;BYDAY=MO,WE;COUNT=3",
        "END:VEVENT",
        "END:VCALENDAR",
      ].join("\\r\\n");

      const events = window.parseIcs(sample);
      const expectedUtc = new Date(Date.UTC(2026, 11, 2, 12, 0, 0));
      const utcEvent = events.find((e) => e.uid === "utc-1");

      return {
        count: events.length,
        timedTitle: events.find((e) => e.uid === "timed-1")?.title,
        timedBlocks: window.icsBlocksForDay("2026-11-30", events),
        allDayBlocks: window.icsBlocksForDay("2026-12-01", events),
        wedBlocks: window.icsBlocksForDay("2026-12-02", events).filter((b) => b.uid === "rrule-1"),
        nextMonBlocks: window.icsBlocksForDay("2026-12-07", events).filter((b) => b.uid === "rrule-1"),
        nextWedBlocks: window.icsBlocksForDay("2026-12-09", events).filter((b) => b.uid === "rrule-1"),
        utcMatchesLocal: utcEvent
          ? utcEvent.startMinutes === expectedUtc.getHours() * 60 + expectedUtc.getMinutes()
          : false,
        invalidDayBlocks: window.icsBlocksForDay("2026-02-30", events),
      };
    }""")

    assert result["count"] == 5
    assert result["timedTitle"] == "Team, Sync & Planung; Q4\\End\nDetail"

    # 2026-11-30 (Monday): Standup 08:30-09:00, Team Sync 09:00-10:30, Workshop 14:00-15:15
    assert [(b["uid"], b["start"], b["end"], b["source"]) for b in result["timedBlocks"]] == [
        ("rrule-1", 510, 540, "ics"),
        ("timed-1", 540, 630, "ics"),
        ("dur-1", 840, 915, "ics"),
    ]

    # 2026-12-01: all-day event blocks 0..1440 with allDay: true
    assert result["allDayBlocks"] == [
        {"start": 0, "end": 1440, "title": "Urlaub", "source": "ics", "uid": "allday-1", "allDay": True}
    ]

    # Weekly BYDAY=MO,WE;COUNT=3 -> 2026-11-30 (#1), 2026-12-02 (#2), 2026-12-07 (#3), NOT 2026-12-09 (#4)
    assert len(result["wedBlocks"]) == 1
    assert len(result["nextMonBlocks"]) == 1
    assert len(result["nextWedBlocks"]) == 0

    assert result["utcMatchesLocal"] is True
    assert result["invalidDayBlocks"] == []


def test_ics_storage_round_trip(page, server):
    """Verify saveIcsEvents, loadIcsEvents, and clearIcsEvents localStorage persistence."""
    page.goto(server)
    page.wait_for_function("() => typeof window.parseIcs === 'function'")

    result = page.evaluate("""() => {
      window.clearIcsEvents();
      const empty = window.loadIcsEvents();
      const parsed = window.parseIcs([
        "BEGIN:VCALENDAR",
        "BEGIN:VEVENT",
        "UID:save-1",
        "SUMMARY:Blocker",
        "DTSTART:20261203T100000",
        "DTEND:20261203T110000",
        "END:VEVENT",
        "END:VCALENDAR",
      ].join("\\n"));

      const saved = window.saveIcsEvents(parsed);
      const rawKeyPresent = window.localStorage.getItem(window.ICS_STORAGE_KEY || "woche.icsBlockers.v1") !== null;
      const loaded = window.loadIcsEvents();
      const cleared = window.clearIcsEvents();
      const afterClear = window.loadIcsEvents();

      return { empty, saved, rawKeyPresent, loaded, cleared, afterClear };
    }""")

    assert result["empty"] == []
    assert result["saved"] is True
    assert result["rawKeyPresent"] is True
    assert len(result["loaded"]) == 1
    assert result["loaded"][0]["uid"] == "save-1"
    assert result["cleared"] is True
    assert result["afterClear"] == []
