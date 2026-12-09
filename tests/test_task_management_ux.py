"""Aufgabenplanung, Kategorien und Titelkopie in der echten Anwendungsoberfläche."""
from datetime import date

import pytest

from conftest import make_state, open_app, show_view, stored, task

TODAY = date.today().isoformat()


def sample():
    return make_state([
        task('planned', TODAY, title='Geplante Aufgabe', goalId='g1'),
        task('pool', None, title='Ungeplante Aufgabe', goalId='g1'),
        task('done', TODAY, title='Erledigte Aufgabe', goalId='g1', done=True),
        task('idea-task', None, title='Ideenaufgabe', ideaId='i1'),
    ], ideas=[
        dict(id='g1', title='Großes Ziel', kind='goal', goalStatus='active', category='arbeit'),
        dict(id='i1', title='Meine Idee', category='arbeit'),
    ])


def manager(page):
    page.click('#menuBtn')
    page.click('[data-action="categories"]')
    return page.locator('#categoryDialog')


@pytest.mark.parametrize('view,parent', [('goals', 'goal'), ('ideas', 'idea')])
def test_parent_task_defaults_to_unscheduled(page, view, parent):
    open_app(page, sample())
    show_view(page, view)
    page.locator(f'[data-{parent}-action="add-task"]').first.click()
    assert page.locator('[name="scheduleMode"][value="unscheduled"]').is_checked()
    assert not page.locator('#taskDayDetails').is_visible()
    page.fill('#taskTitle', 'Bewusst noch ohne Tag')
    page.click('#saveTaskBtn')
    saved = next(t for t in stored(page)['tasks'] if t['title'] == 'Bewusst noch ohne Tag')
    assert saved['day'] is None
    assert saved['time'] is None
    assert saved['repeat'] is None
    assert saved[parent + 'Id'] in ('g1', 'i1')
    # Editing existing scheduled work never silently unplans it.
    if view == 'goals':
        page.click('[data-goal-open-task="planned"]')
        assert page.locator('[name="scheduleMode"][value="scheduled"]').is_checked()


def test_category_create_rename_archive_and_reload(page):
    open_app(page, sample())
    dialog = manager(page)
    page.fill('#newCategoryName', 'Ehrenamt')
    page.click('#categoryCreateForm button')
    categories = stored(page)['categoryDefinitions']
    key = next(c['id'] for c in categories if c['label'] == 'Ehrenamt')
    row = dialog.locator(f'[data-category-row="{key}"]')
    row.locator('input').fill('Gemeinschaft <3')
    row.locator('[data-category-save]').click()
    assert page.evaluate("async () => { const m = await import('/js/quick-entry.js'); return m.resolveCategoryTag('Gemeinschaft'); }") == key
    dialog.locator('[data-close-dialog]').last.click()
    show_view(page, 'goals')
    page.click('[data-goal-open-task="planned"]')
    page.select_option('#taskCategory', key)
    page.click('#saveTaskBtn')
    manager(page)
    page.click(f'[data-category-archive="{key}"]')
    assert next(t for t in stored(page)['tasks'] if t['id'] == 'planned')['category'] == key
    assert page.locator(f'#taskCategory option[value="{key}"]').is_disabled()
    page.reload()
    show_view(page, 'goals')
    page.click('[data-goal-open-task="planned"]')
    assert page.input_value('#taskCategory') == key
    page.click('#saveTaskBtn')
    assert next(t for t in stored(page)['tasks'] if t['id'] == 'planned')['category'] == key
    manager(page)
    page.click(f'[data-category-archive="{key}"]')
    assert not page.locator(f'#taskCategory option[value="{key}"]').is_disabled()
    # Renaming a built-in also preserves all old assignments.
    row = page.locator('[data-category-row="arbeit"]')
    row.locator('input').fill('Beruf')
    row.locator('[data-category-save]').click()
    assert page.evaluate("state.ideas.find(i=>i.id==='g1').category") == 'arbeit'
    assert not page.errors


@pytest.mark.parametrize('view,expected', [('goals', 'Geplante Aufgabe\nUngeplante Aufgabe\nErledigte Aufgabe'), ('ideas', 'Ideenaufgabe')])
def test_copy_titles_includes_all_statuses(page, view, expected):
    open_app(page, sample())
    page.evaluate("Object.defineProperty(navigator, 'clipboard', {configurable:true, value:{writeText: async text => {window.copiedTitles=text}}})")
    show_view(page, view)
    page.click('[data-copy-titles]')
    page.wait_for_function('window.copiedTitles !== undefined')
    assert page.evaluate('window.copiedTitles') == expected


def test_copy_fallback_and_large_goal_groups(page):
    data = sample()
    data['tasks'] += [task(f'many-{n}', None, title=f'Weiterer Schritt {n}', goalId='g1') for n in range(60)]
    open_app(page, data)
    show_view(page, 'goals')
    assert page.locator('[data-task-group="g1:done"]').get_attribute('open') is None
    group = page.locator('[data-task-group="g1:pool"]')
    assert group.locator('li').count() == 61
    assert group.locator('ul').evaluate('(el) => el.scrollHeight > el.clientHeight')
    group.locator('summary').click()
    page.evaluate('renderAll()')
    assert page.locator('[data-task-group="g1:pool"]').get_attribute('open') is None
    page.evaluate("Object.defineProperty(navigator, 'clipboard', {configurable:true, value:{writeText: async () => {throw Error('denied')}}})")
    page.click('[data-copy-titles]')
    assert page.locator('#copyTitlesDialog').is_visible()
    assert len(page.input_value('#copyTitlesText').splitlines()) == 63


def test_category_merge_and_schema_v1_roundtrip(page):
    open_app(page, sample())
    result = page.evaluate('''async () => {
      const m = await import('/js/sync-merge.js');
      const model = await import('/js/state-model.js');
      const base = model.normalizeState({...state, categoryDefinitions:[{id:'cat-example',label:'Alt',archived:false}]});
      const left = m.clone(base), right = m.clone(base);
      left.categoryDefinitions[0].label = 'Neuer Name';
      right.categoryDefinitions[0].archived = true;
      right.categoryDefinitions.push({id:'cat-other',label:'Weitere',archived:false});
      m.stampChanges(left, base, 100); m.stampChanges(right, base, 200);
      const merged = m.mergeStates(left, right, base).state;
      merged.tasks[0].category = 'cat-example';
      const normalized = model.normalizeState(m.sharedDocument(merged));
      return {categories:normalized.categoryDefinitions, category:normalized.tasks[0].category,version:normalized.version,
        device: 'activeTimer' in m.sharedDocument(merged)};
    }''')
    assert result['categories'][0]['label'] == 'Neuer Name'
    assert result['categories'][0]['archived'] is True
    assert len(result['categories']) == 2
    assert result['category'] == 'cat-example'
    assert result['version'] == 1
    assert result['device'] is False


@pytest.mark.parametrize('width', [390, 1440])
@pytest.mark.parametrize('theme', ['light', 'dark'])
def test_planning_cards_keep_labels_inside_at_all_sizes(page, width, theme):
    page.set_viewport_size({'width': width, 'height': 1000})
    open_app(page, sample())
    page.evaluate('(theme) => document.documentElement.dataset.theme = theme', theme)
    show_view(page, 'goals')
    # Narrow screens show the goal index first; choosing a goal opens its detail.
    page.click('[data-goal-select="g1"]')
    page.click('[data-goal-action="add-task"]')
    issues = page.locator('#taskScheduleMode label').evaluate_all('''labels => labels.flatMap(label => {
      const box = label.getBoundingClientRect(), radio = label.querySelector('input').getBoundingClientRect();
      const text = label.querySelector('span').getBoundingClientRect();
      return radio.width > 24 || text.right > box.right || text.left < box.left ? ['overflow'] : [];
    })''')
    assert issues == []
    assert page.locator('#taskDialog').evaluate('(el) => el.scrollWidth <= el.clientWidth')


@pytest.mark.parametrize('theme', ['light', 'dark'])
def test_contrast_across_views_and_new_dialogs(page, theme):
    from axe_playwright_python.sync_playwright import Axe
    open_app(page, sample())
    page.evaluate('(theme) => document.documentElement.dataset.theme = theme', theme)
    page.add_style_tag(content='*,*::before,*::after{transition:none!important;animation:none!important}')
    def contrast():
        violations = Axe().run(page).response['violations']
        return [v for v in violations if v['id'] == 'color-contrast']
    for view in ['day', 'week', 'calendar', 'review', 'ideas', 'goals']:
        show_view(page, view)
        assert contrast() == [], (theme, view)
    page.click('[data-goal-action="add-task"]')
    assert contrast() == [], (theme, 'task-dialog')
    page.keyboard.press('Escape')
    page.click('[data-goal-action="dashboard"]')
    page.wait_for_selector('#dashboardDialog[open]')
    assert contrast() == [], (theme, 'cockpit')
    page.keyboard.press('Escape')
    show_view(page, 'ideas')
    page.click('[data-idea-action="dashboard"]')
    assert contrast() == [], (theme, 'idea-cockpit')
    page.keyboard.press('Escape')
    manager(page)
    assert contrast() == [], (theme, 'categories')


def test_custom_category_reaches_other_tabs(page, context):
    from conftest import BASE, wait_for_condition
    open_app(page, sample())
    other = context.new_page()
    other.goto(BASE)
    manager(page)
    page.fill('#newCategoryName', 'Gemeinsame Kategorie')
    page.click('#categoryCreateForm button')
    key = next(c['id'] for c in stored(page)['categoryDefinitions'] if c['label'] == 'Gemeinsame Kategorie')
    wait_for_condition(other, 'key => Array.from(document.querySelectorAll("#taskCategory option")).some(o=>o.value===key)', key)
    assert other.locator(f'#taskCategory option[value="{key}"]').inner_text() == 'Gemeinsame Kategorie'
    row = page.locator(f'[data-category-row="{key}"]')
    row.locator('input').fill('Neuer gemeinsamer Name')
    row.locator('[data-category-save]').click()
    wait_for_condition(other, 'key => document.querySelector(`#taskCategory option[value="${key}"]`).textContent === "Neuer gemeinsamer Name"', key)
    other.close()


def test_copy_uses_real_browser_clipboard(page, context):
    context.grant_permissions(['clipboard-read', 'clipboard-write'])
    open_app(page, sample())
    show_view(page, 'goals')
    page.click('[data-copy-titles]')
    page.wait_for_function("document.getElementById('toast').textContent.includes('Aufgabentitel kopiert')")
    # The Windows clipboard returns plain text with CRLF line endings; the copied lines are what matter.
    copied = page.evaluate('navigator.clipboard.readText()').replace('\r\n', '\n')
    assert copied == 'Geplante Aufgabe\nUngeplante Aufgabe\nErledigte Aufgabe'


def test_linking_new_draft_defaults_to_unplanned(page):
    open_app(page, sample())
    page.evaluate('openTaskDialog()')
    page.select_option('#taskGoal', 'g1')
    assert page.locator('[name="scheduleMode"][value="unscheduled"]').is_checked()


def test_category_import_preserves_assignments_without_changing_live_catalog(page):
    open_app(page, sample())
    result = page.evaluate('''() => {
      const doc = JSON.parse(JSON.stringify(state));
      doc.categoryDefinitions = [{id:'cat-import',label:'Importierter Name',archived:true}];
      doc.tasks[0].category = 'cat-import';
      const imported = prepareImport(doc);
      let rejected = false;
      try { prepareImport({...doc, categoryDefinitions:{}}); } catch { rejected = true; }
      return {category: imported.tasks[0].category, definitions:imported.categoryDefinitions,
        liveChanged: Object.hasOwn(CATEGORIES, 'cat-import'), rejected};
    }''')
    assert result['category'] == 'cat-import'
    assert result['definitions'][0]['label'] == 'Importierter Name'
    assert result['liveChanged'] is False
    assert result['rejected'] is True


def test_goal_group_state_survives_refresh_in_same_event_loop(page):
    open_app(page, sample())
    show_view(page, 'goals')
    # Reproduce the race without giving queued native toggle events a turn.
    result = page.evaluate('''() => {
      const states = [];
      for (let i = 0; i < 20; i++) {
        const group = document.querySelector('[data-task-group="g1:pool"]');
        group.querySelector('summary').click();
        const expected = group.open;
        renderAll();
        states.push(document.querySelector('[data-task-group="g1:pool"]').open === expected);
      }
      return states;
    }''')
    assert result == [True] * 20


def test_copy_titles_follows_filter_and_groups(page):
    data = sample()
    data['tasks'] += [task(f'f-{n}', None, title=f'Filterbar {n}', goalId='g1') for n in range(8)]
    open_app(page, data)
    page.evaluate("Object.defineProperty(navigator, 'clipboard', {configurable:true, value:{writeText: async text => {window.copiedTitles=text}}})")
    show_view(page, 'goals')
    page.fill('[data-parent-task-filter="g1"]', 'Filterbar 3')
    page.click('[data-copy-titles]')
    page.wait_for_function('window.copiedTitles !== undefined')
    assert page.evaluate('window.copiedTitles') == 'Filterbar 3'
    page.fill('[data-parent-task-filter="g1"]', '')
    page.evaluate('window.copiedTitles = undefined')
    planned = page.locator('[data-task-group="g1:planned"]')
    planned.locator('[data-copy-group]').click()
    page.wait_for_function('window.copiedTitles !== undefined')
    assert page.evaluate('window.copiedTitles') == 'Geplante Aufgabe'
    assert planned.get_attribute('open') is not None
    page.evaluate('window.copiedTitles = undefined')
    page.locator('[data-task-group="g1:pool"] [data-copy-group]').click()
    page.wait_for_function('window.copiedTitles !== undefined')
    lines = page.evaluate('window.copiedTitles').split('\n')
    assert lines[0] == 'Ungeplante Aufgabe' and len(lines) == 9
    page.evaluate('window.copiedTitles = undefined')
    done = page.locator('[data-task-group="g1:done"]')
    was_open = done.evaluate('(el) => el.open')
    done.locator('[data-copy-group]').click()
    page.wait_for_function('window.copiedTitles !== undefined')
    assert page.evaluate('window.copiedTitles') == 'Erledigte Aufgabe'
    assert done.evaluate('(el) => el.open') == was_open
    assert not page.errors


def test_review_completed_task_opens_details(page):
    open_app(page, sample())
    show_view(page, 'review')
    item = page.locator('#completedList [data-completed-open]').first
    item.click()
    assert page.locator('#taskDialog').is_visible()
    assert page.input_value('#taskTitle') == item.locator('strong').text_content()
    assert not page.errors
