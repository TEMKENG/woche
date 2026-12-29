"""Handyzugriff und Darstellung mit getrennten Browserprofilen und Testdaten."""
from pathlib import Path

from playwright.sync_api import expect

from conftest import make_state, stored, task
from test_triage import boot
from test_recurring import karate, WED, FRI

PHONE = Path(__file__).resolve().parents[1] / "src-tauri" / "src"


def test_notes_and_priorities(page):
    boot(page, make_state([task(level, WED, priority=level) for level in ("high", "normal", "low")]))
    for level, label in zip(("high", "normal", "low"), ("Hoch", "Normal", "Niedrig")):
        expect(page.locator(".day-task-priority.is-" + level)).to_contain_text(label)
    page.evaluate("openTaskDialog('normal')")
    editor = page.locator("#taskDialog .note-tiptap .tiptap")
    notes = page.locator("#taskNotes")

    # Empty field shows Markdown syntax-help placeholder
    placeholder = editor.locator("p.is-editor-empty").get_attribute("data-placeholder")
    assert placeholder and "#" in placeholder and "-" in placeholder

    # Live Markdown input rules: heading, bold, bullet list, task checkbox
    editor.click()
    page.keyboard.type("# Plan")
    expect(editor.locator("h1")).to_have_text("Plan")
    page.keyboard.press("Enter")
    page.keyboard.type("**Hallo** ")
    expect(editor.locator("strong")).to_have_text("Hallo")
    page.keyboard.press("Enter")
    page.keyboard.type("- Punkt")
    expect(editor.locator("ul li")).to_contain_text("Punkt")
    page.keyboard.press("Enter")
    page.keyboard.press("Enter")
    page.keyboard.type("[ ] Aufgabe")
    task_li = editor.locator('ul[data-type="taskList"] li')
    expect(task_li).to_contain_text("Aufgabe")
    # Regression: checkbox must be compact and aligned left of text (not stretched by .field input)
    box = page.evaluate("""() => {
      const li = document.querySelector('#taskDialog .note-tiptap ul[data-type="taskList"] li');
      const cb = li.querySelector('input[type="checkbox"]').getBoundingClientRect();
      const txt = li.querySelector('div').getBoundingClientRect();
      return { cbW: cb.width, cbH: cb.height, cbRight: cb.right, txtLeft: txt.left };
    }""")
    assert box["cbW"] <= 24 and box["cbH"] <= 24, box
    assert box["cbRight"] <= box["txtLeft"] + 4, box

    page.click("#saveTaskBtn")
    saved_notes = stored(page)["tasks"][1]["notes"]
    assert "# Plan" in saved_notes
    assert "**Hallo**" in saved_notes
    assert "- Punkt" in saved_notes
    assert "- [ ] Aufgabe" in saved_notes
    expect(page.locator(".day-task-notes .note-heading")).to_have_text("Plan")
    expect(page.locator(".day-task-notes strong").nth(1)).to_have_text("Hallo")
    expect(page.locator(".day-task-notes .note-item")).to_contain_text("Punkt")
    expect(page.locator(".day-task-notes .note-check.is-open")).to_contain_text("Aufgabe")

    # Existing Markdown loads cleanly into Tiptap and XSS payload is escaped
    page.evaluate("openTaskDialog('low')")
    page.evaluate("""() => { document.getElementById('taskNotes').value = '**Hallo**\\n- _Welt_ ~~alt~~ <img src=x onerror=alert(1)>'; }""")
    expect(page.locator("#taskDialog .note-tiptap strong")).to_have_text("Hallo")
    expect(page.locator("#taskDialog .note-tiptap em")).to_have_text("Welt")
    expect(page.locator("#taskDialog .note-tiptap s")).to_have_text("alt")
    assert not page.locator("#taskDialog .note-tiptap img").count()
    page.click("#saveTaskBtn")
    assert not page.locator(".day-task-notes img").count()
    assert notes is not None
    assert not page.errors


def test_linked_series(page):
    series = dict(karate(), ideaId="idea", goalId="goal")
    ideas = [{"id": "idea", "title": "Training"}, {"id": "goal", "title": "Sport", "kind": "goal", "goalStatus": "active"}]
    boot(page, make_state([series], ideas=ideas), query="?view=week")
    card = page.locator(f'[data-task-id="k~{FRI}"]')
    card.locator("[data-open-idea]").click()
    expect(page.locator("#ideaDetail .parent-series")).to_have_count(1)
    expect(page.locator("#ideaDetail .linked-task-check")).to_have_attribute("data-idea-complete-task", "k~" + FRI)
    page.locator("#ideaDetail .series-next").click()
    assert page.evaluate("ui.editingId") == "k~" + FRI
    page.keyboard.press("Escape")
    page.evaluate("applyView('week')")
    card.locator("[data-open-goal]").click()
    expect(page.locator("#goalsList .parent-series .series-next")).to_have_attribute("data-goal-open-task", "k~" + FRI)
    assert not page.errors


def test_next_linked_occurrence_respects_exceptions(page):
    boot(page, make_state([]))
    assert page.evaluate("""async () => {
      const {nextOpenOccurrence} = await import('/js/recurrence.js');
      const repeat = {frequency:'monthly', interval:24, monthDay:31, occurrences:{}};
      const next = () => nextOpenOccurrence({day:'2024-01-31', repeat}, '2026-01-01');
      repeat.occurrences['2026-01-31'] = {done:true};
      const distant = next();
      repeat.occurrences['2024-01-31'] = {day:'2026-02-10'};
      const moved = next();
      repeat.occurrences['2024-01-31'].skipped = true;
      repeat.until = '2026-01-31';
      return [distant, moved, next()];
    }""") == [{"day": "2028-01-31", "key": "2028-01-31"},
              {"day": "2026-02-10", "key": "2024-01-31"}, None]


def test_phone_editor(page, browser):
    # Simulate the native IPC boundary. No access to an installed profile or file.
    page.add_init_script("""
      window.__TAURI__ = { core: {
        Channel: class {},
        invoke: async (name, args) => {
          if (name === 'state_pull') return window.doc ? {status:'unchanged'} : {status:'empty',etag:'empty'};
          if (name === 'state_push') { window.doc = JSON.parse(args.body); return {status:'ok',etag:'saved'}; }
          if (name === 'phone_start') { window.channel = args.channel;
            return {qr:'<svg xmlns="http://www.w3.org/2000/svg"/>',seconds:3600}; }
          if (name === 'phone_reply') window.reply = args.result;
          if (name === 'phone_stop') window.stopped = true;
        }
      }};
    """)
    boot(page, make_state([task("one", WED, title="Einkauf"), karate()]))
    page.click("#menuBtn")
    page.click("#phoneMenu")
    page.click("#phoneStart")
    expect(page.locator("#phoneQr")).to_be_visible()

    def request(body):
        return page.evaluate("""async body => {
          window.reply = null;
          await window.channel.onmessage({body, id:'req'});
          return window.reply;
        }""", body)

    def serve(route):
        path = route.request.url.split("/")[-1]
        if path == "tasks":
            assert route.request.headers.get("x-woche-phone") == "test-token"
            route.fulfill(json=request(route.request.post_data_json))
        else:
            route.fulfill(path=PHONE / (path or "phone.html"),
                          content_type="application/javascript" if path else "text/html; charset=utf-8")

    mobile = browser.new_page(viewport={"width": 360, "height": 780})
    try:
        mobile.route("http://phone.test/**", serve)
        mobile.goto("http://phone.test/#test-token")
        mobile.get_by_text("Einkauf").click(timeout=5000)
        mobile.fill("#title", "Markt")
        mobile.select_option("#priority", "high")
        mobile.click("#save")
        expect(mobile.locator("#status")).to_have_text("Auf dem PC gespeichert")
        assert page.evaluate("window.doc.tasks[0].title") == "Markt"
        mobile.click("#add")
        mobile.fill("#title", "Neue Aufgabe")
        mobile.click("#save")
        expect(mobile.locator("#tasks button")).to_have_count(2)
        assert page.evaluate("window.doc.tasks.length") == 3
        assert mobile.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not mobile.evaluate("location.hash || localStorage.length")
        mobile.get_by_text("Markt").click()
        mobile.fill("#title", "Entwurf")
        page.click("#phoneMinimize")
        expect(page.locator("#phoneDialog")).not_to_be_visible()
        expect(page.locator("#phoneActive")).to_be_visible()
        page.evaluate("state.tasks[0].priority = 'low'; saveState()")
        mobile.click("#save")
        expect(mobile.locator("#status")).to_have_text("Auf dem PC gespeichert")
        assert page.evaluate("window.doc.tasks[0].priority") == "low"
        mobile.get_by_text("Entwurf").click()
        mobile.fill("#title", "Neuer Entwurf")
        page.evaluate("state.tasks[0].title = 'Desktop'; saveState()")
        mobile.click("#save")
        expect(mobile.locator("#status")).to_contain_text("inzwischen geändert")
        assert mobile.input_value("#title") == "Neuer Entwurf"
        assert page.evaluate("state.tasks[0].title") == "Desktop"
        result = request({"action": "list", "day": FRI})
        base = result["tasks"][0]
        assert base["series"] and "sessions" not in result and "meta" not in base
        change = {"action": "save", "base": base, "changeId": "123456789",
                  "fields": dict(base, title="Nur Freitag", done=True)}
        assert request(change)["tasks"][0]["title"] == "Nur Freitag"
        assert not page.evaluate("state.tasks[1].done")
        assert page.evaluate("state.tasks[1].title") == "Karate der Kinder"
        create = {"action": "save", "changeId": "1234567-88", "fields": dict(base, title="Nur einmal")}
        assert request(create)["tasks"] == request(create)["tasks"]
        assert page.evaluate("state.tasks.filter(t => t.title === 'Nur einmal').length") == 1
        assert "error" in request({"action": "delete"})
        assert "error" in request(dict(change, fields=dict(base, estimate=-5)))
        page.click("#phoneActive")
        page.click("#phoneClose")
        page.wait_for_function("window.stopped")
        assert request({"action": "list"}) is None
        assert not page.errors
    finally:
        mobile.close()
