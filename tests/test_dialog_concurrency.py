"""Veraltete Aufgabendialoge (Priorität 1, Datenintegrität).

Zwei Seiten im selben Browserkontext teilen sich den localStorage wie zwei
Tabs. Tab A hat den Aufgabendialog offen, Tab B ändert oder löscht dieselbe
Aufgabe. Der Dialog darf danach nie blind überschreiben und eine gelöschte
Aufgabe nie von selbst wieder anlegen.
"""
from __future__ import annotations

from conftest import BASE, make_state, open_app, stored, task, wait_for_condition

MON = "2026-11-09"


def tabs(context, tasks, sessions=None):
    a = context.new_page()
    open_app(a, make_state(tasks, sessions=sessions), query=f"?week={MON}")
    b = context.new_page()
    b.goto(f"{BASE}/?week={MON}")
    assert b.evaluate("typeof window.renderAll === 'function'")
    return a, b


def change_in(tab, task_id, **fields):
    tab.evaluate("""([id, fields]) => {
        Object.assign(state.tasks.find((t) => t.id === id), fields);
        saveState();
        renderAll();
    }""", [task_id, fields])


def delete_in(tab, task_id):
    tab.evaluate("""(id) => {
        state.tasks = state.tasks.filter((t) => t.id !== id);
        state.sessions = state.sessions.filter((s) => s.taskId !== id);
        saveState();
        renderAll();
    }""", task_id)


def saved_task(tab, task_id):
    return next((t for t in stored(tab)["tasks"] if t["id"] == task_id), None)


def open_dialog(tab, task_id):
    tab.evaluate("(id) => openTaskDialog(id)", task_id)
    tab.locator("#taskDialog").wait_for(state="visible")


def test_change_in_other_tab_is_kept_when_dialog_saves_other_field(context):
    a, b = tabs(context, [task("a", MON, title="Start", estimate=30)])
    open_dialog(a, "a")
    change_in(b, "a", title="Titel aus Tab B")
    wait_for_condition(a, "() => taskById('a').title === 'Titel aus Tab B'")
    a.select_option("#taskPriority", "high")
    a.click("#saveTaskBtn")
    a.locator("#taskDialog").wait_for(state="hidden")
    saved = saved_task(a, "a")
    assert saved["title"] == "Titel aus Tab B"     # nicht mit dem alten Formularwert überschrieben
    assert saved["priority"] == "high"
    assert "anderen Tab" in a.text_content("#toast")


def test_open_dialog_shows_notice_when_task_changes_elsewhere(context):
    a, b = tabs(context, [task("a", MON)])
    open_dialog(a, "a")
    change_in(b, "a", notes="Neu von dort")
    wait_for_condition(a, "() => !document.querySelector('#taskConflict').hidden")
    assert a.get_attribute("#taskConflict", "data-tone") == "notice"


def test_deleted_in_other_tab_is_not_recreated(context):
    a, b = tabs(context, [task("a", MON, title="Offen Montag"), task("b", MON)])
    open_dialog(a, "a")
    delete_in(b, "a")
    wait_for_condition(a, "() => taskById('a') === null")
    a.fill("#taskTitle", "Noch schnell geändert")
    a.click("#saveTaskBtn")
    assert a.get_attribute("#taskConflict", "data-tone") == "deleted"
    assert a.locator("#taskDialog").is_visible()
    titles = [t["title"] for t in stored(a)["tasks"]]
    assert titles == ["Aufgabe b"]
    assert "a" in stored(a)["tombstones"]["tasks"]
    a.click("[data-conflict-action='discard']")
    a.locator("#taskDialog").wait_for(state="hidden")
    assert [t["id"] for t in stored(b)["tasks"]] == ["b"]


def test_delete_while_saving_in_other_tab_never_resurrects(context):
    """Tab B löscht, Tab A speichert: auch nach mehreren Runden bleibt die Aufgabe weg."""
    a, b = tabs(context, [task("a", MON), task("b", MON)])
    open_dialog(a, "a")
    delete_in(b, "a")
    a.wait_for_timeout(200)
    a.click("#saveTaskBtn")
    change_in(a, "b", notes="weiter")
    change_in(b, "b", estimate=45)
    for tab in (a, b):
        assert [t["id"] for t in stored(tab)["tasks"]] == ["b"]
        assert tab.evaluate("taskById('a')") is None


def test_explicit_restore_brings_task_back_with_bookings(context):
    sessions = [{"id": "s1", "taskId": "a", "date": MON, "seconds": 600, "endedAt": f"{MON}T10:00:00Z"}]
    a, b = tabs(context, [task("a", MON, title="Wichtig")], sessions=sessions)
    open_dialog(a, "a")
    delete_in(b, "a")
    wait_for_condition(a, "() => taskById('a') === null")
    a.fill("#taskNotes", "Notiz aus dem Dialog")
    a.click("#saveTaskBtn")
    a.click("[data-conflict-action='restore']")
    a.locator("#taskDialog").wait_for(state="hidden")
    saved = saved_task(a, "a")
    assert saved and saved["title"] == "Wichtig" and saved["notes"] == "Notiz aus dem Dialog"
    assert [s["id"] for s in stored(a)["sessions"]] == ["s1"]
    wait_for_condition(b, "() => taskById('a') !== null && taskById('a').spent === 600")


def test_both_tabs_edit_different_fields_in_dialogs(context):
    a, b = tabs(context, [task("a", MON, title="Start", estimate=30)])
    open_dialog(a, "a")
    open_dialog(b, "a")
    a.fill("#taskTitle", "Titel von A")
    b.select_option("#taskCategory", "familie")
    a.click("#saveTaskBtn")
    a.locator("#taskDialog").wait_for(state="hidden")
    wait_for_condition(b, "() => taskById('a').title === 'Titel von A'")
    b.click("#saveTaskBtn")
    b.locator("#taskDialog").wait_for(state="hidden")
    for tab in (a, b):
        wait_for_condition(tab, "() => taskById('a').category === 'familie'")
        saved = saved_task(tab, "a")
        assert (saved["title"], saved["category"]) == ("Titel von A", "familie")


def test_same_field_in_both_tabs_asks_and_takes_the_choice(context):
    a, b = tabs(context, [task("a", MON, title="Start")])
    open_dialog(a, "a")
    open_dialog(b, "a")
    a.fill("#taskTitle", "Titel von A")
    b.fill("#taskTitle", "Titel von B")
    b.fill("#taskNotes", "Notiz von B")
    a.click("#saveTaskBtn")
    wait_for_condition(b, "() => taskById('a').title === 'Titel von A'")
    b.click("#saveTaskBtn")
    # Nichts gespeichert, solange nicht entschieden ist.
    assert b.get_attribute("#taskConflict", "data-tone") == "conflict"
    assert saved_task(b, "a")["title"] == "Titel von A"
    field = b.locator("[data-conflict-field='title']")
    assert "Titel von A" in field.text_content() and "Titel von B" in field.text_content()
    b.check("[data-conflict-field='title'] input[value='theirs']")
    b.click("[data-conflict-action='apply']")
    b.locator("#taskDialog").wait_for(state="hidden")
    saved = saved_task(b, "a")
    assert saved["title"] == "Titel von A"      # bewusst die Fassung aus Tab A gewählt
    assert saved["notes"] == "Notiz von B"      # das andere Feld bleibt


def test_same_field_choice_mine_wins(context):
    a, b = tabs(context, [task("a", MON, estimate=30)])
    open_dialog(a, "a")
    change_in(b, "a", estimate=90)
    wait_for_condition(a, "() => taskById('a').estimate === 90")
    a.select_option("#taskEstimate", "60")
    a.click("#saveTaskBtn")
    a.click("[data-conflict-action='apply']")    # vorausgewählt: deine Eingabe
    a.locator("#taskDialog").wait_for(state="hidden")
    assert saved_task(a, "a")["estimate"] == 60


def test_reload_current_version_after_conflict(context):
    a, b = tabs(context, [task("a", MON, title="Start")])
    open_dialog(a, "a")
    change_in(b, "a", title="Neuer Stand")
    wait_for_condition(a, "() => taskById('a').title === 'Neuer Stand'")
    a.fill("#taskTitle", "Mein Titel")
    a.click("#saveTaskBtn")
    a.click("[data-conflict-action='reload']")
    assert a.input_value("#taskTitle") == "Neuer Stand"
    assert a.locator("#taskConflict").is_hidden()
    a.click("#saveTaskBtn")
    a.locator("#taskDialog").wait_for(state="hidden")
    assert saved_task(a, "a")["title"] == "Neuer Stand"


def test_delete_button_on_task_deleted_elsewhere_explains(context):
    a, b = tabs(context, [task("a", MON), task("b", MON)])
    open_dialog(a, "a")
    delete_in(b, "a")
    wait_for_condition(a, "() => taskById('a') === null")
    a.locator("#taskConflict [data-conflict-action='discard']").wait_for()
    a.click("[data-conflict-action='discard']")
    assert "bleibt gelöscht" in a.text_content("#toast")


def test_undo_of_done_works_by_id_after_sync(context):
    a, b = tabs(context, [task("a", MON)])
    a.evaluate("() => setTaskDone(taskById('a'), true)")
    change_in(b, "a", notes="von B")
    wait_for_condition(a, "() => taskById('a').notes === 'von B'")
    a.click(".toast-action")
    wait_for_condition(a, "() => taskById('a').done === false")
    saved = saved_task(a, "a")
    assert saved["done"] is False and saved["notes"] == "von B"


def test_unrelated_dialog_is_unaffected(context):
    a, b = tabs(context, [task("a", MON), task("b", MON)])
    open_dialog(a, "a")
    change_in(b, "b", title="Andere Aufgabe")
    a.wait_for_timeout(300)
    assert a.locator("#taskConflict").is_hidden()
    a.fill("#taskTitle", "Nur A")
    a.click("#saveTaskBtn")
    a.locator("#taskDialog").wait_for(state="hidden")
    assert saved_task(a, "b")["title"] == "Andere Aufgabe"
    assert saved_task(a, "a")["title"] == "Nur A"
