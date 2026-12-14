/* --------------------------------------------------------------------------
   Wiederkehr-Gedächtnis (js/rhythm-memory.js)

   Recurring things that never became a series ("Haare schneiden" every six
   weeks, "Winterreifen" each autumn) are recognised from completed tasks and
   offered again in time. Nothing is stored in the shared document: accepting
   creates an ordinary task or series, and "later" / "never" live only in this
   browser (RHYTHM_DISMISS_KEY).
   -------------------------------------------------------------------------- */

function loadRhythmDismissals(todayKey = isoDate(new Date())) {
  try {
    const raw = window.localStorage.getItem(RHYTHM_DISMISS_KEY);
    return normalizeDismissals(raw ? JSON.parse(raw) : null, todayKey);
  } catch (error) {
    return {};
  }
}

function writeRhythmDismissals(dismissals) {
  try {
    window.localStorage.setItem(RHYTHM_DISMISS_KEY, JSON.stringify(dismissals));
  } catch (error) {
    /* local storage may be blocked: the dismissal then lasts for this session */
  }
  ui.rhythmDismissals = dismissals;
  ui.rhythmCache = null;
}

/**
 * Suggestions for today. Clustering a year of tasks costs a few milliseconds,
 * so the result is kept until the saved data, the day or the dismissals change.
 */
function currentRhythmSuggestions() {
  const todayKey = isoDate(new Date());
  if (!ui.rhythmDismissals || ui.rhythmDismissalsDay !== todayKey) {
    ui.rhythmDismissals = loadRhythmDismissals(todayKey);
    ui.rhythmDismissalsDay = todayKey;
    ui.rhythmCache = null;
  }
  const cache = ui.rhythmCache;
  if (cache && persistedRaw !== null && cache.todayKey === todayKey && cache.raw === persistedRaw
    && cache.tasks === state.tasks && cache.count === state.tasks.length) {
    return cache.value;
  }
  const value = rhythmSuggestions({
    tasks: state.tasks,
    sessions: state.sessions,
    todayKey,
    dismissals: ui.rhythmDismissals,
  });
  ui.rhythmCache = { todayKey, raw: persistedRaw, tasks: state.tasks, count: state.tasks.length, value };
  return value;
}

function rhythmBySignature(signature) {
  return currentRhythmSuggestions().find((item) => item.signature === signature) || null;
}

/** "heute", "morgen" or "Fr, 28. Nov" */
function rhythmDayLabel(dayKey) {
  const today = new Date();
  if (dayKey === isoDate(today)) return "heute";
  if (dayKey === isoDate(addDays(today, 1))) return "morgen";
  return formatDayShort(parseISODate(dayKey));
}

function rhythmItemMarkup(item) {
  const category = CATEGORIES[item.category] || CATEGORIES.sonstiges;
  const meta = explainRhythm(item, (day) => formatDayShort(parseISODate(day)));
  const signature = escapeHtml(item.signature);
  const when = rhythmDayLabel(item.suggestedDay);
  const planLabel = when === "heute" ? "Heute einplanen" : `Für ${when} einplanen`;
  const status = item.kind === "echo" ? RHYTHM_TEXT.echo : RHYTHM_TEXT.status[item.status];
  const series = item.seriesRule
    ? `<button type="button" class="text-btn rhythm-series" data-rhythm-series="${signature}">Als Serie anlegen</button>`
    : "";
  return `
    <li class="rhythm-item" data-rhythm="${signature}" data-status="${item.status}" data-kind="${item.kind}" style="--cat:${category.color};--cat-ink:${category.ink}">
      <span class="rhythm-cat" aria-hidden="true">${categoryIcon(item.category)}</span>
      <div class="rhythm-body">
        <p class="rhythm-title">
          <span class="rhythm-name">${escapeHtml(item.title)}</span>
          <span class="rhythm-status">${escapeHtml(status)}</span>
        </p>
        <p class="rhythm-meta">${escapeHtml(meta)} · ~${escapeHtml(formatDuration(item.estimate * 60, "short"))}</p>
        <div class="rhythm-cycle" aria-hidden="true"><span style="--progress:${rhythmProgress(item)}"></span></div>
      </div>
      <div class="rhythm-actions">
        <button type="button" class="btn btn-secondary rhythm-plan" data-rhythm-plan="${signature}">
          <svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>
          <span>${escapeHtml(planLabel)}</span>
        </button>
        ${series}
        <button type="button" class="text-btn rhythm-snooze" data-rhythm-snooze="${signature}">Später</button>
        <button type="button" class="icon-btn rhythm-dismiss" data-rhythm-dismiss="${signature}" aria-label="„${escapeHtml(item.title)}“ nicht mehr vorschlagen" title="Nicht mehr vorschlagen">
          <svg class="icon" aria-hidden="true"><use href="#i-x"/></svg>
        </button>
      </div>
    </li>`;
}

/** How far the current cycle has run, 0..1 (the thin line under each item). */
function rhythmProgress(item) {
  const last = parseISODate(item.lastDay).getTime();
  const next = parseISODate(item.nextDay).getTime();
  const now = parseISODate(isoDate(new Date())).getTime();
  if (!(next > last)) return 1;
  return Math.max(0, Math.min(1, (now - last) / (next - last))).toFixed(3);
}

function renderRhythm() {
  if (!dom.rhythmPanel) return;
  const items = isCurrentWeek() ? currentRhythmSuggestions() : [];
  dom.rhythmPanel.hidden = items.length === 0;
  if (!items.length) {
    dom.rhythmList.innerHTML = "";
    return;
  }
  const due = items.filter((item) => item.status !== "soon").length;
  dom.rhythmLead.textContent = due
    ? `${due} ${plural(due, "Sache steht", "Sachen stehen")} nach deinem eigenen Rhythmus wieder an und ${due === 1 ? "ist" : "sind"} noch nicht geplant.`
    : "Bald wieder dran, nach deinem eigenen Rhythmus. Noch nicht geplant.";
  dom.rhythmList.innerHTML = items.map(rhythmItemMarkup).join("");
}

function renderDayRhythmHint() {
  if (!dom.dayRhythmHint) return;
  const isToday = isoDate(ui.anchor) === isoDate(new Date());
  const due = isToday ? currentRhythmSuggestions().filter((item) => item.status !== "soon") : [];
  dom.dayRhythmHint.hidden = due.length === 0;
  if (!due.length) return;
  const names = due.slice(0, 2).map((item) => `„${item.title}“`).join(" und ");
  dom.dayRhythmHintText.textContent = due.length > 2
    ? `${names} und ${due.length - 2} weitere stehen nach deinem Rhythmus wieder an.`
    : `${names} ${due.length === 1 ? "steht" : "stehen"} nach deinem Rhythmus wieder an.`;
}

function openRhythmPanel() {
  if (!isCurrentWeek()) ui.anchor = new Date();
  if (ui.view !== "week") switchView("week");
  else renderAll();
  if (dom.rhythmPanel && !dom.rhythmPanel.hidden) {
    dom.rhythmPanel.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
    const first = dom.rhythmList.querySelector("[data-rhythm-plan]");
    if (first) first.focus({ preventScroll: true });
  }
}

/** Accepts a suggestion: an ordinary task (or a series) through the normal save path. */
function planRhythm(signature, { asSeries = false } = {}) {
  const item = rhythmBySignature(signature);
  if (!item) return;
  const task = newTaskFromDraft({
    title: item.title,
    day: item.suggestedDay,
    category: item.category,
    priority: item.priority,
    estimate: item.estimate,
  });
  if (asSeries && item.seriesRule) {
    const rule = normalizeRule({ ...item.seriesRule, occurrences: {} }, task.day);
    if (rule) task.repeat = rule;
  }
  state.tasks.push(task);
  state.isDemo = false;
  saveState();
  renderAll();
  const message = task.repeat
    ? `„${task.title}“ ist jetzt eine Serie: ${lowerFirst(describeRule(task.repeat, task.day))}.`
    : `„${task.title}“ für ${rhythmDayLabel(task.day)} eingeplant.`;
  showToast(message, {
    label: "Rückgängig",
    duration: 6000,
    action: () => {
      // Only while untouched: once it was worked on, undo would destroy real data.
      const current = state.tasks.find((candidate) => candidate.id === task.id);
      const booked = state.sessions.some((session) => String(session.taskId).startsWith(task.id));
      if (!current || current.done || booked) return;
      state.tasks = state.tasks.filter((candidate) => candidate.id !== task.id);
      if (state.focusTaskId === task.id) state.focusTaskId = null;
      saveState();
      renderAll();
    },
  });
}

function setRhythmDismissal(signature, until) {
  const item = rhythmBySignature(signature);
  if (!item) return;
  writeRhythmDismissals({ ...loadRhythmDismissals(), [signature]: { until } });
  renderAll();
  const text = until === "never"
    ? `„${item.title}“ wird nicht mehr vorgeschlagen (in diesem Browser).`
    : `„${item.title}“ meldet sich in ${RHYTHM_SNOOZE_LABEL} wieder.`;
  showToast(text, {
    label: "Rückgängig",
    duration: 6000,
    action: () => {
      const restored = { ...loadRhythmDismissals() };
      delete restored[signature];
      writeRhythmDismissals(restored);
      renderAll();
    },
  });
}

function lowerFirst(text) {
  return text ? text.charAt(0).toLowerCase() + text.slice(1) : text;
}

function handleRhythmClick(event) {
  const plan = event.target.closest("[data-rhythm-plan]");
  if (plan) return planRhythm(plan.dataset.rhythmPlan);
  const series = event.target.closest("[data-rhythm-series]");
  if (series) return planRhythm(series.dataset.rhythmSeries, { asSeries: true });
  const snooze = event.target.closest("[data-rhythm-snooze]");
  if (snooze) return setRhythmDismissal(snooze.dataset.rhythmSnooze, snoozeUntil(isoDate(new Date())));
  const dismiss = event.target.closest("[data-rhythm-dismiss]");
  if (dismiss) return setRhythmDismissal(dismiss.dataset.rhythmDismiss, "never");
  return undefined;
}

