/* --------------------------------------------------------------------------
   Render: day view
   -------------------------------------------------------------------------- */

function renderDayView() {
  const day = atNoon(ui.anchor);
  const dayKey = isoDate(day);
  const today = isoDate(new Date());
  const isToday = dayKey === today;
  const tasks = tasksForDay(dayKey).filter((task) => !isCancelled(task));
  const openTasks = tasks.filter((task) => isOpen(task));
  const doneTasks = tasks.filter((task) => task.done);
  const focusSeconds = trackedOn([dayKey]);
  const plannedSeconds = tasks.reduce((total, task) => total + (task.estimate * 60), 0);
  const progress = tasks.length ? Math.round((doneTasks.length / tasks.length) * 100) : 0;
  const weekdayIndex = (day.getDay() + 6) % 7;

  dom.dayKwLabel.textContent = `KW ${getISOWeek(day)}`;
  dom.dayDateNavLabel.textContent = `${day.getDate()}. ${MONTHS[day.getMonth()]} ${day.getFullYear()}`;
  dom.dayEyebrow.textContent = isToday ? "Heute" : "Tagesansicht";
  dom.dayHeading.textContent = `${WEEKDAYS_LONG[weekdayIndex]}.`;
  dom.daySubheading.textContent = `${day.getDate()}. ${MONTHS[day.getMonth()]}.`;
  dom.dayTodayBtn.disabled = isToday;
  dom.dayLabelBtn.title = isToday ? "Heutiger Tag" : "Zum heutigen Tag";

  if (!tasks.length) {
    dom.dayIntro.textContent = "Noch nichts geplant. Was möchtest du heute schaffen?";
  } else if (!openTasks.length) {
    dom.dayIntro.textContent = `Alles erledigt – ${doneTasks.length} ${plural(doneTasks.length, "Aufgabe", "Aufgaben")} und ${formatDuration(focusSeconds, "long")} Fokus. Der Tag gehört dir.`;
  } else {
    dom.dayIntro.textContent = `${openTasks.length} ${plural(openTasks.length, "offene Aufgabe", "offene Aufgaben")} · ${formatDuration(plannedSeconds, "long")} eingeplant. ${focusSeconds > 0 ? `${formatDuration(focusSeconds, "long")} bereits erfasst.` : "Du kannst direkt mit dem Fokus starten."}`;
  }

  dom.dayDoneMetric.textContent = String(doneTasks.length);
  dom.dayTotalMetric.textContent = `/ ${tasks.length}`;
  dom.dayFocusMetric.textContent = formatDuration(focusSeconds, "short");
  dom.dayOpenMetric.textContent = String(openTasks.length);
  dom.dayProgressPct.textContent = `${progress} %`;
  dom.dayProgressFill.style.width = `${progress}%`;
  dom.dayProgressBar.setAttribute("aria-valuenow", String(progress));
  dom.dayProgressBar.setAttribute("aria-valuetext", `${doneTasks.length} von ${tasks.length} Aufgaben erledigt`);

  renderDayStrip(day);
  renderDayTriage(dayKey, today);
  renderDayDeadlines(dayKey, today);
  renderGapPilot(dayKey, tasks);
  renderDayFocus(tasks);
  renderDayTasks(openTasks, doneTasks);
  const cancelled = tasksForDay(dayKey).filter((task) => isCancelled(task) && visibleTask(task));
  if (cancelled.length) {
    if (!openTasks.length) dom.dayTaskList.innerHTML = "";
    dom.dayTaskList.insertAdjacentHTML("beforeend", cancelled.map((task) => `
      <button type="button" class="day-task is-cancelled" data-day-edit-id="${escapeHtml(task.id)}">
        <span>${renderIcon(task.icon)}${escapeHtml(task.title)} · storniert</span>
      </button>`).join(""));
  }
  renderDayBalance(tasks, doneTasks, openTasks, focusSeconds, plannedSeconds, progress);
  // The day has its own focus search box; it must not wait for the week view to be drawn.
  renderFocusSearch();
}

function renderDayStrip(selectedDay) {
  const selectedKey = isoDate(selectedDay);
  const todayKey = isoDate(new Date());
  const days = weekDays(selectedDay);
  const ctx = getPlanningContext();

  dom.dayStrip.innerHTML = days.map((day) => {
    const dayKey = isoDate(day);
    const tasks = tasksForDay(dayKey).filter((task) => !isCancelled(task));
    const done = tasks.filter((task) => task.done).length;
    const progress = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
    const isSelected = dayKey === selectedKey;
    const isToday = dayKey === todayKey;
    const load = dayLoadSummary(ctx, dayKey);
    return `
      <button
        type="button"
        class="day-strip-item ${isSelected ? "is-selected" : ""} ${isToday ? "is-today" : ""}"
        data-day-strip="${dayKey}"
        data-load-state="${load.state}"
        aria-pressed="${isSelected}"
        aria-label="${formatDayLong(day)}, ${done} von ${tasks.length} erledigt"
      >
        <span class="day-strip-top"><span>${WEEKDAYS_SHORT[(day.getDay() + 6) % 7]}</span>${isToday ? '<i class="day-strip-dot" aria-hidden="true"></i>' : ""}</span>
        <strong>${day.getDate()}</strong>
        <small>${tasks.length ? `${done}/${tasks.length}` : "frei"}</small>
        <span class="day-strip-progress" aria-hidden="true"><i style="width:${progress}%"></i></span>
        <span class="day-strip-drop-tag" aria-hidden="true" hidden></span>
      </button>
    `;
  }).join("");
}

/**
 * The focus selection, shared by the week and the day panel. Options marked
 * `locked` are shown but cannot be chosen (focus rule: only today).
 */
function fillFocusSelect(select, { groups, selectedId, emptyLabel }) {
  if (!select) return;
  const options = groups.flatMap((group) => group.tasks);
  if (options.length) {
    select.innerHTML = groups.map((group) => `
      <optgroup label="${escapeHtml(group.label)}">
        ${group.tasks.map((task) => `<option value="${escapeHtml(task.id)}"${group.locked ? " disabled" : ""}>${escapeHtml(task.title)}${group.locked ? " · nur heute startbar" : ""}</option>`).join("")}
      </optgroup>
    `).join("");
  } else {
    select.innerHTML = `<option value="">${escapeHtml(emptyLabel)}</option>`;
  }
  const choosable = groups.filter((group) => !group.locked).flatMap((group) => group.tasks);
  if (selectedId && choosable.some((task) => task.id === selectedId)) {
    select.value = selectedId;
  } else if (choosable.length === 0 && options.length) {
    // Nothing to choose here: show a neutral first line instead of a disabled entry.
    select.insertAdjacentHTML("afterbegin", `<option value="" selected>Keine Aufgabe von heute</option>`);
  }
  select.disabled = Boolean(state.activeTimer) || choosable.length === 0;
}

/**
 * The day panel's selection lists exactly the shown calendar day: its open
 * tasks and series occurrences. On another day than today they are listed
 * but locked, because the focus only starts tasks of today.
 */
function renderDayFocusSelect(selected) {
  if (!dom.dayFocusTaskSelect) return;
  const dayKey = isoDate(ui.anchor);
  const isToday = dayKey === isoDate(new Date());
  const dayTasks = tasksForDay(dayKey).filter((task) => isOpen(task));
  const activeTask = state.activeTimer ? taskById(state.activeTimer.taskId) : null;
  const groups = [];
  if (activeTask && !dayTasks.some((task) => task.id === activeTask.id)) {
    groups.push({ label: "Laufender Timer", tasks: [activeTask] });
  }
  const date = parseISODate(dayKey);
  if (dayTasks.length) {
    groups.push({
      label: `${isToday ? "Heute" : WEEKDAYS_LONG[(date.getDay() + 6) % 7]} · ${formatDayShort(date)}`,
      tasks: dayTasks,
      locked: !isToday,
    });
  }
  const allTasks = tasksForDay(dayKey);
  fillFocusSelect(dom.dayFocusTaskSelect, {
    groups,
    selectedId: selected ? selected.id : null,
    emptyLabel: allTasks.length ? "Alles erledigt an diesem Tag" : "An diesem Tag ist nichts geplant",
  });
  const note = !isToday && dayTasks.length
    ? `Fokus nur für heute: Die Aufgaben vom ${formatDayShort(date)} siehst du hier, starten lassen sie sich erst, wenn sie auf heute liegen.`
    : "";
  dom.dayFocusSelectNote.textContent = note;
  dom.dayFocusSelectNote.hidden = !note;
}

function renderDayFocus(tasks) {
  const task = getFocusTask();
  const isTodayShown = isoDate(ui.anchor) === isoDate(new Date());
  const isActive = Boolean(task && state.activeTimer && state.activeTimer.taskId === task.id);
  const seconds = task ? getTaskSeconds(task) : 0;
  const target = task ? task.estimate * 60 : 0;
  const percent = target > 0 ? (seconds / target) * 100 : 0;

  renderDayFocusSelect(task);
  dom.dayFocusPanel.classList.toggle("is-running", Boolean(state.activeTimer));
  dom.dayFocusPanel.classList.toggle("is-overtime", isActive && percent >= 100);
  dom.dayFocusClock.textContent = formatClock(seconds);
  dom.dayFocusProgressText.textContent = task ? `${Math.floor(seconds / 60)} von ${task.estimate} Min` : "0 von 0 Min";
  dom.dayFocusProgressPct.textContent = `${Math.round(percent)} %`;
  dom.dayFocusProgressFill.style.width = `${clamp(percent, 0, 100)}%`;
  dom.dayFocusTaskTitle.textContent = task ? task.title : "Noch keine Aufgabe";
  dom.dayFocusTaskMeta.textContent = task
    ? `${CATEGORIES[task.category].label} · ${formatDuration(task.estimate * 60, "short")} · ${formatDayShort(parseISODate(task.day))}`
    : (isTodayShown ? "Wähle unten eine Aufgabe für den Fokus." : "Im Fokus starten nur Aufgaben von heute.");
  dom.dayFocusDayLabel.textContent = task
    ? (task.day === isoDate(new Date()) ? "Heute" : formatDayShort(parseISODate(task.day)))
    : "Heute";

  const use = dom.dayFocusToggle.querySelector("use");
  if (use) use.setAttribute("href", isActive ? "#i-pause" : "#i-play");
  dom.dayFocusToggleLabel.textContent = isActive ? "Stoppen" : (task && task.spent > 0 ? "Weiter" : "Fokus starten");
  dom.dayFocusToggle.disabled = !task;
  dom.dayFocusToggle.setAttribute("aria-pressed", String(isActive));
  dom.dayFocusDone.disabled = !task;
  renderFocusResume(task, dom.dayFocusResumeNote, dom.dayFocusResumeBar, dom.dayFocusResumeInput);

  if (isActive) {
    dom.dayFocusHint.textContent = "Läuft weiter – auch wenn du die Seite neu lädst.";
  } else if (!isTodayShown) {
    dom.dayFocusHint.textContent = task
      ? "Der Fokus gilt für heute – Aufgaben anderer Tage starten erst, wenn sie auf heute liegen."
      : "Der Fokus gilt für heute, und für heute ist nichts offen.";
  } else if (!tasks.length) {
    dom.dayFocusHint.textContent = "Plane zuerst eine Aufgabe für heute.";
  } else if (!task) {
    dom.dayFocusHint.textContent = "Alles erledigt. Zeit für eine Pause.";
  } else {
    dom.dayFocusHint.textContent = "Starte den Fokus direkt aus der Tagesliste.";
  }
}

function dayTaskMarkup(task) {
  const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
  const seconds = getTaskSeconds(task);
  const isActive = Boolean(state.activeTimer && state.activeTimer.taskId === task.id);
  return `
    <article class="day-task ${isFixed(task) ? "is-fixed" : ""}" data-day-task-id="${escapeHtml(task.id)}" tabindex="0" draggable="true" aria-label="${isFixed(task) ? `${timeRangeLabel(task)} ` : ""}${escapeHtml(task.title)} – bearbeiten">
      <button type="button" class="day-task-check" data-day-check-id="${escapeHtml(task.id)}" aria-label="Als erledigt markieren" title="Erledigt">
        <svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>
      </button>
      <div class="day-task-body">
        <div class="day-task-kicker">
          ${timeChip(task)}
          <span class="task-cat has-icon" style="--cat:${category.color};--cat-ink:${category.ink}">${Object.hasOwn(ICONS, task.icon) ? "" : categoryIcon(task.category)}${escapeHtml(category.label)}</span>
          ${priorityMark(task, "day-task-priority")}
          ${task.seriesId ? repeatBadge(task) : ""}
          ${goalBadgeMarkup(task)}
          ${wandererBadge(task)}
        </div>
        <h3>${renderIcon(task.icon)}${escapeHtml(task.title)}</h3>
        ${task.notes ? `<p class="day-task-notes">${richNote(task.notes)}</p>` : ""}
        <div class="day-task-meta">
          <span><svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg>${formatDuration(task.estimate * 60, "short")}</span>
          ${deadlineMeta(task)}
          ${seconds > 0 || isActive ? `<span class="day-task-actual ${isActive ? "is-live" : ""}" data-day-elapsed="${escapeHtml(task.id)}">${formatTracked(seconds)}</span>` : ""}
        </div>
      </div>
      <div class="day-task-actions">
        ${isActive || isFocusable(task, isoDate(new Date())) ? `<button type="button" class="day-task-action ${isActive ? "is-active" : ""}" data-day-focus-id="${escapeHtml(task.id)}" aria-label="${isActive ? "Timer stoppen" : "Fokus starten"}" title="${isActive ? "Timer stoppen" : "Fokus starten"}">
          <svg class="icon" aria-hidden="true"><use href="${isActive ? "#i-pause" : "#i-play"}"/></svg>
        </button>` : ""}
        <button type="button" class="day-task-action" data-move-id="${escapeHtml(task.id)}" aria-label="Aufgabe verschieben" title="Verschieben (M)" aria-keyshortcuts="M">
          <svg class="icon" aria-hidden="true"><use href="#i-move"/></svg>
        </button>
        <button type="button" class="day-task-action" data-clone-id="${escapeHtml(task.id)}" aria-label="Aufgabe duplizieren" title="Duplizieren">
          <svg class="icon" aria-hidden="true"><use href="#i-copy"/></svg>
        </button>
        <button type="button" class="day-task-action" data-day-edit-id="${escapeHtml(task.id)}" aria-label="Aufgabe bearbeiten" title="Bearbeiten">
          <svg class="icon" aria-hidden="true"><use href="#i-chevron-right"/></svg>
        </button>
      </div>
    </article>
  `;
}

function renderDayTasks(openTasks, doneTasks) {
  dom.dayOpenCount.textContent = String(openTasks.length);
  if (openTasks.length) {
    dom.dayTaskList.innerHTML = openTasks.map(dayTaskMarkup).join("");
  } else {
    dom.dayTaskList.innerHTML = `
      <div class="day-empty-state">
        <svg class="icon" aria-hidden="true"><use href="#i-sun"/></svg>
        <strong>${doneTasks.length ? "Alles erledigt." : "Der Tag ist noch frei."}</strong>
        <span>${doneTasks.length ? "Zeit für eine Pause – oder für etwas Neues." : "Füge eine Aufgabe hinzu und mach den ersten Schritt."}</span>
        <button type="button" class="btn btn-secondary" data-day-empty-add>${doneTasks.length ? "Noch etwas planen" : "Aufgabe hinzufügen"}</button>
      </div>
    `;
  }

  dom.dayDoneCount.textContent = String(doneTasks.length);
  if (doneTasks.length) {
    dom.dayTaskDone.innerHTML = doneTasks.map((task) => {
      const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
      const seconds = getTaskSeconds(task);
      return `
        <div class="day-done-item">
          <span class="day-done-check" aria-hidden="true"><svg class="icon"><use href="#i-check"/></svg></span>
          <div class="day-done-body">
            <button type="button" class="day-done-open" data-day-edit-id="${escapeHtml(task.id)}" title="Details ansehen und bearbeiten"><strong>${renderIcon(task.icon)}${escapeHtml(task.title)}</strong></button>
            <span>${escapeHtml(category.label)} · ${seconds > 0 ? formatTracked(seconds) : "ohne erfasste Zeit"}</span>
            ${seconds > 0 ? "" : `<button type="button" class="log-time-link" data-log-time-id="${escapeHtml(task.id)}">Zeit eintragen</button>`}
          </div>
          <button type="button" class="reopen-btn" data-reopen-id="${escapeHtml(task.id)}" title="Wieder auf die Liste setzen">
            <svg class="icon" aria-hidden="true"><use href="#i-undo"/></svg>
            Wieder öffnen
          </button>
        </div>
      `;
    }).join("");
  } else {
    dom.dayTaskDone.innerHTML = `<p class="day-done-empty">Noch nichts abgehakt.</p>`;
  }
}

function renderDayBalance(tasks, doneTasks, openTasks, focusSeconds, plannedSeconds, progress) {
  dom.dayBalanceRing.style.setProperty("--score", String(progress));
  dom.dayBalancePct.textContent = `${progress} %`;
  dom.dayBalanceCaption.textContent = `${doneTasks.length} von ${tasks.length}`;
  dom.dayPlannedTime.textContent = formatDuration(plannedSeconds, "short");
  dom.dayTrackedTime.textContent = formatDuration(focusSeconds, "short");
  dom.dayOpenSide.textContent = String(openTasks.length);

  const categoryStats = Object.entries(CATEGORIES).map(([key, category]) => {
    const items = tasks.filter((task) => task.category === key);
    return { key, category, count: items.length };
  }).filter((item) => item.count > 0).sort((a, b) => b.count - a.count);

  if (!categoryStats.length) {
    dom.dayCategoryList.innerHTML = `<p class="day-category-empty">Sobald du planst, siehst du hier deine Verteilung.</p>`;
    return;
  }

  dom.dayCategoryList.innerHTML = categoryStats.map((item) => `
    <div class="day-category-row" style="--cat:${item.category.color}">
      <span class="day-category-name" style="--cat-ink:${item.category.ink}">${categoryIcon(item.key)}${escapeHtml(item.category.label)}</span>
      <strong>${item.count}</strong>
      <span class="day-category-track" aria-hidden="true"><i style="width:${(item.count / tasks.length) * 100}%"></i></span>
    </div>
  `).join("");
}

