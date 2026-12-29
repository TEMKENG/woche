/* --------------------------------------------------------------------------
   Weichenstellung: decide every leftover (today, suggested day, done, let go)
   -------------------------------------------------------------------------- */

/** Quiet trace on a card once a task has wandered forward at least three times. */
function wandererBadge(task, compact = false) {
  if (task.seriesId || !isWanderer(task)) return "";
  const text = `${task.deferrals}× gewandert`;
  const detail = `${text}: schon ${task.deferrals}-mal von einem vergangenen Tag weitergeschoben`;
  return `<span class="wander-badge" title="${detail}" aria-label="${detail}">${compact ? `${task.deferrals}×` : text}</span>`;
}

const TRIAGE_REASONS = {
  fits: "passt noch rein",
  lightest: "leichtester Tag",
};

function snapshotPlacement(tasks) {
  return tasks.map((task) => ({
    id: task.id,
    day: task.day,
    time: task.time || null,
    deferrals: Number(task.deferrals) || 0,
  }));
}

/** Undo for moves: only tasks still open and still where we put them go back. */
function restorePlacement(previous, movedTo = null) {
  previous.forEach(({ id, day, time = null, deferrals }) => {
    const task = state.tasks.find((item) => item.id === id);
    if (!task || isSettled(task)) return;
    if (movedTo && movedTo.get(id) !== task.day) return;
    task.day = day;
    task.time = day ? time : null;
    task.deferrals = deferrals;
  });
  saveState();
  renderAll();
}

/** Open tasks (single and series occurrences) for arbitrary days, also outside the shown week. */
function openTasksByDay(days) {
  const result = Object.fromEntries(days.map((day) => [day, []]));
  const sorted = days.slice().sort();
  state.tasks.forEach((task) => {
    if (task.repeat) {
      expandSeries(task, sorted[0], sorted[sorted.length - 1]).forEach(({ key, day }) => {
        const occurrence = createTaskOccurrence(task, key);
        if (!occurrence.done && result[day]) result[day].push(occurrence);
      });
    } else if (isOpen(task) && result[task.day]) {
      result[task.day].push(task);
    }
  });
  return result;
}

function triagePlan(todayKey) {
  const leftovers = collectLeftovers(state.tasks, todayKey);
  if (!leftovers.length) return { leftovers, plan: new Map(), capacitySeconds: null };
  const cached = ui.inRenderPass && ui.planContext && ui.planContext.todayKey === todayKey ? ui.planContext : null;
  const calibration = cached ? cached.calibration : buildCalibration(state.tasks);
  const capacity = cached ? cached.capacity : dailyCapacity(state.tasks, todayKey, state.sessions);
  const capacitySeconds = capacity ? capacity.seconds : null;
  const plan = planLeftovers(leftovers, {
    todayKey,
    openByDay: openTasksByDay(triageHorizon(todayKey)),
    calibration,
    capacitySeconds,
  });
  return { leftovers, plan: new Map(plan.map((entry) => [entry.id, entry])), capacitySeconds };
}

function triageDayLabel(entry) {
  const date = parseISODate(entry.day);
  const day = `${WEEKDAYS_SHORT[(date.getDay() + 6) % 7]} ${date.getDate()}.`;
  return { day, reason: entry.nextWeek ? "neue Woche" : TRIAGE_REASONS[entry.reason] };
}

function isTriageCollapsed() {
  if (typeof ui.triageCollapsed === "boolean") return ui.triageCollapsed;
  try {
    return window.localStorage.getItem(TRIAGE_COLLAPSED_KEY) === "1";
  } catch (error) {
    return Boolean(ui.triageCollapsed);
  }
}

/** Folded: only the head with the count stays, everything else is out of the way. */
function applyTriageCollapsed() {
  const collapsed = isTriageCollapsed();
  dom.dayTriage.classList.toggle("is-collapsed", collapsed);
  dom.dayTriageBody.hidden = collapsed;
  dom.dayTriageToggle.setAttribute("aria-expanded", String(!collapsed));
  dom.dayTriageToggleLabel.textContent = collapsed ? "Ausklappen" : "Einklappen";
  dom.dayTriageToggle.title = collapsed
    ? "Weichenstellung ausklappen: alle liegen gebliebenen Aufgaben zeigen"
    : "Weichenstellung einklappen";
  if (collapsed) dom.dayTriageAllBtn.hidden = true;
}

function toggleTriageCollapsed() {
  const collapsed = !isTriageCollapsed();
  ui.triageCollapsed = collapsed;
  try {
    if (collapsed) window.localStorage.setItem(TRIAGE_COLLAPSED_KEY, "1");
    else window.localStorage.removeItem(TRIAGE_COLLAPSED_KEY);
  } catch (error) {
    // Blocked storage: the choice holds until the page is reloaded.
  }
  renderAll();
  dom.dayTriageToggle.focus();
}

function renderDayTriage(dayKey, todayKey) {
  const { leftovers, plan, capacitySeconds } = dayKey === todayKey
    ? triagePlan(todayKey)
    : { leftovers: [], plan: new Map(), capacitySeconds: null };
  dom.dayTriage.hidden = leftovers.length === 0;
  if (!leftovers.length) {
    dom.dayTriageList.innerHTML = "";
    return;
  }

  const count = `${leftovers.length} ${plural(leftovers.length, "Aufgabe", "Aufgaben")}`;
  dom.dayTriageCount.textContent = String(leftovers.length);
  dom.dayTriageIntro.textContent = `${count} von vergangenen Tagen ${plural(leftovers.length, "wartet", "warten")} auf eine Entscheidung. `
    + (capacitySeconds
      ? `Vorschläge berücksichtigen, was auf den Tagen schon liegt, und deine Tageskapazität von ${formatDuration(capacitySeconds, "long")}.`
      : "Vorschläge legen sie auf die Tage, auf denen am wenigsten liegt.");
  dom.dayTriageAllBtn.hidden = leftovers.length < 2 || isTriageCollapsed();
  applyTriageCollapsed();

  const planCtx = getPlanningContext();
  dom.dayTriageList.innerHTML = leftovers.map((task) => {
    const entry = plan.get(task.id);
    const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
    const title = escapeHtml(task.title);
    const wanderer = isWanderer(task);
    const age = wanderAgeDays(task, todayKey);
    const label = entry ? triageDayLabel(entry) : null;
    const longDay = entry ? formatDayLong(parseISODate(entry.day)) : "";
    const conflicts = entry && isFixed(task) ? findTimeConflicts(planCtx, task, entry.day) : [];
    const conflictNote = conflicts.length
      ? ` · <span class="triage-conflict">Konflikt am ${escapeHtml(label.day)} mit ${escapeHtml(conflicts[0].title)} (${escapeHtml(conflicts[0].range)})</span>`
      : "";
    return `
      <li class="triage-row ${wanderer ? "is-wanderer" : ""}" data-triage-row="${escapeHtml(task.id)}">
        <div class="triage-task">
          <span class="triage-dot" style="--cat:${category.color};--cat-ink:${category.ink}" aria-hidden="true">${categoryIcon(task.category)}</span>
          <div class="triage-copy">
            <button type="button" class="triage-open" data-triage-action="open" data-triage-id="${escapeHtml(task.id)}" aria-label="„${title}“ öffnen: Details ansehen und bearbeiten" aria-describedby="triage-meta-${escapeHtml(task.id)}" title="Details ansehen und bearbeiten"><strong>${title}</strong></button>
            <small id="triage-meta-${escapeHtml(task.id)}">${formatDayShort(parseISODate(task.day))} · ${formatDuration(task.estimate * 60, "short")} · ${escapeHtml(category.label)}${task.deadline ? ` · ${task.deadline < todayKey ? "Frist vorbei" : `Frist ${formatDayShort(parseISODate(task.deadline))}`}` : ""}${task.nextStep ? ` · weiter bei: ${escapeHtml(task.nextStep)}` : ""}${conflictNote}</small>
            ${wanderer ? `
              <p class="triage-wander">
                <span>${task.deferrals}× gewandert${age > 0 ? `, seit ${age} ${plural(age, "Tag", "Tagen")} unterwegs` : ""}. Vielleicht ist sie zu groß?</span>
                <button type="button" class="triage-link" data-triage-action="shrink" data-triage-id="${escapeHtml(task.id)}" aria-label="„${title}“ kleiner machen: Schätzung ändern">Kleiner machen</button>
              </p>` : ""}
          </div>
        </div>
        <div class="triage-actions" role="group" aria-label="Entscheidung für „${title}“">
          <button type="button" class="triage-btn is-primary" data-triage-action="today" data-triage-id="${escapeHtml(task.id)}" aria-label="„${title}“ auf heute holen">Heute</button>
          ${entry ? `<button type="button" class="triage-btn" data-triage-action="suggest" data-triage-id="${escapeHtml(task.id)}" data-triage-day="${entry.day}" aria-label="„${title}“ auf ${longDay} legen, ${label.reason}" title="${escapeHtml(label.reason)}">${label.day} <small>${escapeHtml(label.reason)}</small></button>` : ""}
          <button type="button" class="triage-btn" data-triage-action="done" data-triage-id="${escapeHtml(task.id)}" aria-label="„${title}“ als erledigt markieren">Erledigt</button>
          <button type="button" class="triage-btn is-quiet" data-triage-action="drop" data-triage-id="${escapeHtml(task.id)}" aria-label="„${title}“ loslassen">Loslassen</button>
        </div>
      </li>
    `;
  }).join("");
}

/** After a decision the keyboard focus stays in the list instead of falling to <body>. */
function focusTriageRow(index) {
  const rows = dom.dayTriageList.querySelectorAll("[data-triage-row]");
  const row = rows[Math.min(index, rows.length - 1)];
  const target = row ? row.querySelector("[data-triage-action='today']") : dom.dayOpenTitle;
  if (target) {
    if (!row) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: !row });
  }
}

function moveLeftover(task, day, message) {
  const today = isoDate(new Date());
  const previous = snapshotPlacement([task]);
  Object.assign(task, applyDeferral(task, day, today));
  state.isDemo = false;
  saveState();
  ui.justMovedId = task.id;
  renderAll();
  ui.justMovedId = null;
  showToast(message, {
    label: "Rückgängig",
    duration: 6000,
    action: () => {
      restorePlacement(previous, new Map([[task.id, day]]));
      showToast("Aufgabe liegt wieder an ihrem alten Tag.");
    },
  });
}

/**
 * Lets a task go: removed together with its bookings, restorable for a few
 * seconds. Without a confirm dialog because the undo is the safety net.
 */
function letGoTask(task) {
  if (state.activeTimer && state.activeTimer.taskId === task.id) stopTimer({ silent: true });
  const index = state.tasks.indexOf(task);
  const sessions = state.sessions.filter((session) => session.taskId === task.id);
  const wasFocus = state.focusTaskId === task.id;
  state.tasks = state.tasks.filter((item) => item !== task);
  state.sessions = state.sessions.filter((session) => session.taskId !== task.id);
  if (wasFocus) state.focusTaskId = null;
  state.isDemo = false;
  saveState();
  renderAll();
  showToast(`„${task.title}“ losgelassen.`, {
    label: "Rückgängig",
    duration: 6000,
    action: () => {
      // A deliberate restore: stamped so it also wins against the tombstone in other tabs.
      const now = Date.now();
      if (!taskById(task.id)) state.tasks.splice(Math.min(index, state.tasks.length), 0, markRestored(task, now));
      const known = new Set(state.sessions.map((session) => session.id));
      state.sessions.push(...sessions.filter((session) => !known.has(session.id))
        .map((session) => markRestored(session, now)));
      if (wasFocus && !state.focusTaskId) state.focusTaskId = task.id;
      syncTrackedTime(state);
      saveState();
      renderAll();
      showToast("Aufgabe ist wieder da.");
    },
  });
}

function distributeLeftovers() {
  const today = isoDate(new Date());
  const { leftovers, plan } = triagePlan(today);
  const tasks = leftovers.filter((task) => plan.has(task.id));
  if (!tasks.length) return;
  const previous = snapshotPlacement(tasks);
  const movedTo = new Map();
  tasks.forEach((task) => {
    const { day } = plan.get(task.id);
    Object.assign(task, applyDeferral(task, day, today));
    movedTo.set(task.id, day);
  });
  state.isDemo = false;
  saveState();
  renderAll();
  const days = new Set(movedTo.values()).size;
  showToast(`${tasks.length} ${plural(tasks.length, "Aufgabe", "Aufgaben")} auf ${days} ${plural(days, "Tag", "Tage")} verteilt.`, {
    label: "Rückgängig",
    duration: 6000,
    action: () => {
      restorePlacement(previous, movedTo);
      showToast("Aufgaben liegen wieder an ihrem alten Tag.");
    },
  });
  dom.dayOpenTitle.setAttribute("tabindex", "-1");
  dom.dayOpenTitle.focus({ preventScroll: true });
}

function handleTriageClick(event) {
  const button = event.target.closest("[data-triage-action]");
  if (!button) {
    // The whole row opens the details; buttons inside it keep their own action.
    // Selecting text in the row is not a click on the task.
    // The gap between the decision buttons belongs to the decisions, not to the details.
    const row = event.target.closest("[data-triage-row]");
    if (!row || event.target.closest("button, a, input, select, textarea, .triage-actions")) return;
    const selection = window.getSelection ? window.getSelection() : null;
    if (selection && !selection.isCollapsed && row.contains(selection.anchorNode) && String(selection).trim()) return;
    if (taskById(row.dataset.triageRow)) openTaskDialog(row.dataset.triageRow);
    return;
  }
  const task = taskById(button.dataset.triageId);
  if (!task) return;
  const rows = Array.from(dom.dayTriageList.querySelectorAll("[data-triage-row]"));
  const index = rows.findIndex((row) => row.dataset.triageRow === task.id);
  const action = button.dataset.triageAction;
  const today = isoDate(new Date());

  if (action === "today") {
    moveLeftover(task, today, `„${task.title}“ auf heute geholt.`);
  } else if (action === "suggest" && isISODate(button.dataset.triageDay)) {
    const day = button.dataset.triageDay;
    moveLeftover(task, day, `„${task.title}“ auf ${formatDayLong(parseISODate(day))} gelegt.`);
  } else if (action === "done") {
    requestTaskCompletion(task, event);
  } else if (action === "drop") {
    letGoTask(task);
  } else if (action === "shrink") {
    openTaskDialog(task.id, null, { focusEstimate: true });
    return;
  } else if (action === "open") {
    openTaskDialog(task.id);
    return;
  }
  focusTriageRow(Math.max(0, index));
}

function selectedEstimateMinutes() {
  return dom.taskEstimate.value === "custom"
    ? Number(dom.taskEstimateCustom.value)
    : Number(dom.taskEstimate.value);
}

function updateEstimateHint() {
  if (!dom.estimateHint) return;
  const calibration = ui.calibration || buildCalibration(state.tasks);
  const minutes = selectedEstimateMinutes();
  const info = factorFor(calibration, dom.taskCategory.value);
  if (!info || !Number.isInteger(minutes) || minutes < 1 || minutes > 600) {
    dom.estimateHint.hidden = true;
    dom.estimateHint.textContent = "";
    return;
  }

  const category = CATEGORIES[dom.taskCategory.value] || CATEGORIES.sonstiges;
  const subject = info.scope === "category" ? `${category.label}: Du brauchst meist` : "Du brauchst meist";
  const realistic = Math.max(1, Math.round(minutes * info.factor));
  dom.estimateHint.textContent = Math.abs(info.factor - 1) < 0.1
    ? `${info.scope === "category" ? `${category.label}: Deine` : "Deine"} Schätzungen treffen meist genau.`
    : `${subject} ${formatFactor(info.factor)} deiner Schätzung – realistisch ≈ ${formatDuration(realistic * 60, "short")}.`;
  dom.estimateHint.hidden = false;
  renderTaskDialogImpact();
}

