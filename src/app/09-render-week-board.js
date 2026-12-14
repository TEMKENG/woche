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

function taskCardMarkup(task, index) {
  const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
  const seconds = getTaskSeconds(task);
  const isActive = Boolean(state.activeTimer && state.activeTimer.taskId === task.id);
  const actual = (seconds > 0 || isActive) && isOpen(task)
    ? `<span class="task-actual ${isActive ? "is-live" : ""}" data-task-elapsed="${escapeHtml(task.id)}" title="Erfasste Fokuszeit">${formatTracked(seconds)}</span>`
    : (seconds > 0 && isSettled(task)
      ? `<span class="task-actual" title="Erfasste Fokuszeit">${formatTracked(seconds)}</span>`
      : "");

  return `
    <article
      class="task-card ${isFixed(task) ? "is-fixed" : ""} ${isCancelled(task) ? "is-cancelled" : task.done ? "is-done" : ""} ${ui.justDoneId === task.id ? "is-just-done" : ""} ${ui.justMovedId === task.id ? "is-just-moved" : ""}"
      style="--cat:${category.color};--cat-ink:${category.ink};--i:${index}"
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
        <span class="task-cat"><span class="task-cat-dot" aria-hidden="true"></span>${escapeHtml(category.label)}</span>
        ${task.seriesId ? repeatBadge(task, true) : ""}
        ${task.priority === "high" ? '<span class="task-priority" title="Hohe Priorität" aria-label="Hohe Priorität">!</span>' : ""}
        ${wandererBadge(task, true)}
        ${isOpen(task) ? `<button type="button" class="task-move" data-move-id="${escapeHtml(task.id)}" aria-label="Aufgabe verschieben" title="Verschieben (M)" aria-keyshortcuts="M">
          <svg class="icon" aria-hidden="true"><use href="#i-move"/></svg>
        </button>` : ""}
        <button type="button" class="task-clone" data-clone-id="${escapeHtml(task.id)}" aria-label="Aufgabe duplizieren" title="Duplizieren">
          <svg class="icon" aria-hidden="true"><use href="#i-copy"/></svg>
        </button>
      </div>
      <h3 class="task-title">${isFixed(task) ? `<time class="task-time" title="Feste Uhrzeit ${timeRangeLabel(task)}">${escapeHtml(task.time)}</time> ` : ""}${renderIcon(task.icon)}${escapeHtml(task.title)}${isCancelled(task) ? " · storniert" : ""}</h3>
      <div class="task-meta">
        <svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg>
        <span>${formatDuration(task.estimate * 60, "short")}</span>
        ${actual}
        ${goalBadgeMarkup(task, true)}
      </div>
    </article>
  `;
}

function renderBoard() {
  // Reading scrollLeft forces a layout; a hidden board has no scroll position to keep.
  const visible = !dom.weekView.hidden;
  const previousScroll = visible ? dom.board.scrollLeft : 0;
  const days = weekDays();
  const today = isoDate(new Date());
  const ctx = getPlanningContext();

  dom.board.innerHTML = days.map((day) => {
    const dayKey = isoDate(day);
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
    const load = dayLoadSummary(ctx, dayKey);
    const loadPct = load.state === "past" || load.state === "free" ? 0 : clamp(Math.round(load.ratio * 100), 10, 100);
    const loadTitle = load.state === "over"
      ? `Auslastung: voll (${formatDuration(load.loadMinutes * 60, "short")} offen)`
      : (load.state === "tight"
        ? `Auslastung: knapp (${formatDuration(load.loadMinutes * 60, "short")} offen)`
        : (load.openCount ? `Auslastung: passt (${formatDuration(load.loadMinutes * 60, "short")} offen)` : "Noch frei"));

    const cards = visibleTasks.map((task, index) => taskCardMarkup(task, index)).join("");
    const empty = !visibleTasks.length
      ? `<div class="day-empty"><span>Nichts geplant</span><small>Platz für etwas Neues</small></div>`
      : "";

    return `
      <section class="day-col ${isToday ? "is-today" : ""} ${isWeekend ? "is-weekend" : ""}" data-day="${dayKey}" data-load-state="${load.state}" aria-label="${formatDayLong(day)}">
        <header class="day-head">
          <div class="day-label">
            <span class="day-name">${dayName}</span>
            <span class="day-date">${day.getDate()}</span>
          </div>
          <span class="day-summary" title="${doneCount} von ${dayTasks.length} erledigt">${summary}</span>
          <button type="button" class="day-add" data-add-day="${dayKey}" aria-label="Aufgabe am ${formatDayLong(day)} hinzufügen" title="Aufgabe hinzufügen">
            <svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>
          </button>
        </header>
        <div class="day-progress" aria-hidden="true"><span style="width:${progress}%"></span></div>
        <div class="day-load-gauge is-${load.state}" title="${escapeHtml(loadTitle)}" aria-hidden="true"><span style="width:${loadPct}%"></span></div>
        <p class="day-drop-badge" aria-hidden="true" hidden></p>
        <div class="task-list">${cards}${empty}</div>
        <button type="button" class="add-task" data-add-day="${dayKey}">
          <svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>
          Aufgabe
        </button>
      </section>
    `;
  }).join("");

  if (visible) dom.board.scrollLeft = previousScroll;
}

