"""Lokale Symbole, sichere Schlüssel und einmalige Vererbung."""
import hashlib
from conftest import make_state, stored, task
from test_triage import boot


def test_catalog(page):
    boot(page, make_state([]))
    keys = page.evaluate('''async () => {
      const {ICONS, ICON_KEYS, renderIcon} = await import('/js/icons.js');
      for (const key of ICON_KEYS) {
        const {label, keywords, path} = ICONS[key];
        const box = document.createElement('div');
        box.innerHTML = renderIcon(key);
        if (!label || !keywords || !path || !(box.querySelector('path').getTotalLength() > 0)) throw Error(key);
      }
      for (const key of ['constructor', '__proto__', '<img onerror=alert(1)>']) {
        if (renderIcon(key)) throw Error(key);
      }
      return [...ICON_KEYS];
    }''')
    assert len(keys) == 200
    assert hashlib.sha256(','.join(keys[:80]).encode()).hexdigest() == '61fc621853a225cfa6010fbeef7d0d675425e632bc31ba5359788604bbca057b'


def test_icon_copy_and_normalization(page):
    boot(page, make_state([task('a', '2026-11-18')]))
    assert page.evaluate('''async () => {
      const g = await import('/js/goals.js');
      const i = await import('/js/ideas.js');
      const m = await import('/js/state-model.js');
      const idea = i.createIdea({id:'i', title:'Lesen', icon:'book'});
      const {goal} = g.convertIdeaToGoal(idea);
      const copies = Array.from({length:3}, () => g.taskDraftFromGoal(goal));
      goal.icon = 'star';
      return [i.taskDraftFromIdea(idea).icon, ...copies.map(t => t.icon), ...['future-1','<bad>',42].map(icon =>
        m.normalizeState({...state, tasks:[{...state.tasks[0],icon}]}).tasks[0].icon)];
    }''') == ['book'] * 4 + ['future-1', None, None]


def test_picker(page):
    boot(page, make_state([task('a', '2026-11-18')]), query='?view=week')
    page.evaluate("openTaskDialog('a')")
    page.click('#taskIcon summary')
    picker = page.locator('#taskIcon select')
    assert picker.locator('option').count() == 16
    picker.select_option('Glaube & Gebet')
    assert page.locator('#taskIcon .icon-grid button').count() >= 8
    assert page.locator('#taskIcon [data-icon="mosque"]').count() == 1
    picker.select_option('')
    page.fill('#taskIcon input', 'buch')
    page.press('#taskIcon input', 'Enter')
    page.click('#saveTaskBtn')
    assert stored(page)['tasks'][0]['icon'] == 'book'
    assert page.locator('#board .task-title .record-icon').count() == 1
    page.evaluate("openTaskDialog('a')")
    page.click('#taskIcon summary')
    page.click('#taskIcon [data-icon=""]')
    page.click('#saveTaskBtn')
    assert stored(page)['tasks'][0]['icon'] is None


def test_idea_goal_task_copy(page):
    boot(page, make_state([], ideas=[{'id': 'i', 'title': 'Lesen'}]), query='?view=ideas')
    page.locator('[data-idea-action="edit"]:visible').first.click()
    page.click('#ideaIcon summary')
    page.click('#ideaIcon [data-icon="book"]')
    page.click('#saveIdeaBtn')
    page.locator('[data-idea-action="to-goal"]').first.click()
    card = page.locator('.goal-card').first
    card.locator('[data-goal-action="add-task"]').click()
    assert page.get_attribute('#taskIcon', 'data-key') == 'book'
    page.fill('#taskTitle', 'Kapitel eins')
    page.click('#saveTaskBtn')
    card.locator('[data-goal-action="edit"]').click()
    page.click('#goalIcon summary')
    page.click('#goalIcon [data-icon="star"]')
    page.click('#saveGoalBtn')
    assert stored(page)['ideas'][0]['icon'] == 'star'
    assert stored(page)['tasks'][0]['icon'] == 'book'
