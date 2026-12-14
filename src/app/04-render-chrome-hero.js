/* --------------------------------------------------------------------------
   Render: chrome + hero
   -------------------------------------------------------------------------- */

function refreshPlanningContext() {
  const todayKey = isoDate(new Date());
  const frame = loadDayFrame();
  const nowMinutes = minutesNow();
  const horizonEnd = isoDate(addDays(parseISODate(todayKey), 20));
  const byDay = tasksInRange(todayKey, horizonEnd);
  ui.planContext = buildPlanningContext({
    tasks: state.tasks,
    sessions: state.sessions,
    todayKey,
    frame,
    nowMinutes,
    tasksByDay: byDay,
    spentOf: getTaskSeconds,
  });
  return ui.planContext;
}

function getPlanningContext() {
  return ui.planContext || refreshPlanningContext();
}

/**
 * Renders the content of one view from the current indices and planning
 * context. Hidden views are not rendered: applyView() renders a view when it
 * is shown, so it is always drawn from the latest state.
 */
function renderViewContent(view) {
  if (view === "day") {
    renderDayView();
    renderDayRhythmHint();
  }
  if (view === "week") {
    renderHero();
    renderFocus();
    renderBoard();
    renderForecast();
    renderRhythm();
    renderWeekPoolButton();
  }
  if (dom.poolDialog && dom.poolDialog.open) renderPoolDialog();
  if (view === "review") renderReview();
  if (view === "calendar") renderCalendar();
  if (view === "ideas") renderIdeas();
  if (view === "goals") renderGoals();
}

/**
 * One render pass. Shared indices and the planning context are built once;
 * only the visible view is drawn. `allViews` draws every view (tests, debug).
 */
function renderAll(options = {}) {
  refreshCategoryCatalog();
  prepareTaskIndex();
  ui.inRenderPass = true;
  try {
    refreshPlanningContext();
    ui.deadlines = ui.planContext.deadlines;
    // The task dialog reads the calibration; it must not depend on the week view being drawn.
    ui.calibration = ui.planContext.calibration;
    renderWeekChrome();
    // Every pass is a new generation; a view remembers the generation it was
    // drawn from, so showing it again redraws only when something changed.
    ui.renderGeneration = (ui.renderGeneration || 0) + 1;
    const views = options.allViews ? VIEW_ORDER : [ui.view];
    views.forEach((view) => {
      renderViewContent(view);
      ui.drawnGeneration[view] = ui.renderGeneration;
    });
    renderIdeasTabCount();
    renderGoalsTabCount();
    renderDashboard();
    updateDocumentTitle();
    syncLiveTicker();
  } finally {
    ui.inRenderPass = false;
  }
}

function renderWeekChrome() {
  const days = weekDays();
  const weekNumber = `KW ${getISOWeek(days[0])}`;
  const range = formatWeekRange(days[0]);
  const current = isCurrentWeek();

  dom.kwLabel.textContent = weekNumber;
  if (dom.weekEdition) dom.weekEdition.textContent = `Ausgabe ${weekNumber}`;
  dom.weekRange.textContent = range;
  dom.reviewKwLabel.textContent = weekNumber;
  dom.reviewWeekRange.textContent = range;

  dom.todayBtn.disabled = current;
  dom.reviewTodayBtn.disabled = current;
  dom.weekLabelBtn.title = current ? "Aktuelle Woche" : "Zur aktuellen Woche";
  dom.reviewWeekLabel.title = current ? "Aktuelle Woche" : "Zur aktuellen Woche";

  const addTarget = current ? new Date() : days[0];
  dom.addTodayBtn.dataset.day = isoDate(addTarget);
  dom.addTodayLabel.textContent = current ? "Heute hinzufügen" : "Montag hinzufügen";
}

function renderHero() {
  const tasks = weekTasks().filter((task) => !isCancelled(task));
  const done = tasks.filter((task) => task.done).length;
  const open = tasks.length - done;
  const progress = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const focusSeconds = weekFocusSeconds();

  dom.doneMetric.textContent = String(done);
  dom.totalMetric.textContent = `/ ${tasks.length}`;
  dom.focusMetric.textContent = formatDuration(focusSeconds, "short");
  dom.openMetric.textContent = String(open);
  dom.weekProgressPct.textContent = `${progress} %`;
  dom.weekProgressFill.style.width = `${progress}%`;
  dom.weekProgressBar.setAttribute("aria-valuenow", String(progress));
  dom.weekProgressBar.setAttribute("aria-valuetext", `${done} von ${tasks.length} Aufgaben erledigt`);
}

