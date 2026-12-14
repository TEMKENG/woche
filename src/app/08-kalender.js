/* --------------------------------------------------------------------------
   Kalender: day, week and month with fixed commitments at their time and
   flexible tasks in their own row. Priority is shown as a mark only and
   never decides where something sits.
   -------------------------------------------------------------------------- */

const HOUR_HEIGHT = 44;

function calendarRange() {
  const anchorKey = isoDate(ui.anchor);
  if (ui.calendarMode === "day") return [anchorKey];
  if (ui.calendarMode === "week") return weekDays().map(isoDate);
  return monthGrid(anchorKey);
}

function shiftCalendar(amount) {
  if (ui.calendarMode === "day") {
    ui.anchor = addDays(ui.anchor, amount);
  } else if (ui.calendarMode === "week") {
    ui.anchor = addDays(ui.anchor, amount * 7);
  } else {
    const next = new Date(ui.anchor.getFullYear(), ui.anchor.getMonth() + amount, 1, 12);
    ui.anchor = next;
  }
  withTransition(amount > 0 ? "next" : "prev", renderAll);
}

function setCalendarMode(mode, dayKey = null) {
  if (!CALENDAR_MODES.includes(mode)) return;
  ui.calendarMode = mode;
  if (dayKey && isISODate(dayKey)) ui.anchor = parseISODate(dayKey);
  try { window.localStorage.setItem(CALENDAR_MODE_KEY, mode); } catch (error) { /* storage may be blocked */ }
  renderAll();
}

function calendarTitle(days) {
  const first = parseISODate(days[0]);
  if (ui.calendarMode === "day") return formatDayLong(first);
  if (ui.calendarMode === "week") return formatWeekRange(first);
  return `${MONTHS[ui.anchor.getMonth()]} ${ui.anchor.getFullYear()}`;
}

/** Open single task on a past day. Series occurrences are never "left over": the next one replaces them. */
function isOverdue(task, todayKey) {
  return Boolean(task && isOpen(task) && !task.seriesId && isISODate(task.day) && task.day < todayKey);
}

/** Every-day series fill every month cell; the month view folds them into one line. */
function isDailySeries(task) {
  return Boolean(task.seriesId && task.repeat && task.repeat.frequency === "daily" && (task.repeat.interval || 1) === 1);
}

function calendarTaskLabel(task) {
  const parts = [task.title];
  if (isFixed(task)) parts.unshift(timeRangeLabel(task));
  if (task.priority === "high") parts.push("hohe Priorität");
  if (task.seriesId) parts.push("wiederkehrend");
  if (isCancelled(task)) parts.push("storniert");
  if (task.done) parts.push("erledigt");
  return parts.join(", ");
}

function renderCalendar() {
  if (!dom.calendarView) return;
  const days = calendarRange();
  const byDay = tasksInRange(days[0], days[days.length - 1]);
  byDay.forEach((tasks, day) => byDay.set(day, tasks.filter(visibleTask)));
  const todayKey = isoDate(new Date());
  dom.calendarLabel.textContent = calendarTitle(days);
  dom.calendarKw.textContent = ui.calendarMode === "month" ? "Monat" : `KW ${getISOWeek(parseISODate(days[0]))}`;
  dom.calendarModes.querySelectorAll("[data-cal-mode]").forEach((button) => {
    const active = button.dataset.calMode === ui.calendarMode;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  dom.calendarTodayBtn.disabled = days.includes(todayKey) && ui.calendarMode !== "month"
    ? isoDate(ui.anchor) === todayKey || ui.calendarMode === "week"
    : false;

  // Summary of the visible period (in month mode: the month itself).
  const inPeriod = ui.calendarMode === "month"
    ? days.filter((day) => day.slice(0, 7) === isoDate(ui.anchor).slice(0, 7))
    : days;
  const tasks = inPeriod.flatMap((day) => byDay.get(day) || []);
  const fixed = tasks.filter(isFixed);
  const flexible = tasks.filter((task) => !isFixed(task));
  const minutes = (items) => items.reduce((total, task) => total + task.estimate, 0);
  let conflicts = 0;
  inPeriod.forEach((day) => {
    const blocks = (byDay.get(day) || []).filter(isFixed).map((task) => ({ id: task.id, ...blockOf(task) }));
    conflicts += layoutBlocks(blocks).filter((block) => block.conflicts.length).length;
  });
  dom.calendarSummary.innerHTML = `
    <span class="cal-sum is-fixed"><i aria-hidden="true"></i><strong>${fixed.length}</strong> ${plural(fixed.length, "fester Termin", "feste Termine")} · ${formatDuration(minutes(fixed) * 60, "short")}</span>
    <span class="cal-sum is-flexible"><i aria-hidden="true"></i><strong>${flexible.length}</strong> flexibel · ${formatDuration(minutes(flexible) * 60, "short")}</span>
    ${conflicts ? `<span class="cal-sum is-conflict"><strong>${conflicts}</strong> ${plural(conflicts, "Termin überschneidet", "Termine überschneiden")} sich</span>` : ""}
  `;

  dom.calendarBody.innerHTML = ui.calendarMode === "month"
    ? renderCalendarMonth(days, byDay, todayKey)
    : renderCalendarGrid(days, byDay, todayKey);
  dom.calendarBody.dataset.mode = ui.calendarMode;
}

function calendarChip(task, todayKey) {
  const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
  const classes = ["cal-chip", isCancelled(task) ? "is-cancelled" : task.done ? "is-done" : "", isOverdue(task, todayKey) ? "is-overdue" : ""].join(" ");
  return `
    <button type="button" class="${classes}" style="--cat:${category.color}" data-cal-task="${escapeHtml(task.id)}" draggable="true"
      title="${escapeHtml(calendarTaskLabel(task))}${isOverdue(task, todayKey) ? " – überfällig" : ""}" aria-label="${escapeHtml(calendarTaskLabel(task))}${isOverdue(task, todayKey) ? ", überfällig" : ""}">
      <span class="cal-chip-dot" aria-hidden="true"></span>
      <span class="cal-chip-title">${renderIcon(task.icon)}${escapeHtml(task.title)}${isCancelled(task) ? " · storniert" : ""}</span>
      ${task.priority === "high" ? '<span class="cal-prio" aria-hidden="true">!</span>' : ""}
      ${task.seriesId ? '<span class="cal-repeat" aria-hidden="true">↻</span>' : ""}
    </button>`;
}

function renderCalendarGrid(days, byDay, todayKey) {
  const allBlocks = [];
  days.forEach((day) => (byDay.get(day) || []).filter(isFixed).forEach((task) => allBlocks.push(blockOf(task))));
  const range = hourRange(allBlocks);
  const hours = range.end - range.start;
  const totalMinutes = hours * 60;
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const flexibleLimit = ui.calendarMode === "day" ? 12 : 4;

  const head = days.map((day) => {
    const date = parseISODate(day);
    const items = byDay.get(day) || [];
    return `
      <button type="button" class="cal-day-head ${day === todayKey ? "is-today" : ""}" data-cal-goto="${day}" aria-label="${formatDayLong(date)} in der Tagesansicht des Kalenders öffnen">
        <span>${WEEKDAYS_SHORT[(date.getDay() + 6) % 7]}</span><strong>${date.getDate()}</strong>
        <small>${items.filter(isFixed).length} fest · ${items.filter((task) => !isFixed(task)).length} flexibel</small>
      </button>`;
  }).join("");

  const allDay = days.map((day) => {
    const flexible = (byDay.get(day) || []).filter((task) => !isFixed(task));
    const shown = flexible.slice(0, flexibleLimit).map((task) => calendarChip(task, todayKey)).join("");
    const more = flexible.length > flexibleLimit
      ? `<button type="button" class="cal-more" data-cal-goto="${day}">+ ${flexible.length - flexibleLimit} weitere</button>` : "";
    return `<div class="cal-allday" data-cal-drop="${day}" data-cal-flexible aria-label="Flexibel am ${formatDayLong(parseISODate(day))}">${shown}${more}${flexible.length ? "" : '<span class="cal-allday-empty">–</span>'}</div>`;
  }).join("");

  const hourLabels = Array.from({ length: hours }, (_, index) => `<span style="top:${index * HOUR_HEIGHT}px">${String(range.start + index).padStart(2, "0")}:00</span>`).join("");

  const columns = days.map((day) => {
    const fixedTasks = (byDay.get(day) || []).filter(isFixed);
    const layout = new Map(layoutBlocks(fixedTasks.map((task) => ({ id: task.id, ...blockOf(task) }))).map((block) => [block.id, block]));
    const titles = new Map(fixedTasks.map((task) => [task.id, task.title]));
    const events = fixedTasks.map((task) => {
      const block = layout.get(task.id);
      const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
      const top = ((block.start - range.start * 60) / totalMinutes) * 100;
      const height = Math.max(((block.end - block.start) / totalMinutes) * 100, (18 / (hours * HOUR_HEIGHT)) * 100);
      const conflict = block.conflicts.length
        ? ` – überschneidet sich mit ${block.conflicts.map((id) => `„${titles.get(id)}“`).join(", ")}` : "";
      const overdue = isOverdue(task, todayKey);
      const classes = ["cal-event", isCancelled(task) ? "is-cancelled" : task.done ? "is-done" : "", overdue ? "is-overdue" : "", conflict ? "has-conflict" : "",
        block.end - block.start <= 30 ? "is-short" : ""].join(" ");
      return `
        <button type="button" class="${classes}" data-cal-task="${escapeHtml(task.id)}" draggable="true"
          style="--cat:${category.color};--cat-ink:${category.ink};top:${top}%;height:${height}%;left:${(block.lane / block.lanes) * 100}%;width:${100 / block.lanes}%"
          title="${escapeHtml(calendarTaskLabel(task))}${overdue ? " – überfällig" : ""}${escapeHtml(conflict)}"
          aria-label="${escapeHtml(calendarTaskLabel(task))}${overdue ? ", überfällig" : ""}${escapeHtml(conflict)}">
          <span class="cal-event-time">${escapeHtml(timeRangeLabel(task))}${task.seriesId ? ' <span aria-hidden="true">↻</span>' : ""}${conflict ? ' <span class="cal-conflict-mark" aria-hidden="true">⚠</span>' : ""}</span>
          <span class="cal-event-title">${task.priority === "high" ? '<span class="cal-prio" aria-hidden="true">!</span>' : ""}${renderIcon(task.icon)}${escapeHtml(task.title)}${isCancelled(task) ? " · storniert" : ""}</span>
        </button>`;
    }).join("");
    const nowLine = day === todayKey && nowMinutes >= range.start * 60 && nowMinutes <= range.end * 60
      ? `<span class="cal-now" style="top:${((nowMinutes - range.start * 60) / totalMinutes) * 100}%" aria-hidden="true"></span>` : "";
    return `<div class="cal-col ${day === todayKey ? "is-today" : ""} ${day < todayKey ? "is-past" : ""}" data-cal-drop="${day}" data-cal-slot
      data-range-start="${range.start}" data-range-end="${range.end}" style="height:${hours * HOUR_HEIGHT}px"
      aria-label="${formatDayLong(parseISODate(day))}: Klick auf eine freie Stelle plant einen festen Termin">${events}${nowLine}</div>`;
  }).join("");

  return `
    <div class="cal-scroll">
      <div class="cal-grid" style="--cols:${days.length}">
        <div class="cal-corner" aria-hidden="true"></div>
        ${head}
        <div class="cal-row-label">Flexibel</div>
        ${allDay}
        <div class="cal-hours" style="height:${hours * HOUR_HEIGHT}px" aria-hidden="true">${hourLabels}</div>
        ${columns}
      </div>
    </div>`;
}

function renderCalendarMonth(days, byDay, todayKey) {
  const month = isoDate(ui.anchor).slice(0, 7);
  const head = WEEKDAYS_SHORT.map((name) => `<span class="cal-month-head">${name}</span>`).join("");
  const cells = days.map((day) => {
    const date = parseISODate(day);
    const all = byDay.get(day) || [];
    const daily = all.filter((task) => !isCancelled(task) && isDailySeries(task));
    const items = all.filter((task) => isCancelled(task) || !isDailySeries(task));
    const dailyLine = daily.length
      ? `<button type="button" class="cal-item is-daily" data-cal-goto="${day}" title="${escapeHtml(daily.map((task) => `${task.time ? `${task.time} ` : ""}${task.title}`).join(", "))}">
          <i aria-hidden="true"></i><span>↻ ${daily.length} täglich</span></button>` : "";
    const shown = items.slice(0, 3).map((task) => {
      const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
      const overdue = isOverdue(task, todayKey);
      return `<button type="button" class="cal-item ${isFixed(task) ? "is-fixed" : ""} ${isCancelled(task) ? "is-cancelled" : task.done ? "is-done" : ""} ${overdue ? "is-overdue" : ""}"
        style="--cat:${category.color}" data-cal-task="${escapeHtml(task.id)}" title="${escapeHtml(calendarTaskLabel(task))}${overdue ? " – überfällig" : ""}"
        aria-label="${escapeHtml(calendarTaskLabel(task))}${overdue ? ", überfällig" : ""}">
        ${isFixed(task) ? `<time>${escapeHtml(task.time)}</time>` : '<i aria-hidden="true"></i>'}<span>${renderIcon(task.icon)}${escapeHtml(task.title)}${isCancelled(task) ? " · storniert" : ""}</span>${task.priority === "high" ? '<b class="cal-prio" aria-hidden="true">!</b>' : ""}
      </button>`;
    }).join("");
    const more = items.length > 3 ? `<button type="button" class="cal-more" data-cal-goto="${day}">+ ${items.length - 3} weitere</button>` : "";
    return `
      <div class="cal-cell ${day.slice(0, 7) !== month ? "is-outside" : ""} ${day === todayKey ? "is-today" : ""}" data-cal-drop="${day}">
        <button type="button" class="cal-cell-date" data-cal-goto="${day}" aria-label="${formatDayLong(date)} öffnen, ${all.length} ${plural(all.length, "Eintrag", "Einträge")}">${date.getDate()}</button>
        ${shown}${more}${dailyLine}
      </div>`;
  }).join("");
  return `<div class="cal-month">${head}${cells}</div>`;
}

/** Places a task on a day and optionally a time (drag and drop in the calendar). */
function scheduleTask(taskId, day, time) {
  const task = taskById(taskId);
  if (!task || !isISODate(day)) return false;
  const wantTime = time === undefined ? task.time : time;
  if (task.seriesId) {
    const series = taskSeries(task);
    if (wantTime === null && isClockTime(series.time)) {
      showToast("Ein Termin einer festen Serie bleibt fest. Ändere die Serie, um sie flexibel zu machen.");
      return false;
    }
    if (day !== task.day && !moveOccurrence(task, day)) return false;
    const record = series.repeat.occurrences[task.occurrenceKey] || { done: false, completedAt: null, spent: 0 };
    if (wantTime && wantTime !== series.time) record.time = wantTime;
    else delete record.time;
    series.repeat.occurrences[task.occurrenceKey] = record;
    if (isEmptyOccurrence(record)) delete series.repeat.occurrences[task.occurrenceKey];
  } else {
    if (day !== task.day) Object.assign(task, applyDeferral(task, day, isoDate(new Date())));
    task.time = isClockTime(wantTime) ? wantTime : null;
  }
  state.isDemo = false;
  saveState();
  renderAll();
  const when = isClockTime(wantTime) ? ` um ${wantTime}` : " (flexibel)";
  showToast(`„${task.title}“: ${formatDayLong(parseISODate(day))}${when}.`);
  return true;
}

function slotMinutes(column, clientY, step = 15) {
  const rect = column.getBoundingClientRect();
  const start = Number(column.dataset.rangeStart) * 60;
  const end = Number(column.dataset.rangeEnd) * 60;
  const share = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
  return snapMinutes(start + share * (end - start), step);
}

