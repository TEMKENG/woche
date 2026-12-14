/* --------------------------------------------------------------------------
   Render: review
   -------------------------------------------------------------------------- */

function buildReviewSummary(tasks, done, focusSeconds) {
  const relation = weekRelation();
  const total = tasks.length;
  const plannedSeconds = tasks.reduce((sum, task) => sum + (task.estimate * 60), 0);
  const focusText = formatDuration(focusSeconds, "long");

  if (!total) {
    return "Noch ist nichts geplant. Fang mit einer Aufgabe an – auch eine kleine zählt.";
  }

  if (relation === "future") {
    return `Diese Woche liegt noch vor dir: ${total} ${plural(total, "Aufgabe", "Aufgaben")} und ${formatDuration(plannedSeconds, "long")} sind eingeplant.`;
  }

  const open = total - done;
  if (relation === "current") {
    const dayIndex = clamp(daysBetween(new Date(), startOfWeek(new Date())), 0, 6);
    const daysLeft = 6 - dayIndex;
    if (!open) {
      return `Alles erledigt. ${total} ${plural(total, "Aufgabe", "Aufgaben")} und ${focusText} Fokus – deine Woche ist im Kasten.`;
    }
    const focusClause = focusSeconds > 0 ? ` und ${focusText} Fokus gesammelt` : "";
    return `Du hast ${done} von ${total} Aufgaben geschafft${focusClause}. ${daysLeft > 0 ? `Noch ${daysLeft} ${plural(daysLeft, "Tag", "Tage")} bis Sonntag.` : "Die Woche ist fast vorbei."}`;
  }

  if (!open) {
    return `Woche abgeschlossen: ${total} ${plural(total, "Aufgabe", "Aufgaben")} und ${focusText} Fokus.`;
  }
  const focusClause = focusSeconds > 0 ? ` und ${focusText} Fokus gesammelt` : "";
  return `Du hast ${done} von ${total} Aufgaben geschafft${focusClause}. ${open} ${plural(open, "Aufgabe ist", "Aufgaben sind")} offen geblieben.`;
}

function renderReview() {
  const tasks = weekTasks().filter((task) => !isCancelled(task));
  document.getElementById("reviewCancelled").textContent = `${weekTasks().length - tasks.length} storniert`;
  const doneTasks = tasks.filter((task) => task.done);
  const openCount = tasks.length - doneTasks.length;
  const focusSeconds = weekFocusSeconds();
  const done = doneTasks.length;
  const rate = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  dom.reviewSummary.textContent = buildReviewSummary(tasks, done, focusSeconds);
  dom.reviewRate.textContent = `${rate} %`;
  dom.scoreRing.style.setProperty("--score", String(rate));
  dom.reviewDone.textContent = String(done);
  dom.reviewDoneSub.textContent = `von ${tasks.length} ${plural(tasks.length, "Aufgabe", "Aufgaben")}`;
  dom.reviewTime.textContent = formatDuration(focusSeconds, "long");

  if (!tasks.length) {
    dom.scoreNote.textContent = "Noch keine Aufgaben geplant.";
  } else if (openCount === 0) {
    dom.scoreNote.textContent = "Alles geschafft. Woche im Kasten.";
  } else if (weekRelation() === "current") {
    dom.scoreNote.textContent = `Noch ${openCount} ${plural(openCount, "Aufgabe", "Aufgaben")} bis Sonntag.`;
  } else if (weekRelation() === "future") {
    dom.scoreNote.textContent = "Die Woche beginnt erst noch.";
  } else {
    dom.scoreNote.textContent = "Woche abgeschlossen.";
  }

  const weekKeys = weekDays().map(isoDate);
  const trackedPerDay = trackedByDate(weekKeys);
  const dayStats = weekDays().map((day) => {
    const dayKey = isoDate(day);
    const items = tasks.filter((task) => task.day === dayKey);
    return {
      day,
      planned: items.reduce((sum, task) => sum + (task.estimate * 60), 0),
      actual: trackedPerDay.get(dayKey) || 0,
      done: items.filter((task) => task.done).length,
      total: items.length,
    };
  });

  const focusByDay = dayStats.map((item) => item.actual);
  const maxFocus = Math.max(...focusByDay, 0);
  const maxFocusIndex = focusByDay.indexOf(maxFocus);
  const doneByDay = dayStats.map((item) => item.done);
  const maxDone = Math.max(...doneByDay, 0);
  const maxDoneIndex = doneByDay.indexOf(maxDone);

  if (maxFocus > 0) {
    dom.reviewBestDay.textContent = WEEKDAYS_LONG[maxFocusIndex];
    dom.reviewBestDaySub.textContent = `${formatDuration(maxFocus, "long")} Fokus`;
  } else if (maxDone > 0) {
    dom.reviewBestDay.textContent = WEEKDAYS_LONG[maxDoneIndex];
    dom.reviewBestDaySub.textContent = `${maxDone} ${plural(maxDone, "Aufgabe", "Aufgaben")} erledigt`;
  } else {
    dom.reviewBestDay.textContent = "—";
    dom.reviewBestDaySub.textContent = "noch keine Fokuszeit";
  }

  const scale = Math.max(3600, ...dayStats.map((item) => Math.max(item.planned, item.actual)));
  const currentDay = isoDate(new Date());
  dom.dayChart.innerHTML = dayStats.map((item, index) => {
    const dayKey = isoDate(item.day);
    const planHeight = item.planned > 0 ? clamp((item.planned / scale) * 100, 4, 100) : 0;
    const actualHeight = item.actual > 0 ? clamp((item.actual / scale) * 100, 4, 100) : 0;
    const isToday = dayKey === currentDay;
    const label = `${formatDayLong(item.day)}: ${formatDuration(item.planned, "long")} geplant, ${formatDuration(item.actual, "long")} erfasst`;
    return `
      <div class="chart-day ${isToday ? "is-today" : ""}" title="${escapeHtml(label)}">
        <div class="chart-bars">
          <div class="chart-bar is-plan ${item.planned === 0 ? "is-zero" : ""}" style="height:${planHeight}%"></div>
          <div class="chart-bar is-actual ${item.actual === 0 ? "is-zero" : ""}" style="height:${actualHeight}%"></div>
        </div>
        <div class="chart-day-label"><span>${WEEKDAYS_SHORT[index]}</span><strong>${item.day.getDate()}</strong></div>
        <div class="chart-day-value">${item.actual > 0 ? escapeHtml(formatDuration(item.actual, "short")) : "—"}</div>
      </div>
    `;
  }).join("");

  const categoryStats = Object.entries(CATEGORIES).map(([key, category]) => {
    const items = tasks.filter((task) => task.category === key);
    return {
      key,
      category,
      count: items.length,
      done: items.filter((task) => task.done).length,
      focus: trackedOn(weekKeys, (entry) => entryCategory(entry.taskId) === key),
    };
  }).filter((item) => item.count > 0).sort((a, b) => b.count - a.count);

  if (categoryStats.length) {
    dom.categoryList.innerHTML = categoryStats.map((item) => {
      const width = tasks.length ? (item.count / tasks.length) * 100 : 0;
      const detail = `${item.count} ${plural(item.count, "Aufgabe", "Aufgaben")}${item.focus > 0 ? ` · ${formatDuration(item.focus, "long")} Fokus` : ""}`;
      return `
        <div class="category-row" style="--cat:${item.category.color}" title="${escapeHtml(detail)}">
          <div class="category-row-head">
            <span class="category-dot" aria-hidden="true">${categoryIcon(item.key)}</span>
            <span>${escapeHtml(item.category.label)}</span>
            <span>${item.count}</span>
          </div>
          <div class="category-track"><span style="width:${width}%"></span></div>
        </div>
      `;
    }).join("");
  } else {
    dom.categoryList.innerHTML = `
      <div class="category-empty">
        <svg class="icon" aria-hidden="true"><use href="#i-target"/></svg>
        <span>Noch nichts verteilt</span>
        <small>Sobald du planst, siehst du hier deine Balance.</small>
      </div>
    `;
  }

  const completed = doneTasks.slice().sort((a, b) => {
    const dayDiff = a.day.localeCompare(b.day);
    if (dayDiff !== 0) return dayDiff;
    return (a.completedAt || 0) - (b.completedAt || 0);
  });

  dom.completedCount.textContent = String(completed.length);
  if (completed.length) {
    dom.completedList.innerHTML = completed.map((task) => {
      const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
      const seconds = getTaskSeconds(task);
      return `
        <div class="completed-item">
          <span class="completed-check" aria-hidden="true"><svg class="icon"><use href="#i-check"/></svg></span>
          <button type="button" class="completed-body completed-open" data-completed-open="${escapeHtml(task.id)}" title="Aufgabe ansehen">
            <strong>${escapeHtml(task.title)}</strong>
            <span>${escapeHtml(category.label)} · ${formatDayShort(parseISODate(task.day))}</span>
          </button>
          ${seconds > 0
    ? `<span class="completed-time">${formatDuration(seconds, "short")}</span>`
    : `<button type="button" class="log-time-link" data-log-time-id="${escapeHtml(task.id)}" title="Tatsächlich aufgewendete Zeit eintragen">Zeit eintragen</button>`}
          <button type="button" class="completed-reopen" data-reopen-id="${escapeHtml(task.id)}" title="Wieder auf die Liste setzen">
            <svg class="icon" aria-hidden="true"><use href="#i-undo"/></svg>
            <span>Wieder öffnen</span>
          </button>
        </div>
      `;
    }).join("");
  } else {
    dom.completedList.innerHTML = `
      <div class="list-empty">
        <svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>
        <span>Noch nichts abgehakt</span>
        <small>Der erste Haken wartet schon.</small>
      </div>
    `;
  }

  // Bookings are listed by the day they were worked, not by the task's plan day.
  const weekKeySet = new Set(weekKeys);
  const sessions = state.sessions
    .filter((session) => weekKeySet.has(session.date))
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || (Date.parse(b.endedAt) || 0) - (Date.parse(a.endedAt) || 0));

  dom.sessionCount.textContent = String(sessions.length);
  if (sessions.length) {
    dom.sessionList.innerHTML = sessions.map((session) => {
      const task = taskById(session.taskId);
      if (!task) return "";
      const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
      const manual = session.source === "manual";
      return `
        <button type="button" class="session-item" data-session-task-id="${escapeHtml(task.id)}" title="Aufgabe öffnen und Buchungen bearbeiten">
          <span class="session-icon ${manual ? "is-manual" : ""}" aria-hidden="true"><svg class="icon"><use href="${manual ? "#i-pen" : "#i-play"}"/></svg></span>
          <span class="session-body">
            <strong>${escapeHtml(task.title)}</strong>
            <span>${escapeHtml(category.label)} · ${formatDayShort(parseISODate(session.date))} · ${manual ? "nachgetragen" : "Timer"}${session.note ? ` · ${escapeHtml(session.note)}` : ""}</span>
          </span>
          <span class="session-duration">${formatDuration(session.seconds, "short")}</span>
        </button>
      `;
    }).join("");
  } else {
    dom.sessionList.innerHTML = `
      <div class="list-empty">
        <svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg>
        <span>Noch keine Zeit gebucht</span>
        <small>Starte den Timer oder trage Zeit direkt in einer Aufgabe ein.</small>
      </div>
    `;
  }
}

