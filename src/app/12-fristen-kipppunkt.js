/* --------------------------------------------------------------------------
   Fristen mit Kipppunkt: from a deadline back to the last day a start still
   works, using only the time a day realistically has (free gaps between fixed
   commitments, capped by the learned daily capacity, minus flexible work
   already planned there). Information only – nothing moves by itself.
   -------------------------------------------------------------------------- */

/** Kipppunkte of all open tasks with a deadline: Map task id -> plan entry. */
function deadlineModel() {
  const todayKey = isoDate(new Date());
  const days = deadlineDays(state.tasks, todayKey);
  const withDeadline = state.tasks.filter((task) => hasDeadline(task) && isOpen(task));
  if (!withDeadline.length) return new Map();

  const calibration = buildCalibration(state.tasks);
  const capacity = dailyCapacity(state.tasks, todayKey, state.sessions);
  const capacityMinutes = capacity ? capacity.seconds / 60 : null;
  const frame = loadDayFrame();
  const usableByDay = new Map();
  if (days.length) {
    const byDay = tasksInRange(days[0], days[days.length - 1]);
    days.forEach((day) => {
      const tasks = byDay.get(day) || [];
      const fixed = tasks.filter((task) => isFixed(task) && isOpen(task));
      const gaps = computeGaps({ blocks: fixed.map(blockOf), frame, now: day === todayKey ? minutesNow() : null });
      const gapMinutes = gaps.reduce((sum, gap) => sum + gap.minutes, 0);
      const fixedMinutes = fixed.reduce((sum, task) => sum + task.estimate, 0);
      // Flexible work already planned that day, except tasks with a deadline: those are being planned here.
      const plannedMinutes = tasks
        .filter((task) => !isFixed(task) && isOpen(task) && !hasDeadline(task))
        .reduce((sum, task) => sum + neededMinutes({ ...task, spent: getTaskSeconds(task) }, calibration), 0);
      usableByDay.set(day, usableMinutes({ gapMinutes, fixedMinutes, plannedMinutes, capacityMinutes }));
    });
  }
  return planDeadlines({
    tasks: withDeadline,
    todayKey,
    usableByDay,
    needOf: (task) => neededMinutes({ ...task, spent: getTaskSeconds(task) }, calibration),
  });
}

function kippText(entry, { short = false } = {}) {
  const todayKey = isoDate(new Date());
  const deadline = formatDayShort(parseISODate(entry.deadline));
  if (entry.status === DEADLINE_STATUS.passed) return `Frist vorbei (${deadline})`;
  if (entry.status === DEADLINE_STATUS.far) return `Frist ${deadline}`;
  if (entry.status === DEADLINE_STATUS.short) {
    return short ? `Frist ${deadline} · reicht nicht mehr` : `Frist ${deadline}: selbst ab heute fehlen ≈ ${formatDuration(entry.shortBy * 60, "short")}`;
  }
  if (entry.status === DEADLINE_STATUS.today) return `Frist ${deadline} · heute anfangen`;
  const kipp = entry.kipp === isoDate(addDays(parseISODate(todayKey), 1)) ? "morgen" : formatDayShort(parseISODate(entry.kipp));
  return `Frist ${deadline} · spätestens ${kipp} anfangen`;
}

/** The quiet line on a task in the day list. */
function deadlineMeta(task) {
  if (!hasDeadline(task) || isSettled(task)) return "";
  const entry = ui.deadlines.get(task.id);
  if (!entry) return "";
  const urgent = needsAttention(entry);
  return `<span class="day-task-deadline ${urgent ? "is-urgent" : ""}" title="Kipppunkt: letzter Tag, an dem ein Start bis zur Frist noch reicht">${escapeHtml(kippText(entry, { short: true }))}</span>`;
}

/** Day view of today: every task whose tipping point is today, tomorrow, or already behind. */
function renderDayDeadlines(dayKey, todayKey) {
  const entries = dayKey === todayKey
    ? Array.from(ui.deadlines.entries())
      .filter(([, entry]) => needsAttention(entry))
      .map(([id, entry]) => ({ ...entry, task: taskById(id) }))
      .filter((entry) => entry.task)
      .sort(compareUrgency)
    : [];
  dom.dayDeadlines.hidden = entries.length === 0;
  if (!entries.length) {
    dom.dayDeadlinesList.innerHTML = "";
    return;
  }
  const capacityKnown = Boolean(ui.inRenderPass && ui.planContext && ui.planContext.todayKey === todayKey
    ? ui.planContext.capacity
    : dailyCapacity(state.tasks, todayKey, state.sessions));
  dom.dayDeadlinesCount.textContent = String(entries.length);
  dom.dayDeadlinesIntro.textContent = `Bei ${entries.length === 1 ? "dieser Aufgabe" : "diesen Aufgaben"} entscheidet sich bald, ob die Frist hält. `
    + (capacityKnown
      ? "Gerechnet mit den freien Lücken zwischen deinen festen Terminen, gedeckelt durch deine übliche Tageskapazität."
      : "Gerechnet mit den freien Lücken zwischen deinen festen Terminen – deine Tageskapazität kennt woche. noch nicht, also eher optimistisch.");
  dom.dayDeadlinesList.innerHTML = entries.map((entry) => {
    const { task } = entry;
    const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
    const title = escapeHtml(task.title);
    const id = escapeHtml(task.id);
    const statusClass = {
      [DEADLINE_STATUS.today]: "is-today",
      [DEADLINE_STATUS.short]: "is-short",
      [DEADLINE_STATUS.passed]: "is-passed",
    }[entry.status] || "";
    const free = entry.available !== null && entry.status !== DEADLINE_STATUS.passed
      ? ` · braucht ≈ ${formatDuration(entry.need * 60, "short")}, bis zur Frist frei ≈ ${formatDuration(entry.available * 60, "short")}`
      : "";
    const onToday = task.day === todayKey;
    const action = entry.status === DEADLINE_STATUS.passed
      ? `<button type="button" class="triage-btn" data-deadline-action="open" data-deadline-id="${id}" aria-label="„${title}“ öffnen: Frist oder Tag anpassen">Frist anpassen</button>`
      : (onToday
        ? `<button type="button" class="triage-btn is-primary" data-deadline-action="focus" data-deadline-id="${id}" aria-label="„${title}“ als Fokusaufgabe wählen">Fokus wählen</button>`
        : `<button type="button" class="triage-btn is-primary" data-deadline-action="today" data-deadline-id="${id}" aria-label="„${title}“ auf heute legen und anfangen">Heute anfangen</button>`);
    return `
      <li class="triage-row ${statusClass}" data-deadline-row="${id}">
        <div class="triage-task">
          <span class="triage-dot" style="--cat:${category.color};--cat-ink:${category.ink}" aria-hidden="true">${categoryIcon(task.category)}</span>
          <div class="triage-copy">
            <button type="button" class="triage-open" data-deadline-action="open" data-deadline-id="${id}" aria-label="„${title}“ öffnen" aria-describedby="deadline-meta-${id}"><strong>${title}</strong></button>
            <small id="deadline-meta-${id}"><span class="deadline-kipp">${escapeHtml(kippText(entry))}</span>${escapeHtml(free)}${isISODate(task.day) ? ` · geplant ${escapeHtml(formatDayShort(parseISODate(task.day)))}` : " · ungeplant"}</small>
          </div>
        </div>
        <div class="triage-actions" role="group" aria-label="Aktion für „${title}“">${action}</div>
      </li>`;
  }).join("");
}

function handleDeadlineClick(event) {
  const button = event.target.closest("[data-deadline-action]");
  const row = event.target.closest("[data-deadline-row]");
  if (!button) {
    if (row && !event.target.closest("button, .triage-actions")) openTaskDialog(row.dataset.deadlineRow);
    return;
  }
  const task = taskById(button.dataset.deadlineId);
  if (!task) return;
  const action = button.dataset.deadlineAction;
  if (action === "open") openTaskDialog(task.id, null, { focusDeadline: true });
  else if (action === "today") planTaskForToday(task.id);
  else if (action === "focus") {
    if (state.activeTimer) {
      showToast("Der Timer läuft noch – erst stoppen, dann die nächste Aufgabe wählen.");
      return;
    }
    if (!guardFocusable(task)) return;
    state.focusTaskId = task.id;
    saveState();
    renderAll();
    dom.dayFocusToggle.focus();
    showToast(`Fokus auf „${task.title}“ – starten mit Enter.`);
  }
}

/** Task dialog: fill the optional deadline (single tasks only). */
function fillDeadline(task, cloning = false) {
  dom.taskDeadline.value = task && task.deadline && !cloning ? task.deadline : "";
  dom.taskDeadline.setCustomValidity("");
  dom.taskDeadline.dataset.saved = task && !cloning ? (task.deadline || "") : "";
  syncDeadlineField();
}

function syncDeadlineField() {
  const isSeries = dom.taskRepeat.value !== "none" || ui.editScope === "occurrence";
  dom.deadlineField.hidden = isSeries;
  renderDeadlineHint();
}

function renderDeadlineHint() {
  const value = dom.taskDeadline.value;
  dom.taskDeadlineClear.hidden = !value;
  dom.taskDeadlineHint.classList.remove("is-urgent");
  if (!value) {
    dom.taskDeadlineHint.textContent = "Mit Frist rechnet woche. aus, wann du spätestens anfangen musst.";
    return;
  }
  const entry = ui.editingId && value === dom.taskDeadline.dataset.saved ? ui.deadlines.get(taskSeries(taskById(ui.editingId))?.id) : null;
  if (!entry) {
    dom.taskDeadlineHint.textContent = "Nach dem Speichern rechnet woche. den Kipppunkt aus: den letzten Tag, an dem ein Start noch reicht.";
    return;
  }
  dom.taskDeadlineHint.classList.toggle("is-urgent", needsAttention(entry));
  const texts = {
    [DEADLINE_STATUS.passed]: "Die Frist ist vorbei. Neue Frist setzen oder die Aufgabe loslassen?",
    [DEADLINE_STATUS.far]: "Die Frist ist mehr als drei Wochen entfernt. Den Kipppunkt rechnet woche. ab drei Wochen vorher.",
    [DEADLINE_STATUS.short]: `Selbst ab heute fehlen bis zur Frist ≈ ${formatDuration(entry.shortBy * 60, "short")}. Kleiner machen, Frist klären oder Platz schaffen.`,
    [DEADLINE_STATUS.today]: "Kipppunkt heute: Fängst du später an, reicht die freie Zeit bis zur Frist nicht mehr.",
  };
  dom.taskDeadlineHint.textContent = texts[entry.status]
    || `Kipppunkt ${formatDayLong(parseISODate(entry.kipp))}: bis dahin reicht ein Start. Braucht ≈ ${formatDuration(entry.need * 60, "short")}, bis zur Frist frei ≈ ${formatDuration(entry.available * 60, "short")}.`;
}

