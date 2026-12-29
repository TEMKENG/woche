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
  const baseFrame = cached ? cached.frame : loadDayFrame();
  const availabilityProfile = loadAvailabilityProfile();
  const availability = resolveDayAvailability(dayKey, availabilityProfile, baseFrame);
  const frame = availability.unavailable ? baseFrame : { start: availability.start, end: availability.end };
  const now = isToday ? (cached ? cached.nowMinutes : minutesNow()) : null;
  const calibration = cached ? cached.calibration : buildCalibration(state.tasks);
  const icsEvents = loadIcsEvents();
  const icsBlocks = icsBlocksForDay(dayKey, icsEvents);
  const blocks = [
    ...tasks.filter((task) => isFixed(task) && !isCancelled(task)).map(blockOf),
    ...icsBlocks,
  ];

  // A running timer on a flexible task keeps the user busy until its realistic end.
  const running = state.activeTimer ? taskById(state.activeTimer.taskId) : null;
  const exclude = [];
  if (running && isToday && !isFixed(running)) {
    exclude.push(running.id);
    const left = Math.max(5, neededMinutes({ ...running, spent: getTaskSeconds(running) }, calibration));
    blocks.push({ start: now, end: now + left, title: running.title });
  }

  const gaps = availability.unavailable ? [] : computeGaps({ blocks, frame, now });
  const flexible = tasks.filter((task) => !isFixed(task) && isOpen(task));
  const next = gaps[0] || null;
  const resonance = computeFocusResonance(state.tasks || [], state.sessions || []);
  const suggestions = isToday && next
    ? suggestForGap(next.minutes, flexible, { calibration, exclude }).map((entry) => ({
      ...entry,
      resonance: resonanceForGap(next, entry.task, resonance),
    }))
    : [];
  const balance = dayBalance(gaps, flexible, { calibration, exclude });
  const script = computeDayScript(gaps, flexible, { calibration, exclude });
  const dayBand = availability.unavailable
    ? null
    : buildDayBand({ blocks, gaps, frame, now, tasks: flexible, calibration, exclude });
  const smallest = flexible.filter((task) => !exclude.includes(task.id))
    .reduce((min, task) => Math.min(min, neededMinutes(task, calibration)), Infinity);
  return {
    isToday, frame, baseFrame, availability, availabilityProfile, icsCount: icsEvents.length,
    now, gaps, next, flexible, suggestions, balance, script, dayBand, smallest,
    calibrated: Boolean(calibration.ready), running,
  };
}

function applyPassformEcho(band, selectedGapIdx) {
  if (!dom.dayTaskList) return;
  const rows = dom.dayTaskList.querySelectorAll(".day-task[data-day-task-id]");
  if (!band || selectedGapIdx === null || selectedGapIdx === undefined) {
    rows.forEach((row) => row.classList.remove("is-gap-fit", "is-gap-dim"));
    return;
  }
  const seg = band.segments[selectedGapIdx];
  if (!seg || seg.kind !== "free") {
    rows.forEach((row) => row.classList.remove("is-gap-fit", "is-gap-dim"));
    return;
  }
  const fitSet = new Set(seg.fittingTaskIds || []);
  rows.forEach((row) => {
    const fits = fitSet.has(row.dataset.dayTaskId);
    row.classList.toggle("is-gap-fit", fits);
    row.classList.toggle("is-gap-dim", !fits);
  });
}

function renderGapPilot(dayKey, tasks) {
  if (!dom.gapPilot) return;
  const model = gapPilotModel(dayKey, tasks);
  dom.gapPilot.hidden = !model;
  if (!model) return;
  const { isToday, frame, baseFrame, availability, availabilityProfile, icsCount, now, gaps, next, flexible, suggestions, balance, script, dayBand, smallest, calibrated } = model;
  const free = gaps.reduce((sum, gap) => sum + gap.minutes, 0);
  dom.gapPilotFrameLabel.textContent = availability.unavailable
    ? `Abwesend: ${availability.label}`
    : `Tagesrahmen ${frame.start}–${frame.end}${availability.source === "weekday" ? " (Profil)" : ""}`;
  if (document.activeElement !== dom.dayFrameStart) dom.dayFrameStart.value = baseFrame.start;
  if (document.activeElement !== dom.dayFrameEnd) dom.dayFrameEnd.value = baseFrame.end;
  if (dom.absenceList) {
    dom.absenceList.innerHTML = (availabilityProfile.absences || []).map((ab) => (
      `<li class="gap-absence-item"><span>${escapeHtml(ab.label)} (${escapeHtml(ab.start)}–${escapeHtml(ab.end)})</span><button type="button" class="gap-absence-remove" data-remove-absence="${escapeHtml(ab.id)}" aria-label="Abwesenheit ${escapeHtml(ab.label)} entfernen">×</button></li>`
    )).join("");
  }
  if (dom.icsCountBadge) {
    dom.icsCountBadge.hidden = !icsCount;
    if (icsCount) dom.icsCountBadge.textContent = `${icsCount} ${plural(icsCount, "Termin", "Termine")}`;
  }
  if (dom.icsClearBtn) dom.icsClearBtn.hidden = !icsCount;
  const estimateWord = calibrated ? "realistisch" : "geschätzt";

  if (availability.unavailable) {
    dom.gapPilotTitle.textContent = `Abwesend: ${availability.label}.`;
    dom.gapPilotLead.textContent = "Für diesen Tag ist eine Abwesenheit eingetragen – freie Lücken werden ausgeklammert.";
  } else if (!isToday) {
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

  dom.gapPilotSuggestions.innerHTML = suggestions.map(({ task, need, resonance }) => {
    const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
    const isFocus = state.focusTaskId === task.id;
    return `
      <li>
        <button type="button" class="gap-suggestion ${isFocus ? "is-selected" : ""}" data-gap-pick="${escapeHtml(task.id)}" style="--cat:${category.color}"
          aria-label="„${escapeHtml(task.title)}“ als Fokusaufgabe wählen, braucht ${estimateWord} etwa ${formatDuration(need * 60, "long")}">
          <span class="gap-suggestion-dot" aria-hidden="true"></span>
          <span class="gap-suggestion-title">${priorityMark(task)}${escapeHtml(task.title)}</span>
          <span class="gap-suggestion-need">≈ ${formatDuration(need * 60, "short")}</span>
          ${resonance && resonance.strong ? `<span class="gap-resonance-badge">${escapeHtml(resonance.reason)}</span>` : ""}
          ${task.nextStep ? `<span class="gap-suggestion-note">weiter bei: ${escapeHtml(task.nextStep)}</span>` : ""}
          ${isWanderer(task) ? `<span class="gap-suggestion-note">${task.deferrals}× gewandert</span>` : ""}
        </button>
      </li>`;
  }).join("");
  dom.gapPilotSuggestions.hidden = !suggestions.length;

  ui.lastDayBand = dayBand;
  if (dom.dayBand) {
    if (!dayBand || !dayBand.segments.length) {
      dom.dayBand.hidden = true;
      dom.dayBand.innerHTML = "";
      applyPassformEcho(null, null);
    } else {
      const selectedIdx = ui.selectedGapIndex;
      const segsHtml = dayBand.segments.map((seg, idx) => {
        const w = Math.max(0.5, seg.widthPct).toFixed(2);
        if (seg.kind === "free") {
          const count = (seg.fittingTaskIds || []).length;
          const active = selectedIdx === idx;
          return `<button type="button" class="day-band-seg is-free day-band-gap ${active ? "is-active" : ""}" data-band-gap="${idx}" style="width:${w}%" aria-pressed="${active}" title="${escapeHtml(seg.label)} · ${seg.minutes} Min frei${count ? ` · ${count} passend` : ""}">${seg.minutes >= 45 ? `<span>${seg.minutes}′</span>` : ""}</button>`;
        }
        return `<span class="day-band-seg is-${seg.kind}" style="width:${w}%" title="${escapeHtml(seg.title || seg.label)} (${escapeHtml(seg.label)})"></span>`;
      }).join("");
      const nowHtml = dayBand.nowPct !== null
        ? `<span class="day-band-now" style="left:${dayBand.nowPct.toFixed(2)}%" aria-hidden="true"></span>`
        : "";
      dom.dayBand.hidden = false;
      dom.dayBand.innerHTML = `<div class="day-band" role="group" aria-label="Tagesband mit Passform-Echo">${segsHtml}${nowHtml}</div>`;
      applyPassformEcho(dayBand, selectedIdx);
    }
  }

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

  if (dom.gapDayScript) {
    if (!flexible.length || (!script.entries.length && !script.overflow.length)) {
      dom.gapDayScript.hidden = true;
      dom.gapDayScript.innerHTML = "";
    } else {
      dom.gapDayScript.hidden = false;
      const finishLabel = script.finishMinute !== null ? (script.finishMinute >= 1440 ? "24:00" : minutesToTime(script.finishMinute)) : null;
      const summary = script.overflow.length === 0 && finishLabel
        ? `Tagesdrehbuch · <strong>Feierabend realistisch ${escapeHtml(finishLabel)}</strong>`
        : `Tagesdrehbuch · ${finishLabel ? `bis ${escapeHtml(finishLabel)} verplant · ` : ""}<strong>${script.overflow.length} ${plural(script.overflow.length, "Aufgabe passt", "Aufgaben passen")} ${isToday ? "heute" : "an diesem Tag"} nicht mehr</strong>`;
      const itemsHtml = script.entries.map((entry) => {
        const range = `${minutesToTime(entry.start)}–${entry.end >= 1440 ? "24:00" : minutesToTime(entry.end)}`;
        return `<li><button type="button" class="day-script-pick" data-script-pick="${escapeHtml(entry.task.id)}"><span class="day-script-time">${escapeHtml(range)}</span><span class="day-script-title">${escapeHtml(entry.task.title)}</span><small>≈ ${escapeHtml(formatDuration(entry.need * 60, "short"))}</small></button></li>`;
      }).join("");
      const overflowHtml = script.overflow.map((entry) => (
        `<li class="is-overflow"><span class="day-script-time">offen</span><span class="day-script-title">${escapeHtml(entry.task.title)}</span><small>passt nicht (≈ ${escapeHtml(formatDuration(entry.need * 60, "short"))})</small></li>`
      )).join("");
      dom.gapDayScript.innerHTML = `
        <p class="day-script-summary">${summary}</p>
        <details class="day-script-details">
          <summary>Reihenfolge ansehen (${script.entries.length}${script.overflow.length ? ` + ${script.overflow.length} offen` : ""})</summary>
          <ol class="day-script-list">${itemsHtml}${overflowHtml}</ol>
        </details>`;
    }
  }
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

