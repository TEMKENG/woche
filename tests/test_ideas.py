"""Ideen-Inbox: Gedanken ohne Datum, Dauer und Priorität festhalten, getrennt
von Aufgaben, durchsuchbar, archivierbar und bewusst in Aufgaben umwandelbar.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).
"""
from __future__ import annotations

import json

from conftest import make_state, stored, task
from test_triage import TODAY, boot, ms


def ideas_state(**kw) -> dict:
    return make_state([
        task("a", TODAY, title="Team-Sync"),
        task("b", "2026-11-19", title="Präsentation"),
    ], ideas=[
        {"id": "i1", "title": "Podcast über Gärtnern", "category": "lernen", "createdAt": ms(2026, 11, 16, 9)},
        {"id": "i2", "title": "Ausflug an den See", "notes": "Picknick, Fahrräder", "createdAt": ms(2026, 11, 10, 9)},
        {"id": "i3", "title": "Alte Idee", "archived": True, "createdAt": ms(2026, 11, 1, 9)},
    ], **kw)


def idea_rows(page, list_id="#ideasList") -> list[str]:
    return page.eval_on_selector_all(f"{list_id} [data-idea-row]", "els => els.map(e => e.dataset.ideaRow)")


def test_capture_needs_only_a_title(page):
    boot(page, ideas_state(), query="?view=ideas")
    page.fill("#ideaCaptureInput", "Hochbeet bauen morgen 1h #haus")
    page.press("#ideaCaptureInput", "Enter")
    data = stored(page)
    new = [i for i in data["ideas"] if i["id"] not in ("i1", "i2", "i3")]
    assert len(new) == 1
    # No day, duration or priority is read from an idea: "morgen 1h" stays text.
    assert new[0]["title"] == "Hochbeet bauen morgen 1h"
    assert new[0]["category"] == "haushalt"
    assert "day" not in new[0] and "priority" not in new[0] and "estimate" not in new[0]
    assert [t["id"] for t in data["tasks"]] == ["a", "b"]
    assert page.input_value("#ideaCaptureInput") == ""
    assert idea_rows(page)[0] == new[0]["id"]  # newest first
    assert not page.errors


def test_key_i_parks_an_idea_from_any_view(page):
    boot(page, ideas_state())  # day view
    page.keyboard.press("i")
    assert page.evaluate("document.getElementById('ideaDialog').open")
    page.fill("#ideaTitle", "Geburtstagsgeschenk für Oma")
    page.press("#ideaTitle", "Enter")
    assert not page.evaluate("document.getElementById('ideaDialog').open")
    assert page.evaluate("ui.view") == "day"
    assert any(i["title"] == "Geburtstagsgeschenk für Oma" for i in stored(page)["ideas"])
    assert page.text_content("#ideasTabCount") == "3"


def test_idea_age_is_shown_relative(page):
    boot(page, ideas_state(), query="?view=ideas")
    assert "vor 2 Tagen" in page.text_content("[data-idea-row='i1'] .idea-meta")
    assert "vor 8 Tagen" in page.text_content("[data-idea-row='i2'] .idea-meta")


def test_key_i_is_ignored_while_typing_and_with_modifiers(page):
    boot(page, ideas_state())
    page.focus("#dayFocusSearch")
    page.keyboard.press("i")
    assert not page.evaluate("document.getElementById('ideaDialog').open")
    page.evaluate("document.activeElement.blur()")
    page.keyboard.press("Control+i")
    assert not page.evaluate("document.getElementById('ideaDialog').open")


def test_ideas_never_count_as_tasks(page):
    boot(page, ideas_state(), query="?view=week")
    tasks_before = page.evaluate("state.tasks.length")
    forecast_before = page.evaluate("JSON.stringify(currentForecast())")
    page.evaluate("addIdea({ title: 'Noch eine Idee' })")
    assert page.evaluate("state.tasks.length") == tasks_before
    assert page.evaluate("JSON.stringify(currentForecast())") == forecast_before
    options = page.eval_on_selector_all("#focusTaskSelect option", "els => els.map(e => e.textContent)")
    assert not any("Idee" in o or "Podcast" in o for o in options)
    page.keyboard.press("3")
    assert "Podcast" not in page.text_content("#calendarView")


def test_search_filters_title_notes_and_category(page):
    boot(page, ideas_state(), query="?view=ideas")
    page.fill("#ideaSearch", "picknick")  # notes
    assert idea_rows(page) == ["i2"]
    page.fill("#ideaSearch", "lernen")
    assert idea_rows(page) == ["i1"]
    page.fill("#ideaSearch", "gaertnern")  # umlauts folded
    assert idea_rows(page) == ["i1"]
    page.click("#ideaSearchClear")
    assert idea_rows(page) == ["i1", "i2"]


def test_archive_restore_and_delete_with_undo(page):
    boot(page, ideas_state(), query="?view=ideas")
    # Actions live in the detail pane of the selected idea (atlas layout).
    page.click("[data-idea-select='i1']")
    page.click("[data-idea-action='archive'][data-idea-id='i1']")
    assert idea_rows(page) == ["i2"]
    assert "i1" in idea_rows(page, "#ideasArchiveList")
    # Archiving moves on to the next idea in the inbox.
    assert page.get_attribute("#ideaDetail [data-idea-detail]", "data-idea-detail") == "i2"
    page.click("#ideasArchive summary")
    page.click("#ideasArchiveList [data-idea-select='i1']")
    page.click("[data-idea-action='restore'][data-idea-id='i1']")
    assert idea_rows(page) == ["i1", "i2"]
    page.click("#ideasArchiveList [data-idea-select='i3']")
    page.click("[data-idea-action='delete'][data-idea-id='i3']")
    assert all(i["id"] != "i3" for i in stored(page)["ideas"])
    page.click("#toast .toast-action")
    assert any(i["id"] == "i3" for i in stored(page)["ideas"])


def test_row_click_opens_the_idea_for_editing(page):
    boot(page, ideas_state(), query="?view=ideas")
    page.click("[data-idea-select='i2']")
    page.click("[data-idea-detail='i2'] .idea-notes")
    assert page.evaluate("document.getElementById('ideaDialog').open")
    assert page.input_value("#ideaTitle") == "Ausflug an den See"
    page.wait_for_timeout(150)  # let the dialog set its own focus first
    page.fill("#ideaNotes", "Picknick, Fahrräder, Sonnencreme")
    page.select_option("#ideaCategory", "reisen")
    page.click("#saveIdeaBtn")
    i2 = next(i for i in stored(page)["ideas"] if i["id"] == "i2")
    assert i2["notes"] == "Picknick, Fahrräder, Sonnencreme"
    assert i2["category"] == "reisen"


def test_convert_keeps_content_and_archives_only_after_saving(page):
    boot(page, ideas_state(), query="?view=ideas")
    page.click("[data-idea-select='i2']")
    page.click("[data-idea-action='convert'][data-idea-id='i2']")
    assert page.evaluate("document.getElementById('taskDialog').open")
    assert page.input_value("#taskTitle") == "Ausflug an den See"
    assert page.input_value("#taskNotes") == "Picknick, Fahrräder"
    # Cancelling leaves the idea parked.
    page.keyboard.press("Escape")
    assert idea_rows(page) == ["i1", "i2"]

    page.click("[data-idea-select='i1']")
    page.click("[data-idea-action='convert'][data-idea-id='i1']")
    assert page.input_value("#taskCategory") == "lernen"
    assert page.locator("[name='scheduleMode'][value='unscheduled']").is_checked()
    page.locator("[name='scheduleMode'][value='scheduled']").check()
    page.fill("#taskDayInput", "2026-11-20")
    page.dispatch_event("#taskDayInput", "change")
    page.select_option("#taskPriority", "high")
    page.click("#saveTaskBtn")
    data = stored(page)
    new_task = next(t for t in data["tasks"] if t["title"] == "Podcast über Gärtnern")
    assert new_task["day"] == "2026-11-20"
    assert new_task["priority"] == "high"
    assert new_task["category"] == "lernen"
    i1 = next(i for i in data["ideas"] if i["id"] == "i1")
    assert i1["archived"] is True
    assert i1["convertedTo"] == {"taskId": new_task["id"], "day": "2026-11-20"}
    assert idea_rows(page) == ["i2"]
    assert "Aufgabe am" in page.text_content("#ideasArchiveList")


def test_older_data_without_ideas_and_bad_entries(page):
    state = make_state([task("a", TODAY, title="Team-Sync")])
    state["ideas"] = [{"id": "ok", "title": " Gut "}, {"id": "bad id!", "title": "x"},
                      {"id": "empty", "title": "   "}, "kaputt", {"id": "ok", "title": "doppelt"}]
    boot(page, state, query="?view=ideas")
    assert [i["id"] for i in page.evaluate("state.ideas")] == ["ok"]
    assert page.evaluate("state.ideas[0].title") == "Gut"
    old = make_state([task("a", TODAY, title="Team-Sync")])
    assert page.evaluate("s => normalizeState(s).ideas", old) == []


def test_export_and_import_carry_ideas(page):
    boot(page, ideas_state(), query="?view=ideas")
    exported = page.evaluate("""() => ({ app: 'woche', version: 1, tasks: state.tasks,
        sessions: state.sessions, ideas: state.ideas })""")
    imported = page.evaluate("p => prepareImport(p)", exported)
    assert [i["id"] for i in imported["ideas"]] == ["i1", "i2", "i3"]
    # An export from before the inbox still imports.
    legacy = {"app": "woche", "version": 1, "tasks": exported["tasks"], "sessions": []}
    assert page.evaluate("p => prepareImport(p).ideas", legacy) == []
    bad = dict(legacy, ideas="nope")
    assert "Ideenliste" in page.evaluate("p => { try { prepareImport(p); return ''; } catch (e) { return e.message; } }", bad)


def test_key_5_opens_ideas_and_view_is_remembered(page):
    boot(page, ideas_state())
    page.keyboard.press("5")
    assert page.is_visible("#ideasView")
    assert page.evaluate("localStorage.getItem('woche.view.v1')") == "ideas"
    page.goto(page.url.split("?")[0])
    assert page.is_visible("#ideasView")


def test_ideas_survive_a_storage_event_from_another_tab(page):
    boot(page, ideas_state(), query="?view=ideas")
    payload = page.evaluate("JSON.stringify(state)")
    page.evaluate("""v => window.dispatchEvent(new StorageEvent('storage', { key: 'woche.tracker.v1', newValue: v }))""", payload)
    assert len(page.evaluate("state.ideas")) == 3
    assert json.loads(payload)["ideas"]
