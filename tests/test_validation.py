"""Zod checks at load and import boundaries, without touching live data."""
from conftest import make_state, open_app, task


def test_legacy_and_future_fields(page):
    open_app(page, make_state([]))
    record = task('a', '2026-11-18', future={'custom': True})
    result = page.evaluate('''task => prepareImport({app: 'woche', version: '1', state: {
        tasks: [task], sessions: [{taskId: task.id, seconds: '60'}]
    }})''', record)
    assert result['tasks'][0]['future'] == {'custom': True}
    assert result['sessions'][0]['seconds'] == 60
    assert result['ideas'] == []


def test_invalid_imports(page):
    open_app(page, make_state([]))
    errors = page.evaluate('''task => [
      null, {app:'other'}, {version:1, state:{version:2, tasks:[]}}, {tasks:{}},
      {tasks:[], sessions:false}, {tasks:[], ideas:5}, {tasks:[], categoryDefinitions:{}},
      {tasks:[{...task, title:'   '}]}, {tasks:[task], sessions:[{taskId:task.id, seconds:true}]},
      {tasks:[], activeTimer:{taskId:'missing'}}
    ].map(input => { try { prepareImport(input); return ''; } catch(e) { return e.message; } })''',
                           task('a', '2026-11-18'))
    expected = ['Datenobjekt', 'nicht aus woche', 'Exportversion', 'Aufgabenliste',
                'Zeiterfassungsliste', 'Ideenliste', 'Kategorienliste', 'Titel', 'Zeiterfassung', 'Timer']
    for message, part in zip(errors, expected, strict=True):
        assert part in message


def test_load_skips_bad_records(page):
    open_app(page, make_state([]))
    result = page.evaluate('''async task => {
      const {normalizeState} = await import('/js/state-model.js');
      return normalizeState({tasks:[null, {title:42}, task], ideas:[{id:'!',title:'bad'}],
        sessions:[{taskId:task.id, seconds:'Infinity'}]});
    }''', task('a', '2026-11-18'))
    assert [item['id'] for item in result['tasks']] == ['a']
    assert not result['ideas'] and not result['sessions']


def test_import_keeps_icon_and_cancellation(page):
    open_app(page, make_state([]))
    record = task('a', '2026-11-18', icon='book', cancelledAt=1795000000000)
    imported = page.evaluate('task => prepareImport({version:1, tasks:[task]}).tasks[0]', record)
    assert imported['icon'] == 'book'
    assert imported['cancelledAt'] == record['cancelledAt']
    assert not imported['done']
