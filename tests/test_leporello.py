"""Tests for Wochen-Leporello (`js/leporello.js` and week board UI integration)."""
from __future__ import annotations

from datetime import datetime
from zoneinfo import ZoneInfo

from conftest import make_state, open_app, show_view, task, wait_for_condition

MON = "2026-11-09"
TUE = "2026-11-10"
WED = "2026-11-11"
THU = "2026-11-12"
FRI = "2026-11-13"
SAT = "2026-11-14"
SUN = "2026-11-15"
WEEK = [MON, TUE, WED, THU, FRI, SAT, SUN]


def test_leporello_pure_module(page, server):
    """Verify pure leporello functions for folding invariants, grid tracks, and step clamping."""
    page.goto(server)
    page.wait_for_function("() => typeof window.toggleFoldPast === 'function'")

    res = page.evaluate("""(week) => {
      const w = window;
      const normalized = w.normalizeFoldedDays(["bad", "2026-11-09", "2026-11-10", "2026-11-09", "2026-13-01"]);
      const pastThu = w.pastDaysInWeek(week, "2026-11-12");

      // Never allow all 7 days to appear folded
      const visAll = w.visibleFoldedDays(week, week);

      // Refuses to fold the last remaining open day
      const sixFolded = week.slice(0, 6);
      const blockedLast = w.toggleFoldDay(sixFolded, week[6], week);

      // Toggle fold past on Thursday: folds Mon-Wed, second call unfolds Mon-Wed
      const foldedPast = w.toggleFoldPast([], week, "2026-11-12");
      const unfoldedPast = w.toggleFoldPast(foldedPast, week, "2026-11-12");

      // Completely past week: folds Mon-Sat (leaves Sun open), second call unfolds all
      const pastWeekFolded = w.toggleFoldPast([], week, "2026-11-30");
      const pastWeekUnfolded = w.toggleFoldPast(pastWeekFolded, week, "2026-11-30");

      // Unfold week preserves folded days from other weeks
      const crossWeek = w.unfoldWeek(["2026-11-02", ...foldedPast], week);

      // Grid template & estimate clamping
      const grid = w.boardGridTemplate(week, new Set([week[0], week[1]]));
      const stepDown = w.clampEstimateStep(10, -15);
      const stepUp = w.clampEstimateStep(470, 15);
      const stepValid = w.clampEstimateStep(30, 15);

      return {
        normalized,
        pastThu,
        visAllCount: visAll.length,
        blockedLastCount: blockedLast.length,
        foldedPast,
        unfoldedPast,
        pastWeekFolded,
        pastWeekUnfolded,
        crossWeek,
        grid,
        stepDown,
        stepUp,
        stepValid,
      };
    }""", WEEK)

    assert res["normalized"] == [TUE, MON]
    assert res["pastThu"] == [MON, TUE, WED]
    assert res["visAllCount"] == 6
    assert res["blockedLastCount"] == 6
    assert res["foldedPast"] == [MON, TUE, WED]
    assert res["unfoldedPast"] == []
    assert res["pastWeekFolded"] == [MON, TUE, WED, THU, FRI, SAT]
    assert res["pastWeekUnfolded"] == []
    assert res["crossWeek"] == ["2026-11-02"]
    assert res["grid"]["foldedCount"] == 2
    assert res["grid"]["template"].startswith("44px 44px minmax(0, 1fr)")
    assert res["stepDown"] == 5
    assert res["stepUp"] == 480
    assert res["stepValid"] == 45


def test_fold_column_persists_locally_and_keeps_shared_state_clean(page):
    """Folding a day narrows it to 44px, persists in woche.leporello.v1, and does not touch woche.tracker.v1."""
    page.set_viewport_size({"width": 1280, "height": 900})
    open_app(page, make_state([task("a", MON, title="Montag"), task("b", THU, title="Donnerstag")]), query=f"?week={MON}")
    show_view(page, "week")

    before_tracker = page.evaluate("localStorage.getItem('woche.tracker.v1')")
    fold_btn = page.locator(f".day-fold-btn[data-fold-day='{MON}']")
    fold_btn.focus()
    fold_btn.click()

    mon_col = page.locator(f".day-col[data-day='{MON}']")
    assert "is-folded" in mon_col.get_attribute("class")
    assert fold_btn.get_attribute("aria-expanded") == "false"
    # Focus guardrail: focus remains on the fold button after folding the column
    assert page.evaluate(f"document.activeElement?.dataset?.foldDay === '{MON}'")
    assert mon_col.bounding_box()["width"] <= 50

    after_tracker = page.evaluate("localStorage.getItem('woche.tracker.v1')")
    assert after_tracker == before_tracker
    assert page.evaluate("JSON.parse(localStorage.getItem('woche.leporello.v1'))") == [MON]

    # Persists across reload
    page.reload()
    show_view(page, "week")
    assert "is-folded" in page.locator(f".day-col[data-day='{MON}']").get_attribute("class")

    # Clicking the folded column itself unfolds it again
    page.click(f".day-col[data-day='{MON}']")
    assert "is-folded" not in page.locator(f".day-col[data-day='{MON}']").get_attribute("class")


def test_keyboard_shortcut_f_and_shift_f_with_input_guard(page):
    """Shortcut F folds/unfolds past days; Shift+F unfolds all; typing in inputs is guarded."""
    page.clock.install(time=datetime(2026, 11, 12, 10, 0, tzinfo=ZoneInfo("Europe/Berlin")))
    page.set_viewport_size({"width": 1280, "height": 900})
    open_app(page, make_state([task("a", MON), task("b", THU)]), query=f"?week={MON}")
    show_view(page, "week")

    # Input guard: typing 'f' in quickEntryWeek must not fold columns
    page.fill("#quickEntryWeek", "f")
    assert page.locator(".day-col.is-folded").count() == 0
    page.fill("#quickEntryWeek", "")
    page.evaluate("document.activeElement.blur()")

    # Press F -> folds Mon, Tue, Wed
    page.keyboard.press("f")
    assert page.locator(".day-col.is-folded").count() == 3
    for d in (MON, TUE, WED):
        assert "is-folded" in page.locator(f".day-col[data-day='{d}']").get_attribute("class")
    assert "Alle entfalten (3)" in page.text_content("#weekFoldLabel")

    # Fold Friday manually, then Shift+F unfolds every folded day in the week
    page.click(f".day-fold-btn[data-fold-day='{FRI}']")
    assert page.locator(".day-col.is-folded").count() == 4
    page.keyboard.press("Shift+F")
    assert page.locator(".day-col.is-folded").count() == 0
    assert "Vergangene falten" in page.text_content("#weekFoldLabel")


def test_drag_onto_folded_column_shows_impact_and_moves_task(page):
    """Folded columns stay active drop targets with live Sehendes-Umplanen impact."""
    page.set_viewport_size({"width": 1280, "height": 900})
    open_app(page, make_state([task("a", THU, title="Verschiebbar", estimate=45)]), query=f"?week={MON}")
    show_view(page, "week")

    page.click(f".day-fold-btn[data-fold-day='{FRI}']")
    assert "is-folded" in page.locator(f".day-col[data-day='{FRI}']").get_attribute("class")

    drag_impact = page.evaluate("""(day) => {
      const card = document.querySelector("#board [data-task-id='a']");
      const column = document.querySelector(`#board .day-col[data-day='${day}']`);
      const dataTransfer = new DataTransfer();
      card.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer }));
      column.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer }));
      const impact = column.dataset.dropImpact || null;
      column.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer }));
      card.dispatchEvent(new DragEvent("dragend", { bubbles: true, dataTransfer }));
      return impact;
    }""", FRI)

    assert drag_impact == "ok"
    wait_for_condition(page, "(day) => taskById('a').day === day", arg=FRI)


def test_semantic_zoom_note_stepper_undo_and_quick_focus(page):
    """Widened open columns show note preview and +/-15m steppers (with Undo) plus quick focus."""
    page.clock.install(time=datetime(2026, 11, 12, 10, 0, tzinfo=ZoneInfo("Europe/Berlin")))
    page.set_viewport_size({"width": 1360, "height": 900})
    open_app(
        page,
        make_state([task("a", THU, title="Konzept", estimate=30, notes="Abschnitt 2 fertigstellen")]),
        query=f"?week={MON}",
    )
    show_view(page, "week")

    # Fold 4 columns -> remaining 3 columns widen well past 245px
    for d in (MON, TUE, WED, SAT):
        page.click(f".day-fold-btn[data-fold-day='{d}']")

    wait_for_condition(
        page,
        f"() => document.querySelector(\".day-col[data-day='{THU}']\").getBoundingClientRect().width >= 245",
    )

    note_el = page.locator("[data-task-id='a'] .task-note-preview")
    step_up = page.locator("[data-task-id='a'] [data-step-estimate='a'][data-step-delta='15']")
    focus_btn = page.locator("[data-task-id='a'] [data-quick-focus='a']")
    assert note_el.is_visible()
    assert step_up.is_visible()
    assert focus_btn.is_visible()

    # Step estimate +15m and verify Undo restores 30m
    step_up.click()
    assert page.evaluate("taskById('a').estimate") == 45
    page.click("#toast .toast-action")
    assert page.evaluate("taskById('a').estimate") == 30

    # Quick-focus starts timer on today's task
    focus_btn.click()
    assert page.evaluate("state.activeTimer && state.activeTimer.taskId") == "a"


def test_forecast_jump_unfolds_target_day(page):
    """Clicking a day in Wochen-Wetter automatically unfolds that column."""
    page.set_viewport_size({"width": 1280, "height": 900})
    open_app(page, make_state([task("a", THU)]), query=f"?week={MON}")
    show_view(page, "week")

    page.click(f".day-fold-btn[data-fold-day='{THU}']")
    assert "is-folded" in page.locator(f".day-col[data-day='{THU}']").get_attribute("class")

    page.click(f"#forecastDays [data-forecast-jump='{THU}']")
    assert "is-folded" not in page.locator(f".day-col[data-day='{THU}']").get_attribute("class")


def test_mobile_folded_board_has_no_overflow(page):
    """On phone viewports, folded columns stack cleanly without horizontal overflow or tiny fonts."""
    page.set_viewport_size({"width": 390, "height": 844})
    open_app(page, make_state([task("a", MON), task("b", THU)]), query=f"?week={MON}")
    show_view(page, "week")

    page.click(f".day-fold-btn[data-fold-day='{MON}']")
    assert "is-folded" in page.locator(f".day-col[data-day='{MON}']").get_attribute("class")
    overflow = page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    assert overflow is True
