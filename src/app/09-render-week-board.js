/* --------------------------------------------------------------------------
   Render: week board
   -------------------------------------------------------------------------- */

/** Clock chip of a fixed commitment ("16:30–17:30"); flexible tasks get none. */
function timeChip(task) {
  if (!isFixed(task)) return "";
  const range = timeRangeLabel(task);
  return `<span class="time-chip" title="Feste Uhrzeit – steht unabhängig von der Priorität zu dieser Zeit im Kalender"><svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg>${escapeHtml(range)}</span>`;
}

/** Small "↻ Mo + Fr" badge of a series occurrence; the full rule is in the tooltip. */
function repeatBadge(task, compact = false) {
  const series = taskSeries(task);
  const rule = series && series.repeat;
  if (!rule) return "";
  const window = rule.windowStart ? ` · ${rule.windowStart}–${rule.windowEnd}` : "";
  const full = `${describeRule(rule, series.day)}${rule.windowStart ? `, zwischen ${rule.windowStart} und ${rule.windowEnd}` : ""}${task.moved ? " – dieser Termin wurde verschoben" : ""}`;
  // On narrow week cards only the glyph (plus a legacy window) – the rule is in the tooltip.
  const text = compact ? (rule.windowStart ? `${rule.windowStart}–${rule.windowEnd}` : "") : `${describeRuleShort(rule)}${window}`;
  return `<span class="repeat-badge ${task.moved ? "is-moved" : ""} ${text ? "" : "is-glyph"}" title="${escapeHtml(full)}" aria-label="Wiederkehrend: ${escapeHtml(full)}"><span aria-hidden="true">↻</span>${text ? ` ${escapeHtml(text)}` : ""}</span>`;
}

function saveFoldedDays(days) {
  const normalized = normalizeFoldedDays(days);
  ui.foldedDays = normalized;
  try {
    if (normalized.length) {
      window.localStorage.setItem(LEPORELLO_STORAGE_KEY, JSON.stringify(normalized));
    } else {
      window.localStorage.removeItem(LEPORELLO_STORAGE_KEY);
    }
  } catch (error) { /* local storage may be blocked */ }
  return normalized;
}

function renderWeekFoldControl(dayKeys, today, visibleFolded) {
  if (!dom.weekFoldBtn || !dom.weekFoldLabel) return;
  const past = pastDaysInWeek(dayKeys, today);
  const foldablePast = past.length >= dayKeys.length ? past.slice(0, dayKeys.length - 1) : past;
  const hasOpenPast = foldablePast.some((dayKey) => !visibleFolded.has(dayKey));
  const foldedCount = visibleFolded.size;

  if (!foldablePast.length && !foldedCount) {
    dom.weekFoldBtn.hidden = true;
    return;
  }
  dom.weekFoldBtn.hidden = false;
  dom.weekFoldBtn.classList.toggle("is-folded-active", foldedCount > 0);
  if (hasOpenPast) {
    dom.weekFoldLabel.textContent = "Vergangene falten";
    dom.weekFoldBtn.title = "Vergangene Tage dieser Woche falten (F) · Shift+F öffnet alle";
  } else {
    dom.weekFoldLabel.textContent = `Alle entfalten (${foldedCount})`;
    dom.weekFoldBtn.title = "Gefaltete Tage dieser Woche entfalten (F / Shift+F)";
  }
}

function toggleFoldDayUI(dayKey) {
  if (!isISODate(dayKey)) return;
  const dayKeys = weekDays().map(isoDate);
  const currentCol = dom.board.querySelector(`.day-col[data-day="${dayKey}"]`);
  const focusWasInside = Boolean(currentCol && document.activeElement && currentCol.contains(document.activeElement));
  const next = toggleFoldDay(ui.foldedDays, dayKey, dayKeys);
  saveFoldedDays(next);
  renderBoard();
  if (focusWasInside) {
    const foldBtn = dom.board.querySelector(`.day-fold-btn[data-fold-day="${dayKey}"]`);
    if (foldBtn) foldBtn.focus();
  }
}

function toggleFoldPastUI() {
  const dayKeys = weekDays().map(isoDate);
  const today = isoDate(new Date());
  const activeCol = document.activeElement instanceof HTMLElement
    ? document.activeElement.closest("#board .day-col[data-day]")
    : null;
  const activeDay = activeCol ? activeCol.dataset.day : null;
  const next = toggleFoldPast(ui.foldedDays, dayKeys, today);
  saveFoldedDays(next);
  renderBoard();
  if (activeDay && next.includes(activeDay)) {
    const foldBtn = dom.board.querySelector(`.day-fold-btn[data-fold-day="${activeDay}"]`);
    if (foldBtn) foldBtn.focus();
  }
}

function unfoldWeekUI() {
  const dayKeys = weekDays().map(isoDate);
  saveFoldedDays(unfoldWeek(ui.foldedDays, dayKeys));
  renderBoard();
}

function adjustTaskEstimateStep(taskId, deltaMinutes) {
  const task = taskById(taskId);
  if (!task || !isOpen(task) || task.seriesId) return;
  const previousEstimate = task.estimate;
  const nextEstimate = clampEstimateStep(previousEstimate, deltaMinutes);
  if (nextEstimate === previousEstimate) return;
  task.estimate = nextEstimate;
  state.isDemo = false;
  saveState();
  renderAll();
  showToast(`Schätzung auf ${formatDuration(nextEstimate * 60, "short")} angepasst.`, {
    label: "Rückgängig",
    duration: 5000,
    action: () => {
      const current = taskById(taskId);
      if (!current || !isOpen(current)) return;
      current.estimate = previousEstimate;
      saveState();
      renderAll();
    },
  });
}

function taskCardMarkup(task, index, today = isoDate(new Date())) {
  const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
  const seconds = getTaskSeconds(task);
  const isActive = Boolean(state.activeTimer && state.activeTimer.taskId === task.id);
  const actual = (seconds > 0 || isActive) && isOpen(task)
    ? `<span class="task-actual ${isActive ? "is-live" : ""}" data-task-elapsed="${escapeHtml(task.id)}" title="Erfasste Fokuszeit">${formatTracked(seconds)}</span>`
    : (seconds > 0 && isSettled(task)
      ? `<span class="task-actual" title="Erfasste Fokuszeit">${formatTracked(seconds)}</span>`
      : "");

  const notePreview = task.notes && task.notes.trim()
    ? `<p class="task-note-preview">${richNote(task.notes.trim())}</p>`
    : "";
  const canStep = isOpen(task) && !task.seriesId;
  const canFocus = isOpen(task) && isFocusable(task, today);
  const zoomActions = (canStep || canFocus)
    ? `<div class="task-zoom-actions">
        ${canStep ? `<button type="button" class="task-step-btn" data-step-estimate="${escapeHtml(task.id)}" data-step-delta="-15" aria-label="Schätzung um 15 Minuten verringern" title="−15 Min">−15m</button>
        <button type="button" class="task-step-btn" data-step-estimate="${escapeHtml(task.id)}" data-step-delta="15" aria-label="Schätzung um 15 Minuten erhöhen" title="+15 Min">+15m</button>` : ""}
        ${canFocus ? `<button type="button" class="task-focus-btn" data-quick-focus="${escapeHtml(task.id)}" aria-label="Fokus-Timer für ${escapeHtml(task.title)} starten" title="Fokus starten">Fokus</button>` : ""}
      </div>`
    : "";

  return `
    <article
      class="task-card ${isFixed(task) ? "is-fixed" : ""} ${isCancelled(task) ? "is-cancelled" : task.done ? "is-done" : ""} ${ui.justDoneId === task.id ? "is-just-done" : ""} ${ui.justMovedId === task.id ? "is-just-moved" : ""}"
      style="--cat:${category.color};--cat-ink:${category.ink};--i:${index}"
      data-priority="${task.priority}"
      data-task-id="${escapeHtml(task.id)}"
      tabindex="0"
      draggable="${!isCancelled(task)}"
      aria-label="${isFixed(task) ? `${timeRangeLabel(task)} ` : ""}${escapeHtml(task.title)} – ${isCancelled(task) ? "storniert" : task.done ? "erledigt" : "offen"}, zum Bearbeiten öffnen"
    >
      <div class="task-top">
        <button
          type="button"
          ${isCancelled(task) ? "disabled" : ""}
          class="task-check ${task.done ? "is-checked" : ""}"
          data-check-id="${escapeHtml(task.id)}"
          aria-label="${task.done ? "Als offen markieren" : "Als erledigt markieren"}"
          aria-pressed="${task.done}"
          title="${task.done ? "Wieder öffnen" : "Erledigt"}"
        >
          <svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>
        </button>
        <span class="task-cat" title="${escapeHtml(category.label)}"><span class="task-cat-dot" aria-hidden="true"></span><span>${escapeHtml(category.label)}</span></span>
        ${isOpen(task) ? `<button type="button" class="task-move" data-move-id="${escapeHtml(task.id)}" aria-label="Aufgabe verschieben" title="Verschieben (M)" aria-keyshortcuts="M">
          <svg class="icon" aria-hidden="true"><use href="#i-move"/></svg>
        </button>` : ""}
        <button type="button" class="task-clone" data-clone-id="${escapeHtml(task.id)}" aria-label="Aufgabe duplizieren" title="Duplizieren">
          <svg class="icon" aria-hidden="true"><use href="#i-copy"/></svg>
        </button>
      </div>
      <h3 class="task-title">${isFixed(task) ? `<time class="task-time" title="Feste Uhrzeit ${timeRangeLabel(task)}">${escapeHtml(task.time)}</time> ` : ""}${renderIcon(task.icon)}${escapeHtml(task.title)}${isCancelled(task) ? " · storniert" : ""}</h3>
      ${notePreview}
      <div class="task-meta">
        <svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg>
        <span>${formatDuration(task.estimate * 60, "short")}</span>
        ${actual}
        ${wandererBadge(task, true)}
        ${priorityMark(task, "task-priority")}
      </div>
      ${task.seriesId || task.goalId || task.ideaId ? `<div class="series-context">${task.seriesId ? repeatBadge(task, !task.goalId && !task.ideaId) : ""}${goalBadgeMarkup(task, true)}</div>` : ""}
      ${zoomActions}
    </article>
  `;
}

function renderBoard() {
  // Reading scrollLeft forces a layout; a hidden board has no scroll position to keep.
  const visible = !dom.weekView.hidden;
  const previousScroll = visible ? dom.board.scrollLeft : 0;
  const days = weekDays();
  const dayKeys = days.map(isoDate);
  const today = isoDate(new Date());
  const ctx = getPlanningContext();
  const visibleFolded = new Set(visibleFoldedDays(ui.foldedDays, dayKeys));
  const { template, foldedCount } = boardGridTemplate(dayKeys, visibleFolded);
  dom.board.classList.toggle("has-folded-cols", foldedCount > 0);
  if (foldedCount > 0) {
    dom.board.style.setProperty("--leporello-cols", template);
  } else {
    dom.board.style.removeProperty("--leporello-cols");
  }
  renderWeekFoldControl(dayKeys, today, visibleFolded);

  dom.board.innerHTML = days.map((day) => {
    const dayKey = isoDate(day);
    const isFolded = visibleFolded.has(dayKey);
    const visibleTasks = tasksForDay(dayKey).filter(visibleTask);
    const dayTasks = visibleTasks.filter((task) => !isCancelled(task));
    const doneCount = dayTasks.filter((task) => task.done).length;
    const estimateSeconds = dayTasks.reduce((total, task) => total + (task.estimate * 60), 0);
    const progress = dayTasks.length ? Math.round((doneCount / dayTasks.length) * 100) : 0;
    const isToday = dayKey === today;
    const isWeekend = day.getDay() === 0 || day.getDay() === 6;
    const dayName = WEEKDAYS_SHORT[(day.getDay() + 6) % 7];
    const summary = dayTasks.length
      ? `${doneCount}/${dayTasks.length} · ${formatDuration(estimateSeconds, "short")}`
      : "frei";
    const foldCountText = dayTasks.length ? `${doneCount}/${dayTasks.length}` : "–";
    const load = dayLoadSummary(ctx, dayKey);
    const loadPct = load.state === "past" || load.state === "free" ? 0 : clamp(Math.round(load.ratio * 100), 10, 100);
    const loadTitle = load.state === "over"
      ? `Auslastung: voll (${formatDuration(load.loadMinutes * 60, "short")} offen)`
      : (load.state === "tight"
        ? `Auslastung: knapp (${formatDuration(load.loadMinutes * 60, "short")} offen)`
        : (load.openCount ? `Auslastung: passt (${formatDuration(load.loadMinutes * 60, "short")} offen)` : "Noch frei"));

    const cards = visibleTasks.map((task, index) => taskCardMarkup(task, index, today)).join("");
    const empty = !visibleTasks.length
      ? `<div class="day-empty"><span>Nichts geplant</span><small>Platz für etwas Neues</small></div>`
      : "";

    return `
      <section class="day-col ${isToday ? "is-today" : ""} ${isWeekend ? "is-weekend" : ""} ${isFolded ? "is-folded" : ""}" data-day="${dayKey}" data-load-state="${load.state}" aria-label="${formatDayLong(day)}">
        <header class="day-head">
          <div class="day-label">
            <span class="day-name">${dayName}</span>
            <span class="day-date">${day.getDate()}</span>
          </div>
          <span class="day-summary" title="${doneCount} von ${dayTasks.length} erledigt">${summary}</span>
          <button type="button" class="day-fold-btn" data-fold-day="${dayKey}" aria-expanded="${!isFolded}" aria-label="${isFolded ? "Tag entfalten" : "Tag falten"}: ${formatDayLong(day)}" title="${isFolded ? "Tag entfalten" : "Tag falten"}">
            <svg class="icon" aria-hidden="true"><use href="${isFolded ? "#i-chevron-right" : "#i-chevron-left"}"/></svg>
          </button>
          <button type="button" class="day-add" data-add-day="${dayKey}" aria-label="Aufgabe am ${formatDayLong(day)} hinzufügen" title="Aufgabe hinzufügen"${isFolded ? " hidden" : ""}>
            <svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>
          </button>
        </header>
        <div class="day-progress" aria-hidden="true"><span style="width:${progress}%"></span></div>
        <div class="day-load-gauge is-${load.state}" title="${escapeHtml(loadTitle)}" aria-hidden="true"><span style="width:${loadPct}%"></span></div>
        <p class="day-drop-badge" aria-hidden="true" hidden></p>
        ${isFolded ? `<div class="day-fold-spine" aria-hidden="true"><span class="day-fold-count">${foldCountText}</span></div>` : ""}
        <div class="task-list"${isFolded ? " hidden" : ""}>${cards}${empty}</div>
        <button type="button" class="add-task" data-add-day="${dayKey}"${isFolded ? " hidden" : ""}>
          <svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>
          Aufgabe
        </button>
      </section>
    `;
  }).join("");

  if (visible) dom.board.scrollLeft = previousScroll;
}

/* --------------------------------------------------------------------------
   Wochenfahrplan ("Woche durchplanen")
   -------------------------------------------------------------------------- */

let lastWeekPlanMoves = [];

function renderWeekPlanDialog() {
  if (!dom.weekPlanDialog || !dom.weekPlanList || !dom.weekPlanEmpty) return;
  const days = weekDays().map(isoDate);
  const todayKey = isoDate(new Date());
  const plan = buildWeekPlan({
    tasks: state.tasks || [],
    weekDays: days,
    todayKey,
    planningContext: getPlanningContext(),
  });
  lastWeekPlanMoves = plan.moves;

  if (dom.weekPlanIntro) {
    dom.weekPlanIntro.textContent = plan.totalFlexible === 0
      ? "Keine offenen flexiblen Einzelaufgaben in dieser Woche."
      : `${plan.moves.length} ${plural(plan.moves.length, "Vorschlag", "Vorschläge")} zur Umplanung (${plan.keptCount} ${plural(plan.keptCount, "Aufgabe bleibt", "Aufgaben bleiben")} wie geplant). Es ändert sich nur der Tag – keine feste Uhrzeit.`;
  }

  dom.weekPlanList.innerHTML = plan.moves.map(({ task, fromDay, toDay, needMinutes, reason }) => {
    const cat = CATEGORIES[task.category] || CATEGORIES.sonstiges;
    return `
      <li class="pool-item" data-weekplan-row="${escapeHtml(task.id)}">
        <span class="triage-dot" style="--cat:${cat.color};--cat-ink:${cat.ink}" aria-hidden="true">${categoryIcon(task.category)}</span>
        <div class="pool-copy">
          <strong>${escapeHtml(task.title)}</strong>
          <small>${escapeHtml(formatDayShort(parseISODate(fromDay)))} → ${escapeHtml(formatDayShort(parseISODate(toDay)))} · ≈ ${escapeHtml(formatDuration(needMinutes * 60, "short"))} · ${escapeHtml(reason)}</small>
        </div>
        <div class="pool-actions">
          <button type="button" class="triage-btn is-primary" data-weekplan-apply="${escapeHtml(task.id)}" data-target-day="${escapeHtml(toDay)}">Übernehmen</button>
        </div>
      </li>`;
  }).join("");

  if (dom.weekPlanUnplaced) {
    if (plan.unplaced.length) {
      dom.weekPlanUnplaced.hidden = false;
      dom.weekPlanUnplaced.innerHTML = `<p class="week-plan-unplaced-title">Passt in dieser Woche nicht vollständig:</p><ul>${plan.unplaced.map((entry) => `<li><strong>${escapeHtml(entry.task.title)}</strong> · ≈ ${escapeHtml(formatDuration(entry.needMinutes * 60, "short"))} — ${escapeHtml(entry.reason)}</li>`).join("")}</ul>`;
    } else {
      dom.weekPlanUnplaced.hidden = true;
      dom.weekPlanUnplaced.innerHTML = "";
    }
  }

  dom.weekPlanEmpty.hidden = plan.moves.length > 0 || plan.unplaced.length > 0;
  if (dom.applyAllWeekPlanBtn) {
    dom.applyAllWeekPlanBtn.hidden = plan.moves.length === 0;
    dom.applyAllWeekPlanBtn.textContent = plan.moves.length > 1
      ? `Alle übernehmen (${plan.moves.length})`
      : "Übernehmen";
  }
}

function openWeekPlanDialog() {
  if (!dom.weekPlanDialog) return;
  renderWeekPlanDialog();
  if (!dom.weekPlanDialog.open) dom.weekPlanDialog.showModal();
  document.body.classList.add("modal-open");
}

function closeWeekPlanDialog() {
  if (dom.weekPlanDialog && dom.weekPlanDialog.open) dom.weekPlanDialog.close();
  document.body.classList.remove("modal-open");
}

if (dom.weekPlanBtn) {
  dom.weekPlanBtn.addEventListener("click", openWeekPlanDialog);
}
if (dom.weekPlanDialog) {
  dom.weekPlanDialog.querySelectorAll("[data-close-week-plan]").forEach((btn) => btn.addEventListener("click", closeWeekPlanDialog));
  dom.weekPlanDialog.addEventListener("close", () => document.body.classList.remove("modal-open"));
}
if (dom.weekPlanList) {
  dom.weekPlanList.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-weekplan-apply]");
    if (!btn) return;
    const taskId = btn.dataset.weekplanApply;
    const targetDay = btn.dataset.targetDay;
    const task = taskById(taskId);
    if (!task || !isISODate(targetDay)) return;
    const prevDay = task.day;
    task.day = targetDay;
    state.isDemo = false;
    saveState();
    renderAll();
    renderWeekPlanDialog();
    showToast(`„${task.title}“ auf ${formatDayShort(parseISODate(targetDay))} gelegt.`, {
      label: "Rückgängig",
      action: () => {
        const target = taskById(taskId);
        if (!target) return;
        target.day = prevDay;
        saveState();
        renderAll();
      },
    });
  });
}
if (dom.applyAllWeekPlanBtn) {
  dom.applyAllWeekPlanBtn.addEventListener("click", () => {
    if (!lastWeekPlanMoves.length) return;
    const snapshots = lastWeekPlanMoves.map(({ task, fromDay }) => ({ id: task.id, prevDay: fromDay }));
    lastWeekPlanMoves.forEach(({ task, toDay }) => {
      const target = taskById(task.id);
      if (target) target.day = toDay;
    });
    state.isDemo = false;
    saveState();
    closeWeekPlanDialog();
    renderAll();
    showToast(`${snapshots.length} ${plural(snapshots.length, "Aufgabe", "Aufgaben")} nach Wochenfahrplan eingeplant.`, {
      label: "Rückgängig",
      action: () => {
        snapshots.forEach(({ id, prevDay }) => {
          const target = taskById(id);
          if (target) target.day = prevDay;
        });
        saveState();
        renderAll();
      },
    });
  });
}


