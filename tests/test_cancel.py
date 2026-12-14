"""Stornieren: Anzeige, Planung, Fokus und Zeit bleiben getrennt."""
from conftest import ROOT, make_state, show_view, stored, task
from test_triage import boot

DAY = '2026-11-18'


def test_cancel_reactivate(page):
    boot(page, make_state([task('a', DAY, spent=900), task('b', DAY, dependsOn=['a'])]), query='?view=week')
    page.evaluate("openTaskDialog('a')")
    page.click('#cancelTaskBtn')
    assert '1 Folgeaufgabe freigegeben' in page.locator('body').inner_text()
    assert page.locator('.task-card.is-cancelled').count() == 1
    assert stored(page)['tasks'][0]['cancelledAt']
    assert sum(s['seconds'] for s in stored(page)['sessions']) == 900
    assert page.evaluate('''async day => {
      const f = await import('/js/focus-policy.js');
      const p = await import('/js/plan-impact.js');
      const i = await import('/js/insights.js');
      const ctx = p.buildPlanningContext({ ...state, todayKey: day });
      return [f.focusCandidates(state.tasks, day).map(t => t.id),
              p.statsForDay(ctx, day).openCount, i.completedEntries(state.tasks).length];
    }''', DAY) == [['b'], 1, 0]
    show_view(page, 'review')
    assert page.inner_text('#reviewCancelled') == '1 storniert'
    assert page.inner_text('#reviewDone') == '0'
    page.evaluate("openTaskDialog('a')")
    page.click('#cancelTaskBtn')
    assert stored(page)['tasks'][0]['cancelledAt'] is None
    assert not page.errors


def test_planners_use_open_status():
    for module in ('plan-impact', 'free-time', 'bow-wave', 'deadline', 'leftover-triage', 'focus-policy'):
        text = (ROOT / 'js' / f'{module}.js').read_text(encoding='utf-8')
        assert '!task.done' not in text, module
