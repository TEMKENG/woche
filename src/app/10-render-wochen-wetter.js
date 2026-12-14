/* --------------------------------------------------------------------------
   Render: Wochen-Wetter (forecast from the personal estimation factor)
   -------------------------------------------------------------------------- */

const FORECAST_GLYPHS = {
  clear: "#i-sun",
  mixed: "#i-cloud",
  storm: "#i-storm",
  learning: "#i-sprout",
  plain: "#i-cloud",
  free: "#i-sun",
  past: "#i-chart",
};

const FORECAST_WEATHER_LABELS = { clear: "Heiter", mixed: "Wechselhaft", storm: "Stürmisch" };
const FORECAST_DAY_LABELS = { past: "—", free: "frei", ok: "passt", tight: "knapp", over: "voll" };
const FORECAST_DAY_DESCRIPTIONS = {
  past: "vorbei",
  free: "nichts offen",
  ok: "passt in einen guten Tag",
  tight: "wird knapp",
  over: "überbucht",
  unknown: "noch keine Kapazität bekannt",
};
function formatFactor(factor) {
  return `×${factor.toFixed(1).replace(".", ",")}`;
}

function formatRange(low, high) {
  const lowText = formatDuration(low, "long");
  const highText = formatDuration(high, "long");
  return lowText === highText ? lowText : `${lowText} bis ${highText}`;
}

function leftoverTasks() {
  if (!isCurrentWeek()) return [];
  return collectLeftovers(state.tasks, isoDate(new Date()));
}

function currentForecast() {
  const days = weekDays().map(isoDate);
  const todayKey = isoDate(new Date());
  const cached = ui.inRenderPass && ui.planContext && ui.planContext.todayKey === todayKey ? ui.planContext : null;
  const calibration = cached ? cached.calibration : buildCalibration(state.tasks);
  const capacity = cached ? cached.capacity : dailyCapacity(state.tasks, todayKey, state.sessions);
  const openByDay = {};
  days.forEach((day) => {
    openByDay[day] = tasksForDay(day)
      .filter((task) => isOpen(task))
      .map((task) => ({ id: task.id, category: task.category, estimate: task.estimate, spent: Number(task.spent) || 0 }));
  });
  return { calibration, capacity, forecast: forecastWeek({ days, openByDay, todayKey, calibration, capacity }) };
}

function forecastHeadline(forecast, calibration, capacity) {
  const planned = formatDuration(forecast.plannedSeconds, "long");
  if (forecast.status === "past") {
    return {
      glyph: "past",
      title: "Woche vorbei.",
      text: calibration.ready
        ? `Im Schnitt brauchst du ${formatFactor(calibration.globalFactor)} deiner Schätzung – gelernt aus ${calibration.sampleCount} erledigten Aufgaben mit Fokuszeit.`
        : "Für eine Prognose sammelt woche. noch erfasste Fokuszeiten.",
    };
  }
  if (forecast.status === "empty") {
    return { glyph: "free", title: "Freie Bahn.", text: "Für den Rest dieser Woche ist nichts mehr offen." };
  }
  if (forecast.status === "learning") {
    const missing = Math.max(1, forecast.minSamples - forecast.sampleCount);
    return {
      glyph: "learning",
      title: "Prognose lernt noch.",
      text: `Offen sind ${planned} geplant. Noch ${missing} ${plural(missing, "erledigte Aufgabe", "erledigte Aufgaben")} mit Fokus-Timer, dann kennt woche. dein Zeitgefühl.`,
    };
  }

  const realistic = formatRange(forecast.p50, forecast.p85);
  if (forecast.probability === null) {
    return {
      glyph: "plain",
      title: `Realistisch: ${formatDuration(forecast.p50, "long")}.`,
      text: `Geplant sind ${planned}, nach deinem Zeitgefühl eher ${realistic}. Für eine Wahrscheinlichkeit braucht woche. noch ein paar abgeschlossene Tage.`,
    };
  }

  // A forecast from a handful of personal samples is never certain: cap the wording.
  const rawPercent = Math.round(forecast.probability * 100);
  let percent = `${rawPercent} %`;
  if (rawPercent > 95) percent = "über 95 %";
  else if (rawPercent < 5) percent = "unter 5 %";
  const overDays = forecast.days.filter((item) => item.state === "over")
    .map((item) => WEEKDAYS_LONG[(parseISODate(item.day).getDay() + 6) % 7]);
  const overText = overDays.length
    ? ` ${overDays.join(" und ")} ${plural(overDays.length, "ist", "sind")} überbucht.`
    : "";
  return {
    glyph: forecast.weather,
    title: `${FORECAST_WEATHER_LABELS[forecast.weather]} – ${percent}.`,
    text: `${percent.charAt(0).toUpperCase()}${percent.slice(1)} Chance, dass dein Plan aufgeht: ${planned} geplant, realistisch eher ${realistic}. An guten Tagen schaffst du ~${formatDuration(capacity.seconds, "long")}.${overText}`,
  };
}

function renderForecastDays(forecast) {
  const scale = Math.max(
    forecast.capacitySeconds || 0,
    ...forecast.days.map((item) => item.p85),
    1,
  );
  dom.forecastDays.innerHTML = forecast.days.map((item, index) => {
    const date = parseISODate(item.day);
    const load = item.state === "past" ? 0 : clamp((item.p50 / scale) * 100, item.count ? 6 : 0, 100);
    const label = item.state === "unknown" ? formatDuration(item.p50, "short") : FORECAST_DAY_LABELS[item.state];
    const detail = item.count
      ? `${item.count} offen, realistisch ${formatRange(item.p50, item.p85)}`
      : FORECAST_DAY_DESCRIPTIONS[item.state];
    return `
      <li class="forecast-day is-${item.state}" data-forecast-day="${item.day}" data-state="${item.state}" title="${escapeHtml(`${formatDayLong(date)}: ${detail}`)}">
        <button type="button" class="forecast-day-btn" data-forecast-jump="${item.day}" aria-label="${escapeHtml(`${formatDayLong(date)}: ${FORECAST_DAY_DESCRIPTIONS[item.state]}${item.count ? `, ${detail}` : ""} – zur Spalte springen`)}">
          <span class="forecast-day-name">${WEEKDAYS_SHORT[index]}</span>
          <span class="forecast-day-track" aria-hidden="true"><i style="height:${load}%"></i></span>
          <small>${escapeHtml(label)}</small>
        </button>
      </li>
    `;
  }).join("");
}

function renderForecastFactors(calibration) {
  if (!calibration.ready) {
    const share = clamp((calibration.sampleCount / calibration.minSamples) * 100, 0, 100);
    dom.forecastFactors.innerHTML = `
      <p class="forecast-side-label">Dein Zeitfaktor</p>
      <p class="forecast-learning"><strong>${calibration.sampleCount} / ${calibration.minSamples}</strong> Aufgaben mit Fokuszeit</p>
      <span class="forecast-learning-track" aria-hidden="true"><i style="width:${share}%"></i></span>
    `;
    return;
  }

  const rows = Object.entries(calibration.categories)
    .map(([key, value]) => ({ key, ...value }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);
  const rowMarkup = rows.length
    ? rows.map((row) => {
      const category = CATEGORIES[row.key] || CATEGORIES.sonstiges;
      return `<li style="--cat:${category.color}"><span><i aria-hidden="true"></i>${escapeHtml(category.label)}</span><strong>${formatFactor(row.factor)}</strong></li>`;
    }).join("")
    : "";
  dom.forecastFactors.innerHTML = `
    <p class="forecast-side-label">Dein Zeitfaktor</p>
    <ul class="forecast-factor-list">
      <li class="is-global"><span>Insgesamt</span><strong>${formatFactor(calibration.globalFactor)}</strong></li>
      ${rowMarkup}
    </ul>
  `;
}

function renderForecast() {
  if (!dom.forecastPanel) return;
  const { calibration, capacity, forecast } = currentForecast();
  ui.calibration = calibration;
  ui.forecast = forecast;

  const headline = forecastHeadline(forecast, calibration, capacity);
  dom.forecastPanel.dataset.weather = forecast.weather || forecast.status;
  dom.forecastGlyphUse.setAttribute("href", FORECAST_GLYPHS[headline.glyph] || FORECAST_GLYPHS.plain);
  dom.forecastTitle.textContent = headline.title;
  dom.forecastText.textContent = headline.text;
  renderForecastDays(forecast);
  renderForecastFactors(calibration);

  const leftovers = leftoverTasks();
  dom.forecastLeftover.hidden = leftovers.length === 0;
  if (leftovers.length) {
    const titles = leftovers.slice(0, 2).map((task) => `„${task.title}“`).join(", ");
    const more = leftovers.length > 2 ? ` und ${leftovers.length - 2} weitere` : "";
    dom.forecastLeftoverText.textContent = `${leftovers.length} ${plural(leftovers.length, "Aufgabe", "Aufgaben")} von vergangenen Tagen noch offen: ${titles}${more}.`;
  }
  renderBowWave();
}

/**
 * Renders the Multi-Week Bow-Wave notice inside `#forecastPanel` when the
 * 21-day forward-overflow simulation detects a congestion wave in the current
 * planning horizon, offering up to 2 concrete Wave-Breaker pull-forward actions.
 */
function renderBowWave() {
  if (!dom.bowWaveNotice) return;
  if (!isCurrentWeek()) {
    dom.bowWaveNotice.hidden = true;
    return;
  }
  const context = getPlanningContext();
  const wave = simulateBowWave(context);
  if (!wave.hasWave) {
    dom.bowWaveNotice.hidden = true;
    return;
  }
  const breakers = findWaveBreakers(context, wave, { maxSuggestions: 2 });
  const peakDayLabel = wave.peakDay ? formatDayShort(parseISODate(wave.peakDay)) : "";
  const peakText = formatDuration(wave.peakOverflowMinutes * 60, "short");
  dom.bowWaveSummary.textContent = `Bugwelle voraus: Ab ${formatDayShort(parseISODate(wave.waveStartDay))} staut sich Arbeit über den Rahmen (Spitze ${peakText} am ${peakDayLabel}).`;
  dom.bowWaveActions.innerHTML = breakers.map((item) => `
    <li class="bow-wave-item">
      <span><strong>${escapeHtml(item.task.title)}</strong> (${escapeHtml(formatDuration(item.minutes * 60, "short"))}, bisher ${escapeHtml(formatDayShort(parseISODate(item.fromDay)))})</span>
      <button type="button" class="triage-btn is-primary" data-wave-task="${escapeHtml(item.task.id)}" data-wave-target="${escapeHtml(item.toDay)}">Auf ${escapeHtml(formatDayShort(parseISODate(item.toDay)))} vorziehen</button>
    </li>
  `).join("");
  dom.bowWaveActions.hidden = breakers.length === 0;
  dom.bowWaveNotice.hidden = false;
}

if (dom.bowWaveActions) {
  dom.bowWaveActions.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-wave-task]");
    if (!btn) return;
    const taskId = btn.dataset.waveTask;
    const targetDay = btn.dataset.waveTarget;
    if (!taskId || !isISODate(targetDay)) return;
    const task = taskById(taskId);
    if (!task) return;
    const previousDay = task.day;
    moveTask(taskId, targetDay);
    showToast(`Vorgezogen: „${task.title}“ auf ${formatDayShort(parseISODate(targetDay))}.`, {
      label: "Rückgängig",
      action: () => {
        moveTask(taskId, previousDay);
      },
    });
  });
}

function carryOverLeftovers() {
  const tasks = leftoverTasks();
  if (!tasks.length) return;
  const today = isoDate(new Date());
  const previous = snapshotPlacement(tasks);
  tasks.forEach((task) => Object.assign(task, applyDeferral(task, today, today)));
  state.isDemo = false;
  saveState();
  renderAll();
  showToast(`${tasks.length} ${plural(tasks.length, "Aufgabe", "Aufgaben")} auf heute geholt.`, {
    label: "Rückgängig",
    duration: 6000,
    action: () => {
      restorePlacement(previous);
      showToast("Aufgaben liegen wieder an ihrem alten Tag.");
    },
  });
}

