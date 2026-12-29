/* --------------------------------------------------------------------------
   Derived data
   -------------------------------------------------------------------------- */

function weekTasks() {
  return tasksByWeek;
}

function prepareTaskIndex() {
  quickCategoryIndex = null;
  categoryIndex = new Map(state.tasks.map((task) => [task.id, task.category]));
  const days = weekDays().map(isoDate);
  tasksByDate = new Map(days.map((day) => [day, []]));

  state.tasks.forEach((task) => {
    if (task.repeat) {
      expandSeries(task, days[0], days[days.length - 1], true).forEach(({ key, day }) => {
        tasksByDate.get(day).push(createTaskOccurrence(task, key));
      });
    } else if (tasksByDate.has(task.day)) {
      tasksByDate.get(task.day).push(task);
    }
  });

  tasksByDate.forEach((tasks) => tasks.sort(compareDayTasks));
  tasksByWeek = Array.from(tasksByDate.values()).flat();
}

/**
 * Order inside a day: open before done; fixed commitments by their start
 * time; flexible tasks by priority. Priority never moves a fixed time.
 */
function compareDayTasks(a, b) {
  if (a.done !== b.done) return Number(a.done) - Number(b.done);
  const byTime = compareByTime(a, b);
  if (byTime !== 0) return byTime;
  const priorityDiff = (TASK_PRIORITY_RANK[a.priority] ?? 1) - (TASK_PRIORITY_RANK[b.priority] ?? 1);
  if (priorityDiff !== 0) return priorityDiff;
  return (a.createdAt || 0) - (b.createdAt || 0);
}

/** Tasks (single tasks and series occurrences) for any range of days, also outside the shown week. */
function tasksInRange(fromKey, toKey) {
  const result = new Map();
  for (let day = parseISODate(fromKey); isoDate(day) <= toKey; day = addDays(day, 1)) result.set(isoDate(day), []);
  state.tasks.forEach((task) => {
    if (task.repeat) {
      expandSeries(task, fromKey, toKey, true).forEach(({ key, day }) => {
        if (result.has(day)) result.get(day).push(createTaskOccurrence(task, key));
      });
    } else if (result.has(task.day)) {
      result.get(task.day).push(task);
    }
  });
  result.forEach((tasks) => tasks.sort(compareDayTasks));
  return result;
}

function tasksForDay(day) {
  return tasksByDate.get(day) || [];
}

/**
 * A view of one occurrence of a series that behaves like a task. `key` is
 * the date the rule generated (stable id); `day` is where it lies now
 * (moved occurrences). Values come from the occurrence's own overrides,
 * then – for a completed one – from the snapshot taken when it was done,
 * then from the series. Writing only touches the occurrence record.
 */
function createTaskOccurrence(series, key) {
  const id = `${series.id}~${key}`;
  const getRecord = () => series.repeat.occurrences[key];
  const ensureRecord = () => {
    if (!getRecord()) series.repeat.occurrences[key] = { done: false, completedAt: null, spent: 0 };
    return getRecord();
  };
  const tidy = () => {
    if (isEmptyOccurrence(getRecord())) delete series.repeat.occurrences[key];
  };
  const value = (field) => {
    const record = getRecord();
    if (record && record[field] !== undefined && record[field] !== null) return record[field];
    if (record && record.done && record.snapshot && record.snapshot[field] !== undefined) return record.snapshot[field];
    return series[field];
  };
  return {
    id,
    seriesId: series.id,
    get goalId() { return series.goalId ?? null; },
    get ideaId() { return series.ideaId ?? null; },
    get icon() { return series.icon ?? null; },
    occurrenceKey: key,
    createdAt: series.createdAt,
    repeat: series.repeat,
    get title() { return value("title"); },
    get notes() { return value("notes"); },
    get category() { return value("category"); },
    get priority() { return value("priority"); },
    get estimate() { return value("estimate"); },
    get time() { return value("time") || null; },
    get day() { return (getRecord() && getRecord().day) || key; },
    set day(dayKey) {
      if (dayKey === key) {
        if (getRecord()) delete getRecord().day;
      } else {
        ensureRecord().day = dayKey;
      }
      tidy();
    },
    get moved() { return Boolean(getRecord() && getRecord().day); },
    get skipped() { return Boolean(getRecord()?.skipped); },
    set skipped(value) {
      if (value) ensureRecord().skipped = true;
      else if (getRecord()) {
        delete getRecord().skipped;
        tidy();
      }
    },
    get done() { return Boolean(getRecord() && getRecord().done); },
    set done(done) {
      if (done) {
        const record = ensureRecord();
        record.done = true;
        delete record.skipped;
        // Freeze what this occurrence looked like, so later series edits do not rewrite it.
        record.snapshot = Object.fromEntries(OVERRIDE_FIELDS.map((field) => [field, series[field]]));
      } else if (getRecord()) {
        getRecord().done = false;
        delete getRecord().snapshot;
      }
      tidy();
    },
    get completedAt() { return (getRecord() && getRecord().completedAt) || null; },
    set completedAt(completedAt) {
      if (completedAt === null && !getRecord()) return;
      ensureRecord().completedAt = completedAt;
      tidy();
    },
    get spent() { return (getRecord() && getRecord().spent) || 0; },
    set spent(seconds) {
      if (!seconds && !getRecord()) return;
      ensureRecord().spent = Number(seconds) || 0;
      tidy();
    },
  };
}

function taskById(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (task) return task;

  if (typeof id !== "string") return null;
  const separator = id.lastIndexOf("~");
  if (separator <= 0) return null;
  const series = state.tasks.find((item) => item.id === id.slice(0, separator) && item.repeat);
  const key = id.slice(separator + 1);
  if (!series || !isISODate(key) || key < series.day) return null;
  return createTaskOccurrence(series, key);
}

function taskSeries(task) {
  return task && task.seriesId
    ? state.tasks.find((item) => item.id === task.seriesId) || null
    : task;
}

function getTaskSeconds(task) {
  if (!task) return 0;
  let seconds = Number(task.spent) || 0;
  if (state.activeTimer && state.activeTimer.taskId === task.id) {
    seconds += Math.max(0, Math.floor((Date.now() - state.activeTimer.startedAt) / 1000));
  }
  return seconds;
}

/**
 * Tracked seconds per day for the given ISO dates: every booking (timer and
 * manual) on the day it was worked, plus the live part of a running timer.
 */
function trackedByDate(dates, filter = null) {
  return secondsByDate(state.sessions, dates, { activeTimer: state.activeTimer, filter });
}

/** Category of a booking's task; occurrence ids resolve to their series. */
function entryCategory(taskId) {
  if (categoryIndex.has(taskId)) return categoryIndex.get(taskId);
  const separator = String(taskId).lastIndexOf("~");
  return separator > 0 ? categoryIndex.get(taskId.slice(0, separator)) || null : null;
}

function trackedOn(dates, filter = null) {
  let total = 0;
  trackedByDate(dates, filter).forEach((seconds) => { total += seconds; });
  return total;
}

function weekFocusSeconds() {
  return trackedOn(weekDays().map(isoDate));
}

/** Open tasks planned for today – the only ones the focus can pick or start. */
function todayFocusCandidates() {
  const today = isoDate(new Date());
  return focusCandidates(tasksInRange(today, today).get(today) || [], today);
}

/** The focus task of both panels: running timer, else the chosen task of today, else today's first. */
function getFocusTask() {
  return resolveFocus({
    activeTask: state.activeTimer ? taskById(state.activeTimer.taskId) : null,
    focusTaskId: state.focusTaskId,
    candidates: todayFocusCandidates(),
  });
}

/** Explains in a toast why a task cannot start in the focus; true when it can. */
function guardFocusable(task) {
  const today = isoDate(new Date());
  if (isFocusable(task, today)) return true;
  const reason = focusBlockReason(task, today);
  if (task && isOpen(task) && !task.seriesId && !task.repeat) {
    showToast(reason, { label: "Auf heute legen", action: () => planTaskForToday(task.id) });
  } else {
    showToast(reason);
  }
  return false;
}

/** Deliberately re-plans a single task for today, so it can be focused (with undo). */
function planTaskForToday(taskId) {
  const task = taskById(taskId);
  const today = isoDate(new Date());
  if (!task || isSettled(task) || task.repeat || task.seriesId || task.day === today) return;
  if (task.day < today) {
    moveLeftover(task, today, `„${task.title}“ auf heute geholt.`);
    return;
  }
  const previousDay = task.day;
  task.day = today;
  state.focusTaskId = task.id;
  saveState();
  renderAll();
  showToast(`„${task.title}“ auf heute gelegt.`, {
    label: "Rückgängig",
    action: () => {
      // Undo by id, and only while nobody else moved it in between.
      const current = taskById(taskId);
      if (!current || current.day !== today) return;
      current.day = previousDay;
      saveState();
      renderAll();
    },
  });
}

