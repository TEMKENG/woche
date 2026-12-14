"""Revisionen und Merge (Stufe 1 der Synchronisierungsanalyse).

Der Rechenkern (sync-merge.js) wird direkt im Browser importiert; die
Mehr-Tab-Fälle laufen mit zwei Seiten im selben Browserkontext, also mit
einem gemeinsamen localStorage wie zwei echte Tabs.
"""
from __future__ import annotations

import json

from conftest import BASE, DEVICE_KEY, STORAGE_KEY, make_state, open_app, stored, task, wait_for_condition

MODULE = "/js/sync-merge.js"


def run(page, body: str, arg=None):
    """Führt `body` mit den Exporten von sync-merge.js als `m` aus."""
    script = f"async (arg) => {{ const m = await import('{MODULE}'); {body} }}"
    return page.evaluate(script, arg)


def rec(id_, stamps=None, **fields):
    record = {"id": id_, **fields}
    if stamps is not None:
        record["meta"] = {"rev": 1, "updatedAt": max(stamps.values(), default=0), "fields": stamps}
    return record


# --- Rechenkern ---------------------------------------------------------------

def test_stamping_marks_only_changed_fields(page):
    open_app(page)
    result = run(page, """
        const base = { tasks: [{ id: 'a', title: 'Alt', day: '2026-11-09', meta: { rev: 1, updatedAt: 5, fields: { title: 5, day: 5 } } }], sessions: [], ideas: [] };
        const current = JSON.parse(JSON.stringify(base));
        current.tasks[0].title = 'Neu';
        current.tasks.push({ id: 'b', title: 'Frisch', day: '2026-11-10' });
        current.sessions = [];
        m.stampChanges(current, base, 100);
        return current;
    """)
    a, b = result["tasks"]
    assert a["meta"]["fields"] == {"title": 100, "day": 5}
    assert a["meta"]["rev"] == 2 and a["meta"]["updatedAt"] == 100
    assert b["meta"]["fields"] == {"title": 100, "day": 100}


def test_removed_record_leaves_a_tombstone(page):
    open_app(page)
    result = run(page, """
        const base = { tasks: [{ id: 'a', title: 'A', day: '2026-11-09' }], sessions: [], ideas: [] };
        const current = { tasks: [], sessions: [], ideas: [] };
        m.stampChanges(current, base, 42);
        return current.tombstones;
    """)
    assert result["tasks"] == {"a": 42}


def test_changes_to_different_fields_are_both_kept(page):
    open_app(page)
    base = rec("a", {"title": 1, "day": 1}, title="Alt", day="2026-11-09")
    local = rec("a", {"title": 10, "day": 1}, title="Titel lokal", day="2026-11-09")
    remote = rec("a", {"title": 1, "day": 20}, title="Alt", day="2026-11-12")
    result = run(page, "return m.mergeRecord('ideas', arg[0], arg[1], arg[2]);", [local, remote, base])
    assert result["record"]["title"] == "Titel lokal"
    assert result["record"]["day"] == "2026-11-12"
    assert result["conflicts"] == []


def test_same_field_on_both_sides_newer_wins_and_is_reported(page):
    open_app(page)
    base = rec("a", {"title": 1}, title="Alt")
    local = rec("a", {"title": 30}, title="Lokal neuer")
    remote = rec("a", {"title": 20}, title="Remote älter")
    result = run(page, "return m.mergeRecord('ideas', arg[0], arg[1], arg[2]);", [local, remote, base])
    assert result["record"]["title"] == "Lokal neuer"
    [conflict] = result["conflicts"]
    assert conflict["field"] == "title"
    assert conflict["kept"] == "Lokal neuer" and conflict["discarded"] == "Remote älter"
    assert conflict["keptSide"] == "local"


def test_merge_is_symmetric(page):
    open_app(page)
    a = {"tasks": [rec("x", {"title": 5, "day": 9}, title="A", day="2026-11-10", estimate=30)],
         "sessions": [], "ideas": []}
    b = {"tasks": [rec("x", {"title": 7, "day": 3}, title="B", day="2026-11-11", estimate=30),
                   rec("y", {"title": 1}, title="Nur B", day="2026-11-11")], "sessions": [], "ideas": []}
    result = run(page, """
        const left = m.mergeStates(arg[0], arg[1], null, { now: 100 }).state;
        const right = m.mergeStates(arg[1], arg[0], null, { now: 100 }).state;
        const ids = (s) => s.tasks.map((t) => t.id).sort();
        const byId = (s) => Object.fromEntries(s.tasks.map((t) => [t.id, t]));
        return { same: m.sharedFingerprint({ ...left, tasks: Object.values(byId(left)) }) !== null
                   && JSON.stringify(byId(left)) === JSON.stringify(Object.fromEntries(Object.entries(byId(right)).sort())),
                 left: byId(left), ids: ids(left) };
    """, [a, b])
    assert result["ids"] == ["x", "y"]
    assert result["left"]["x"]["title"] == "B"            # Titel: Stempel 7 > 5
    assert result["left"]["x"]["day"] == "2026-11-10"      # Tag: Stempel 9 > 3


def test_tombstone_beats_stale_record_but_not_explicit_restore(page):
    open_app(page)
    result = run(page, """
        const stale = { tasks: [{ id: 'a', title: 'A', day: '2026-11-09', meta: { rev: 3, updatedAt: 50, fields: { title: 50 } } }], sessions: [], ideas: [] };
        const deleted = { tasks: [], sessions: [], ideas: [], tombstones: { tasks: { a: 100 } } };
        const first = m.mergeStates(stale, deleted, null, { now: 200 });
        const restored = JSON.parse(JSON.stringify(stale));
        m.markRestored(restored.tasks[0], 150);
        const second = m.mergeStates(restored, deleted, null, { now: 200 });
        return { first: first.state.tasks.length, second: second.state.tasks.length,
                 tombstoneAfterRestore: second.state.tombstones.tasks.a || null };
    """)
    assert result == {"first": 0, "second": 1, "tombstoneAfterRestore": None}


def test_change_after_deletion_is_reported_not_resurrected(page):
    open_app(page)
    result = run(page, """
        const edited = { tasks: [{ id: 'a', title: 'Später bearbeitet', day: '2026-11-09', meta: { rev: 4, updatedAt: 300, fields: { title: 300 } } }], sessions: [], ideas: [] };
        const deleted = { tasks: [], sessions: [], ideas: [], tombstones: { tasks: { a: 100 } } };
        return m.mergeStates(edited, deleted, null, { now: 400 });
    """)
    assert result["state"]["tasks"] == []
    [conflict] = result["conflicts"]
    assert conflict["deleted"] is True and conflict["record"]["title"] == "Später bearbeitet"


def test_series_occurrences_merge_per_occurrence(page):
    open_app(page)
    rule = {"type": "daily", "interval": 1, "weekdays": [], "until": None}
    local = rec("s", {"title": 1, "repeat": 1}, title="Serie", day="2026-11-09",
                repeat={**rule, "occurrences": {"2026-11-10": {"done": True, "completedAt": 5, "spent": 0}}})
    local["meta"]["occ"] = {"2026-11-10": 50}
    remote = rec("s", {"title": 1, "repeat": 1}, title="Serie", day="2026-11-09",
                  repeat={**rule, "occurrences": {"2026-11-11": {"done": False, "completedAt": None, "spent": 0, "skipped": True}}})
    remote["meta"]["occ"] = {"2026-11-11": 60}
    result = run(page, "return m.mergeRecord('tasks', arg[0], arg[1], null).record;", [local, remote])
    assert set(result["repeat"]["occurrences"]) == {"2026-11-10", "2026-11-11"}
    assert result["meta"]["occ"] == {"2026-11-10": 50, "2026-11-11": 60}


def test_sessions_of_deleted_task_are_dropped(page):
    open_app(page)
    result = run(page, """
        const local = { tasks: [], sessions: [], ideas: [], tombstones: { tasks: { a: 100 } } };
        const remote = { tasks: [{ id: 'a', title: 'A', day: '2026-11-09', meta: { rev: 1, updatedAt: 10, fields: {} } }],
                         sessions: [{ id: 's1', taskId: 'a', date: '2026-11-09', seconds: 60, meta: { rev: 1, updatedAt: 10, fields: {} } }], ideas: [] };
        return m.mergeStates(local, remote, null, { now: 200 }).state;
    """)
    assert result["tasks"] == [] and result["sessions"] == []


# --- Schema -------------------------------------------------------------------

def test_unknown_fields_survive_load_and_save(page):
    data = make_state([task("a", "2026-11-09", zukunftsfeld={"x": 1})], zukunftsliste=[1, 2])
    data["sessions"] = [{"id": "s1", "taskId": "a", "date": "2026-11-09", "seconds": 60,
                         "endedAt": "2026-11-09T10:00:00Z", "quelle": "uhr"}]
    open_app(page, data)
    page.evaluate("() => { taskById('a').title = 'Geändert'; saveState(); }")
    saved = stored(page)
    assert saved["zukunftsliste"] == [1, 2]
    assert saved["tasks"][0]["zukunftsfeld"] == {"x": 1}
    assert saved["sessions"][0]["quelle"] == "uhr"
    assert saved["tasks"][0]["meta"]["fields"]["title"] > 0


def test_timer_and_focus_are_device_local(page):
    open_app(page, make_state([task("a", "2026-11-09")]))
    page.evaluate("() => { const s = window.state; s.activeTimer = { taskId: 'a', startedAt: Date.now() }; saveState(); }")
    shared = json.loads(page.evaluate("k => localStorage.getItem(k)", STORAGE_KEY))
    device = json.loads(page.evaluate("k => localStorage.getItem(k)", DEVICE_KEY))
    assert "activeTimer" not in shared and "focusTaskId" not in shared
    assert device["activeTimer"]["taskId"] == "a"


# --- Mehrere Tabs ---------------------------------------------------------------

def two_tabs(context, state):
    first = context.new_page()
    open_app(first, state)
    second = context.new_page()
    second.goto(f"{BASE}/")
    return first, second


def test_two_tabs_changing_different_fields_keep_both(context):
    first, second = two_tabs(context, make_state([task("a", "2026-11-09", title="Start")]))
    first.evaluate("() => { taskById('a').title = 'Titel aus Tab 1'; saveState(); renderAll(); }")
    wait_for_condition(second, "() => taskById('a').title === 'Titel aus Tab 1'")
    second.evaluate("() => { taskById('a').estimate = 75; saveState(); renderAll(); }")
    wait_for_condition(first, "() => taskById('a').estimate === 75")
    for tab in (first, second):
        saved = stored(tab)["tasks"][0]
        assert (saved["title"], saved["estimate"]) == ("Titel aus Tab 1", 75)


def test_save_rereads_storage_and_merges_a_write_it_missed(page):
    """T7: Zwischen dem Schreiben eines anderen Tabs und dessen Ereignis speichert dieser Tab."""
    open_app(page, make_state([task("a", "2026-11-09", title="Start"), task("b", "2026-11-10")]))
    page.evaluate("() => { taskById('a').notes = 'x'; saveState(); }")
    # Ein anderer Tab schreibt, ohne dass hier ein storage-Ereignis ankommt.
    page.evaluate("""(key) => {
        const doc = JSON.parse(localStorage.getItem(key));
        const a = doc.tasks.find((t) => t.id === 'a');
        a.title = 'Von woanders';
        a.meta.fields.title = Date.now() + 1000;
        a.meta.updatedAt = Date.now() + 1000;
        a.meta.rev += 1;
        localStorage.setItem(key, JSON.stringify(doc));
    }""", STORAGE_KEY)
    page.evaluate("() => { taskById('b').day = '2026-11-12'; saveState(); }")
    saved = {t["id"]: t for t in stored(page)["tasks"]}
    assert saved["a"]["title"] == "Von woanders"
    assert saved["b"]["day"] == "2026-11-12"
    assert page.evaluate("taskById('a').title") == "Von woanders"


def test_two_tabs_settle_without_writing_back_and_forth(context):
    first, second = two_tabs(context, make_state([task("a", "2026-11-09")]))
    for tab in (first, second):
        tab.evaluate("""(key) => {
            window.__writes = 0;
            const original = Storage.prototype.setItem;
            Storage.prototype.setItem = function (k, v) { if (k === key) window.__writes += 1; return original.call(this, k, v); };
        }""", STORAGE_KEY)
    first.evaluate("() => { taskById('a').title = 'Eins'; saveState(); }")
    second.evaluate("() => { taskById('a').notes = 'Zwei'; saveState(); }")
    first.wait_for_timeout(800)
    total = first.evaluate("window.__writes") + second.evaluate("window.__writes")
    assert total <= 4
    for tab in (first, second):
        saved = stored(tab)["tasks"][0]
        assert (saved["title"], saved["notes"]) == ("Eins", "Zwei")


def test_deleted_in_other_tab_stays_deleted_after_save_here(context):
    first, second = two_tabs(context, make_state([task("a", "2026-11-09"), task("b", "2026-11-09")]))
    first.evaluate("() => { const s = window.state; s.tasks = s.tasks.filter((t) => t.id !== 'a'); saveState(); renderAll(); }")
    wait_for_condition(second, "() => taskById('a') === null")
    second.evaluate("() => { taskById('b').title = 'B neu'; saveState(); }")
    assert [t["id"] for t in stored(second)["tasks"]] == ["b"]
    assert "a" in stored(second)["tombstones"]["tasks"]


# --- Import ---------------------------------------------------------------------

def test_import_can_merge_instead_of_replace(page, tmp_path):
    open_app(page, make_state([task("hier", "2026-11-09")]))
    file = tmp_path / "import.json"
    file.write_text(json.dumps(make_state([task("dort", "2026-11-10")])), encoding="utf-8")
    page.set_input_files("#importInput", str(file))
    page.locator("#importPreviewDialog").wait_for(state="visible")
    page.locator("#importMergeBtn").click()
    assert sorted(t["id"] for t in stored(page)["tasks"]) == ["dort", "hier"]
    assert "Zusammengeführt" in page.text_content("#toast")


def test_import_replace_wins_against_other_tabs(context, tmp_path):
    first, second = two_tabs(context, make_state([task("alt", "2026-11-09")]))
    file = tmp_path / "import.json"
    file.write_text(json.dumps(make_state([task("neu", "2026-11-10")])), encoding="utf-8")
    first.set_input_files("#importInput", str(file))
    first.locator("#importPreviewDialog").wait_for(state="visible")
    first.locator("#importConfirmBtn").click()
    wait_for_condition(second, "() => taskById('neu') !== null && taskById('alt') === null")
    second.evaluate("() => { taskById('neu').notes = 'später'; saveState(); }")
    assert [t["id"] for t in stored(first)["tasks"]] == ["neu"]


def test_cancel_done_reactivation_and_legacy_writeback(page):
    open_app(page)
    result = run(page, '''
      const {normalizeState} = await import('/js/state-model.js');
      const normalize = t => normalizeState({version:1, tasks:[t]}).tasks[0];
      const merge = (a,b) => normalize(m.mergeRecord('tasks',a,b).record);
      const base = normalize(arg);
      const cancel = {...base, cancelledAt:200, meta:{fields:{cancelledAt:200}}};
      const complete = at => ({...base, done:true, completedAt:at, meta:{fields:{done:at, completedAt:at}}});
      const restored = {tasks:[{...cancel, cancelledAt:null}]};
      m.stampChanges(restored, {tasks:[cancel]}, 400);
      const old = m.passThrough({id:base.id, title:'Alt', done:false}, cancel, new Set(['id','title','done']));
      return [merge(cancel,complete(100)), merge(complete(100),cancel),
              merge(cancel,complete(300)), merge(complete(300),cancel),
              merge(restored.tasks[0],cancel), merge(cancel,restored.tasks[0]), normalize(old)]
             .map(t => [t.done,t.cancelledAt,t.completedAt]);
    ''', task('a', '2026-11-18'))
    assert result == [[False, 200, None]] * 2 + [[True, None, 300]] * 2 + [[False, None, None]] * 2 + [[False, 200, None]]


def test_legacy_icon_writeback_and_clear(page):
    open_app(page)
    assert run(page, '''
      const newer = {...arg, icon:'future-1', meta:{fields:{icon:100}}};
      const old = m.passThrough({id:arg.id, title:'Alt'}, newer, new Set(['id','title']));
      const cleared = {tasks:[{...old, icon:null}]};
      m.stampChanges(cleared, {tasks:[old]}, 200);
      const merge = (a,b) => m.mergeRecord('tasks',a,b).record.icon;
      return [old.icon, merge(old, cleared.tasks[0]), merge(cleared.tasks[0], old)];
    ''', task('a', '2026-11-18')) == ['future-1', None, None]
