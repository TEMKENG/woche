/* --------------------------------------------------------------------------
   Lückenlotse: the real free gaps between today's fixed commitments and
   which flexible tasks realistically fit into the next one. It suggests;
   picking a suggestion only selects the focus task (the timer stays the
   user's decision). Everything is computed from data that already exists.
   -------------------------------------------------------------------------- */

function loadDayFrame() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(DAY_FRAME_KEY) || "null");
    const frame = normalizeFrame(raw);
    return { start: minutesToTime(frame.start), end: minutesToTime(frame.end) };
  } catch (error) {
    return { ...DEFAULT_FRAME };
  }
}

function saveDayFrame(frame) {
  try { window.localStorage.setItem(DAY_FRAME_KEY, JSON.stringify(frame)); } catch (error) { /* storage may be blocked */ }
}

function minutesNow() {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
}

function gapLabel(gap) {
  return `${minutesToTime(gap.start)}–${gap.end >= 1440 ? "24:00" : minutesToTime(gap.end)}`;
}

/** Everything the pilot shows for a day; null for past days. Pure apart from reading state. */
function gapPilotModel(dayKey, tasks) {
  const todayKey = isoDate(new Date());
  if (dayKey < todayKey) return null;
  const isToday = dayKey === todayKey;
  const cached = ui.inRenderPass && ui.planContext && ui.planContext.todayKey === todayKey ? ui.planContext : null;
  const frame = cached ? cached.frame : loadDayFrame();
  const now = isToday ? (cached ? cached.nowMinutes : minutesNow()) : null;
  const calibration = cached ? cached.calibration : buildCalibration(state.tasks);
  const blocks = tasks.filter((task) => isFixed(task) && !isCancelled(task)).map(blockOf);

  // A running timer on a flexible task keeps the user busy until its realistic end.
  const running = state.activeTimer ? taskById(state.activeTimer.taskId) : null;
  const exclude = [];
  if (running && isToday && !isFixed(running)) {
    exclude.push(running.id);
    const left = Math.max(5, neededMinutes({ ...running, spent: getTaskSeconds(running) }, calibration));
    blocks.push({ start: now, end: now + left });
  }

  const gaps = computeGaps({ blocks, frame, now });
  const flexible = tasks.filter((task) => !isFixed(task) && isOpen(task));
  const next = gaps[0] || null;
  const suggestions = isToday && next ? suggestForGap(next.minutes, flexible, { calibration, exclude }) : [];
  const balance = dayBalance(gaps, flexible, { calibration, exclude });
  const smallest = flexible.filter((task) => !exclude.includes(task.id))
    .reduce((min, task) => Math.min(min, neededMinutes(task, calibration)), Infinity);
  return { isToday, frame, now, gaps, next, flexible, suggestions, balance, smallest, calibrated: Boolean(calibration.ready), running };
}

function renderGapPilot(dayKey, tasks) {
  if (!dom.gapPilot) return;
  const model = gapPilotModel(dayKey, tasks);
  dom.gapPilot.hidden = !model;
  if (!model) return;
  const { isToday, frame, now, gaps, next, flexible, suggestions, balance, smallest, calibrated } = model;
  const free = gaps.reduce((sum, gap) => sum + gap.minutes, 0);
  dom.gapPilotFrameLabel.textContent = `Tagesrahmen ${frame.start}–${frame.end}`;
  if (document.activeElement !== dom.dayFrameStart) dom.dayFrameStart.value = frame.start;
  if (document.activeElement !== dom.dayFrameEnd) dom.dayFrameEnd.value = frame.end;
  const estimateWord = calibrated ? "realistisch" : "geschätzt";

  if (!isToday) {
    dom.gapPilotTitle.textContent = gaps.length
      ? `${formatDuration(free * 60, "long")} frei an diesem Tag.`
      : "An diesem Tag ist kein freies Fenster.";
    dom.gapPilotLead.textContent = gaps.length
      ? `${gaps.length} ${plural(gaps.length, "Lücke", "Lücken")} zwischen den festen Terminen, im Rahmen ${frame.start}–${frame.end}.`
      : `Feste Termine füllen den Rahmen ${frame.start}–${frame.end}.`;
  } else if (!next) {
    dom.gapPilotTitle.textContent = now >= normalizeFrame(frame).end
      ? "Der Tagesrahmen ist vorbei."
      : `Bis ${frame.end} keine freie Lücke mehr.`;
    dom.gapPilotLead.textContent = "Feste Termine belegen den Rest des Tages. Was offen ist, kann morgen weiter.";
  } else {
    const startsNow = next.start <= Math.ceil(now);
    dom.gapPilotTitle.textContent = startsNow
      ? `Jetzt frei bis ${next.end >= 1440 ? "24:00" : minutesToTime(next.end)} · ${formatDuration(next.minutes * 60, "long")}.`
      : `Nächste Lücke ${gapLabel(next)} · ${formatDuration(next.minutes * 60, "long")}.`;
    if (suggestions.length) {
      dom.gapPilotLead.textContent = `Das passt ${startsNow ? "jetzt" : "dann"} hinein (${calibrated ? "realistisch, mit deinem Zeitfaktor" : "nach deiner Schätzung – der Zeitfaktor lernt noch"}):`;
    } else if (flexible.length) {
      dom.gapPilotLead.textContent = Number.isFinite(smallest)
        ? `Keine offene Aufgabe passt ganz hinein – die kleinste braucht ${estimateWord} ≈ ${formatDuration(smallest * 60, "short")}. Zeit für eine Pause oder einen Teil.`
        : "Gut für eine Pause.";
    } else {
      dom.gapPilotLead.textContent = "Keine flexible Aufgabe mehr offen – die Lücke gehört dir.";
    }
  }

  dom.gapPilotSuggestions.innerHTML = suggestions.map(({ task, need }) => {
    const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
    const isFocus = state.focusTaskId === task.id;
    return `
      <li>
        <button type="button" class="gap-suggestion ${isFocus ? "is-selected" : ""}" data-gap-pick="${escapeHtml(task.id)}" style="--cat:${category.color}"
          aria-label="„${escapeHtml(task.title)}“ als Fokusaufgabe wählen, braucht ${estimateWord} etwa ${formatDuration(need * 60, "long")}">
          <span class="gap-suggestion-dot" aria-hidden="true"></span>
          <span class="gap-suggestion-title">${task.priority === "high" ? '<b class="cal-prio" aria-hidden="true">!</b> ' : ""}${escapeHtml(task.title)}</span>
          <span class="gap-suggestion-need">≈ ${formatDuration(need * 60, "short")}</span>
          ${isWanderer(task) ? `<span class="gap-suggestion-note">${task.deferrals}× gewandert</span>` : ""}
        </button>
      </li>`;
  }).join("");
  dom.gapPilotSuggestions.hidden = !suggestions.length;

  dom.gapPilotGaps.innerHTML = gaps.map((gap, index) => `
    <li class="gap-chip ${index === 0 && isToday ? "is-next" : ""}" title="${formatDuration(gap.minutes * 60, "long")} frei">
      <span>${gapLabel(gap)}</span><small>${formatDuration(gap.minutes * 60, "short")}</small>
    </li>`).join("");
  dom.gapPilotGaps.hidden = !gaps.length;

  if (!flexible.length) {
    dom.gapPilotBalance.textContent = "";
  } else {
    const unfit = balance.unfit.map((entry) => {
      const task = flexible.find((item) => item.id === entry.id);
      return task ? `„${task.title}“ (≈ ${formatDuration(entry.need * 60, "short")})` : null;
    }).filter(Boolean);
    const verdict = balance.overbooked
      ? ` – passt ${isToday ? "heute" : "an diesem Tag"} nicht ganz, ${formatDuration((balance.needMinutes - balance.freeMinutes) * 60, "short")} zu viel.`
      : " – passt.";
    dom.gapPilotBalance.textContent = `Flexibel offen ≈ ${formatDuration(balance.needMinutes * 60, "short")}, frei ≈ ${formatDuration(balance.freeMinutes * 60, "short")}${verdict}`
      + (unfit.length ? ` Keine Lücke ist groß genug für ${unfit.join(", ")} – teilen oder auf einen freieren Tag legen.` : "");
  }
  dom.gapPilotBalance.classList.toggle("is-over", balance.overbooked);
  dom.gapPilot.classList.toggle("is-over", balance.overbooked);
}

function pickGapSuggestion(taskId) {
  const task = taskById(taskId);
  if (!task || isSettled(task)) return;
  if (state.activeTimer) {
    showToast("Der Timer läuft noch – erst stoppen, dann die nächste Aufgabe wählen.");
    return;
  }
  if (!guardFocusable(task)) return;
  state.focusTaskId = task.id;
  saveState();
  renderAll();
  dom.dayFocusToggle.focus({ preventScroll: false });
  showToast(`Fokus auf „${task.title}“ – starten mit Enter.`);
}

