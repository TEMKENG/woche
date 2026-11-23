"""Fenster und Dialoge per Tastatur schließen: Esc wie bisher, dazu Alt+Q.

Strg+Q wird bewusst nicht verwendet (Firefox unter Linux beendet damit den
ganzen Browser, macOS beendet Programme mit Cmd+Q, Firefox unter Windows mit
Strg+Umschalt+Q). Ungespeicherte Eingaben werden nie still verworfen.
"""
from __future__ import annotations

from conftest import make_state, open_app, stored, task, wait_for_condition

MON = "2026-11-09"


def app(page):
    open_app(page, make_state([task("a", MON, title="Bericht")]), query=f"?week={MON}")
    return page


def is_open(page, dialog_id):
    return page.evaluate(f"document.getElementById('{dialog_id}').open")


def test_alt_q_closes_an_unchanged_task_dialog(page):
    app(page)
    page.evaluate("openTaskDialog('a')")
    page.keyboard.press("Alt+KeyQ")
    assert not is_open(page, "taskDialog")
    assert page.evaluate("ui.editingId") is None
    assert stored(page)["tasks"][0]["title"] == "Bericht"


def test_alt_q_with_unsaved_changes_asks_first(page):
    app(page)
    page.evaluate("openTaskDialog('a')")
    page.fill("#taskTitle", "Bericht – neu")
    page.keyboard.press("Alt+KeyQ")
    assert is_open(page, "taskDialog")
    assert page.locator("#taskDialog .close-guard").is_visible()
    # Weiter bearbeiten behält die Eingabe.
    page.click("[data-close-guard='keep']")
    assert page.input_value("#taskTitle") == "Bericht – neu"
    assert page.locator("#taskDialog .close-guard").count() == 0
    # Zweimal Alt+Q verwirft – gespeichert wird nichts.
    page.keyboard.press("Alt+KeyQ")
    page.keyboard.press("Alt+KeyQ")
    assert not is_open(page, "taskDialog")
    assert stored(page) is None or stored(page)["tasks"][0]["title"] == "Bericht"
    assert page.evaluate("taskById('a').title") == "Bericht"


def test_discard_button_closes_without_saving(page):
    app(page)
    page.evaluate("openTaskDialog()")
    page.fill("#taskTitle", "Neue Idee")
    page.keyboard.press("Alt+KeyQ")
    page.click("[data-close-guard='discard']")
    assert not is_open(page, "taskDialog")
    assert page.evaluate("state.tasks.length") == 1


def test_escape_still_closes_and_also_guards(page):
    app(page)
    page.evaluate("openTaskDialog('a')")
    page.keyboard.press("Escape")
    assert not is_open(page, "taskDialog")
    # The close event of <dialog> arrives asynchronously.
    wait_for_condition(page, "() => ui.editingId === null")
    page.evaluate("openTaskDialog('a')")
    page.fill("#taskNotes", "Nicht verlieren")
    page.keyboard.press("Escape")
    assert is_open(page, "taskDialog")
    assert page.locator("#taskDialog .close-guard").is_visible()
    page.click("[data-close-guard='discard']")
    assert not is_open(page, "taskDialog")
    assert page.evaluate("taskById('a').notes") == ""


def test_alt_q_closes_the_idea_dialog_with_guard(page):
    app(page)
    page.keyboard.press("i")
    assert is_open(page, "ideaDialog")
    page.keyboard.press("Alt+KeyQ")
    assert not is_open(page, "ideaDialog")
    # Right away again: the focus must not stay in the hidden title field.
    assert page.evaluate("!document.getElementById('ideaDialog').contains(document.activeElement)")
    page.keyboard.press("i")
    page.locator("#ideaDialog").wait_for(state="visible")
    page.fill("#ideaTitle", "Halbe Idee")
    page.keyboard.press("Alt+KeyQ")
    assert is_open(page, "ideaDialog")
    page.keyboard.press("Alt+KeyQ")
    assert not is_open(page, "ideaDialog")
    assert page.evaluate("state.ideas.some((idea) => idea.title === 'Halbe Idee')") is False


def test_alt_q_closes_the_import_preview_without_importing(page, tmp_path):
    import json
    app(page)
    file = tmp_path / "import.json"
    file.write_text(json.dumps(make_state([task("neu", MON)])), encoding="utf-8")
    page.set_input_files("#importInput", str(file))
    page.locator("#importPreviewDialog").wait_for(state="visible")
    page.keyboard.press("Alt+KeyQ")
    assert not is_open(page, "importPreviewDialog")
    assert page.evaluate("taskById('neu')") is None


def test_alt_q_closes_the_data_menu(page):
    app(page)
    page.click("#menuBtn")
    assert page.locator("#dataMenu").is_visible()
    page.keyboard.press("Alt+KeyQ")
    assert page.locator("#dataMenu").is_hidden()


def test_shortcut_does_nothing_else_without_a_dialog(page):
    app(page)
    before = page.evaluate("JSON.stringify(state)")
    page.keyboard.press("Alt+KeyQ")
    assert page.evaluate("JSON.stringify(state)") == before
    assert not page.evaluate("document.querySelector('dialog[open]')")


def test_altgr_q_types_at_sign_and_does_not_close(page):
    """AltGr+Q (= Strg+Alt+Q unter Windows) ist das @ auf deutschen Tastaturen."""
    app(page)
    page.evaluate("openTaskDialog('a')")
    page.keyboard.press("Control+Alt+KeyQ")
    assert is_open(page, "taskDialog")


def test_shortcut_is_documented(page):
    app(page)
    assert "Alt+Q" in page.text_content("#keyboardHints")
    assert "Alt+Q" in page.get_attribute("#taskDialog [data-close-dialog].modal-close", "aria-keyshortcuts")


def test_quick_reopen_after_escape_keeps_the_new_dialog(page):
    """Das close-Ereignis kommt asynchron: ein sofort wieder geöffneter Dialog bleibt offen."""
    app(page)
    page.evaluate("openTaskDialog('a')")
    page.evaluate("""() => {
        document.getElementById('taskDialog').close();   // wie Esc: close-Ereignis folgt später
        openTaskDialog('a');
    }""")
    page.wait_for_timeout(100)
    assert is_open(page, "taskDialog")
    assert page.evaluate("ui.editingId") == "a"
