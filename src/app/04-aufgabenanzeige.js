function priorityMark(task, className = "cal-prio") {
  const level = Object.hasOwn(PRIORITY_LABELS, task.priority) ? task.priority : "normal";
  const label = PRIORITY_LABELS[level];
  const mark = { high: "↑", normal: "=", low: "↓" }[level];
  return `<span class="${className} is-${level}" title="Priorität: ${label}" aria-label="Priorität: ${label}">${mark}${className !== "cal-prio" ? " " + label : ""}</span>`;
}

// One row per series. The check always addresses a real, open occurrence.
function parentSeriesMarkup(series, prefix, today) {
  const id = escapeHtml(series.id);
  const title = escapeHtml(series.title);
  const records = Object.values(series.repeat.occurrences || {});
  const done = records.filter((entry) => entry.done && !entry.skipped).length;
  const next = isOpen(series) && nextOpenOccurrence(series, today);
  const occurrence = next ? createTaskOccurrence(series, next.key) : null;
  const when = next ? `${next.day === today ? "Heute" : formatDayShort(parseISODate(next.day))}${occurrence.time ? " · " + occurrence.time : ""}` : "";
  return `<li class="goal-task-item linked-task-item parent-series" data-row-task="${id}" data-task-title="${escapeHtml(fold(series.title))}">
    ${next ? `<button type="button" class="linked-task-check" data-${prefix}-complete-task="${escapeHtml(occurrence.id)}" aria-label="Termin ${escapeHtml(when)} von „${title}“ erledigen">○</button>` : ""}
    <div class="series-summary">
      <button type="button" class="linked-task-open" data-${prefix}-open-task="${id}">
        <strong>${priorityMark(series)}${renderIcon(series.icon)}${title}</strong>
        <span>↻ ${escapeHtml(describeRuleShort(series.repeat))} · ${done} erledigt</span>
      </button>
      ${next ? `<button type="button" class="series-next" data-${prefix}-open-task="${escapeHtml(occurrence.id)}">Nächster Termin · ${escapeHtml(when)}${occurrence.title !== series.title ? " · " + escapeHtml(occurrence.title) : ""}</button>`
    : `<span>${isCancelled(series) ? "Storniert" : "Kein bevorstehender Termin"}</span>`}
    </div>
  </li>`;
}
