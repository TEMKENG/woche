/* --------------------------------------------------------------------------
   Render: focus panel
   -------------------------------------------------------------------------- */

function renderFocus() {
  const tasks = weekTasks().filter((task) => !isCancelled(task));
  const openTasks = tasks.filter((task) => isOpen(task));
  const todayKey = isoDate(new Date());
  // Only today's open tasks can be picked; rendering never changes the stored focus.
  const todayTasks = todayFocusCandidates();
  const activeTask = state.activeTimer ? taskById(state.activeTimer.taskId) : null;
  const selected = getFocusTask();

  const optionTasks = todayTasks.slice();
  const groups = [];
  if (activeTask && !optionTasks.some((task) => task.id === activeTask.id)) {
    optionTasks.unshift(activeTask);
    groups.push({ label: "Laufender Timer", tasks: [activeTask] });
  }
  if (todayTasks.length) groups.push({ label: `Heute · ${formatDayShort(parseISODate(todayKey))}`, tasks: todayTasks });

  fillFocusSelect(dom.focusTaskSelect, {
    groups,
    selectedId: selected ? selected.id : null,
    emptyLabel: openTasks.length ? "Für heute ist nichts offen" : (tasks.length ? "Alle Aufgaben erledigt" : "Noch nichts geplant"),
  });
  renderFocusSearch();

  const seconds = selected ? getTaskSeconds(selected) : 0;
  const targetSeconds = selected ? selected.estimate * 60 : 0;
  const rawPercent = targetSeconds > 0 ? (seconds / targetSeconds) * 100 : 0;
  const barPercent = clamp(rawPercent, 0, 100);
  const isRunning = Boolean(state.activeTimer);

  dom.focusPanel.classList.toggle("is-running", isRunning);
  dom.focusPanel.classList.toggle("is-overtime", isRunning && rawPercent >= 100);
  dom.focusClock.textContent = formatClock(seconds);
  dom.focusProgressText.textContent = selected
    ? `${Math.floor(seconds / 60)} von ${selected.estimate} Min`
    : "0 von 0 Min";
  dom.focusProgressPct.textContent = `${Math.round(rawPercent)} %`;
  dom.focusProgressFill.style.width = `${barPercent}%`;
  dom.focusDayLabel.textContent = selected
    ? `${WEEKDAYS_SHORT[(parseISODate(selected.day).getDay() + 6) % 7]}, ${parseISODate(selected.day).getDate()}. ${MONTHS_SHORT[parseISODate(selected.day).getMonth()]}`
    : (isCurrentWeek() ? "Diese Woche" : "Wochenfokus");

  const toggleIcon = dom.focusToggle.querySelector("use");
  if (toggleIcon) toggleIcon.setAttribute("href", isRunning ? "#i-pause" : "#i-play");

  let toggleLabel = "Fokus starten";
  if (isRunning) toggleLabel = "Stoppen";
  else if (selected && selected.spent > 0) toggleLabel = "Weiter";
  else if (!selected) toggleLabel = "Keine Aufgabe";

  dom.focusToggleLabel.textContent = toggleLabel;
  dom.focusToggle.disabled = !selected;
  dom.focusToggle.setAttribute("aria-pressed", String(isRunning));
  dom.focusDoneBtn.disabled = !selected;
  dom.focusDoneBtn.title = selected ? `„${selected.title}“ als erledigt markieren` : "Keine Aufgabe ausgewählt";
  renderFocusResume(selected, dom.focusResumeNote, dom.focusResumeBar, dom.focusResumeInput);

  if (isRunning) {
    dom.focusHint.textContent = "Läuft weiter – auch wenn du die Seite neu lädst.";
  } else if (!tasks.length) {
    dom.focusHint.textContent = "Plane zuerst eine Aufgabe für diese Woche.";
  } else if (!openTasks.length) {
    dom.focusHint.textContent = "Alles erledigt. Zeit für eine Pause.";
  } else if (!selected) {
    dom.focusHint.textContent = "Für heute ist nichts offen. Im Fokus starten nur Aufgaben von heute – leg eine auf heute, um sie zu fokussieren.";
  } else if (selected && selected.spent > 0) {
    dom.focusHint.textContent = "Deine bisherige Zeit bleibt erhalten.";
  } else {
    dom.focusHint.textContent = "Der Timer läuft auch beim Neuladen weiter.";
  }
}

