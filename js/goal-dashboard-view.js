/**
 * @module goal-dashboard-view
 * @description Markup for the goal/idea dashboard ("Zielcockpit").
 *
 * Turns the pure model from `goal-dashboard.js` into HTML/SVG strings. No DOM
 * access, no storage, no clock: the controller in `app.js` inserts the markup
 * and wires the few interactions (hover read-out, node selection, filters).
 * Every user-provided text goes through `escapeHtml`.
 */
import { formatDayShort, formatDuration, parseISODate, plural } from "./date-utils.js";
import { escapeHtml } from "./utils.js";
import { CATEGORIES, GOAL_STATUSES } from "./state-model.js";
import { dependencyIds, localDayKey, wouldCreateCycle } from "./goal-dashboard.js";

const STATUS_LABELS = {
  cancelled: "Storniert",
  done: "Erledigt",
  planned: "Eingeplant",
  overdue: "Überfällig",
  unplanned: "Ohne Tag",
};

const EVENT_LABELS = {
  created: "Angelegt",
  started: "Begonnen",
  changed: "Geändert",
  completed: "Erledigt",
};

export const HISTORY_TYPES = Object.keys(EVENT_LABELS);
const HISTORY_PAGE = 60;

function dayLabel(key) {
  return key ? formatDayShort(parseISODate(key)) : "";
}

function stampLabel(ms) {
  const date = new Date(ms);
  return `${formatDayShort(date)} ${date.getFullYear()}`;
}

function clockLabel(ms) {
  const date = new Date(ms);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function shorten(text, max) {
  const value = String(text || "");
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

/* ---- Hero: rings, segments, key figures, insights -------------------------- */

function ringMarkup(model) {
  const r1 = 54;
  const r2 = 42;
  const c1 = 2 * Math.PI * r1;
  const c2 = 2 * Math.PI * r2;
  const donePart = model.counts.total ? model.counts.done / model.counts.total : 0;
  const spent = model.time.spentSeconds / 60;
  const timeTotal = spent + model.time.openEstimateMinutes;
  const timePart = timeTotal > 0 ? spent / timeTotal : 0;
  const timePct = Math.round(timePart * 100);
  return `
    <figure class="dash-ring" aria-label="${model.percent} Prozent der Aufgaben erledigt${timeTotal > 0 ? `, ${timePct} Prozent der Zeit erfasst` : ""}">
      <svg viewBox="0 0 128 128" role="img" aria-hidden="true">
        <circle class="dash-ring-track" cx="64" cy="64" r="${r1}"/>
        <circle class="dash-ring-done" cx="64" cy="64" r="${r1}" stroke-dasharray="${(donePart * c1).toFixed(2)} ${c1.toFixed(2)}" transform="rotate(-90 64 64)"/>
        <circle class="dash-ring-track is-inner" cx="64" cy="64" r="${r2}"/>
        <circle class="dash-ring-time" cx="64" cy="64" r="${r2}" stroke-dasharray="${(timePart * c2).toFixed(2)} ${c2.toFixed(2)}" transform="rotate(-90 64 64)"/>
      </svg>
      <figcaption>
        <strong>${model.percent}<small>%</small></strong>
        <span>${model.counts.done}/${model.counts.total} erledigt</span>
      </figcaption>
    </figure>
    <ul class="dash-ring-legend">
      <li><i class="is-done"></i>Aufgaben erledigt</li>
      <li><i class="is-time"></i>${timeTotal > 0 ? `Zeit: ${timePct} % von erfasst + offen geschätzt` : "Noch keine Zeit erfasst oder geschätzt"}</li>
    </ul>`;
}

function segmentsMarkup(model) {
  const { counts } = model;
  if (!counts.total) return '<div class="dash-segments is-empty"><span>Noch keine Aufgaben verknüpft</span></div>';
  const parts = [
    ["done", counts.done],
    ["planned", counts.planned],
    ["overdue", counts.overdue],
    ["unplanned", counts.unplanned],
  ].filter(([, value]) => value > 0);
  return `
    <div class="dash-segments" role="img" aria-label="${parts.map(([key, value]) => `${STATUS_LABELS[key]}: ${value}`).join(", ")}">
      ${parts.map(([key, value]) => `<span class="dash-seg is-${key}" style="flex-grow:${value}" title="${STATUS_LABELS[key]}: ${value}"></span>`).join("")}
    </div>
    <ul class="dash-seg-legend">
      ${parts.map(([key, value]) => `<li><i class="is-${key}"></i>${STATUS_LABELS[key]} <strong>${value}</strong></li>`).join("")}
    </ul>`;
}

function kpiMarkup(model) {
  const { counts, time, pace } = model;
  const tiles = [
    ["Offen", counts.open, counts.overdue ? `${counts.overdue} überfällig` : "nichts überfällig", counts.overdue ? "warn" : ""],
    ["Ohne Tag", counts.unplanned, counts.unplanned ? "bewusst ungeplant" : "alles hat einen Tag", ""],
    ["Wartet", counts.blocked, counts.blocked ? "auf offene Vorgänger" : "keine Blockade", counts.blocked ? "warn" : ""],
    ["Erfasst", time.spentSeconds ? formatDuration(time.spentSeconds, "short") : "–", `${time.sessionCount} ${plural(time.sessionCount, "Buchung", "Buchungen")}`, ""],
    ["Tempo", pace.recentDone, "erledigt in 4 Wochen", ""],
    ["Offen geschätzt", time.openEstimateMinutes ? formatDuration(time.openEstimateMinutes * 60, "short") : "–", "Summe der Dauern", ""],
  ];
  return `<dl class="dash-kpis">${tiles.map(([label, value, hint, tone]) => `
      <div class="dash-kpi ${tone ? `is-${tone}` : ""}">
        <dt>${escapeHtml(label)}</dt>
        <dd><strong>${escapeHtml(String(value))}</strong><small>${escapeHtml(hint)}</small></dd>
      </div>`).join("")}</dl>`;
}

/** Plain sentences built only from counted data. */
export function insightSentences(model, { runwayText = "" } = {}) {
  const { counts, pace, history } = model;
  const lines = [];
  if (!counts.total) {
    lines.push({ tone: "neutral", text: "Noch keine Aufgaben verknüpft. Lege die ersten Schritte an, dann füllt sich dieses Cockpit." });
    return lines;
  }
  if (counts.open === 0) {
    lines.push({ tone: "good", text: `Alle ${counts.total} ${plural(counts.total, "Aufgabe", "Aufgaben")} sind erledigt.` });
  } else {
    lines.push({ tone: "neutral", text: `${counts.done} von ${counts.total} ${plural(counts.total, "Aufgabe", "Aufgaben")} erledigt, ${counts.open} offen.` });
  }
  if (counts.overdue) {
    lines.push({ tone: "warn", text: `${counts.overdue} ${plural(counts.overdue, "Aufgabe liegt", "Aufgaben liegen")} auf einem vergangenen Tag und ${plural(counts.overdue, "ist", "sind")} noch offen.` });
  }
  if (counts.unplanned) {
    lines.push({ tone: "neutral", text: `${counts.unplanned} offene ${plural(counts.unplanned, "Aufgabe hat", "Aufgaben haben")} noch keinen Tag und ${plural(counts.unplanned, "belegt", "belegen")} deshalb keine Wochenzeit.` });
  }
  if (counts.blocked) {
    lines.push({ tone: "warn", text: `${counts.blocked} ${plural(counts.blocked, "Aufgabe wartet", "Aufgaben warten")} auf einen offenen Vorgänger.` });
  }
  if (pace.recentDone > 0 && pace.weeksLeft) {
    lines.push({ tone: "neutral", text: `In den letzten 4 Wochen ${pace.recentDone} erledigt. Hält dieses Tempo, ist der Rest rechnerisch in etwa ${pace.weeksLeft} ${plural(pace.weeksLeft, "Woche", "Wochen")} geschafft (Hochrechnung, keine Zusage).` });
  } else if (counts.open && model.daysSinceLastActivity !== null && model.daysSinceLastActivity >= 14) {
    lines.push({ tone: "warn", text: `Seit ${model.daysSinceLastActivity} Tagen keine erfasste Bewegung mehr.` });
  }
  if (runwayText) lines.push({ tone: "neutral", text: runwayText });
  const gaps = history.gaps.created + history.gaps.completed + history.gaps.inconsistent;
  if (gaps) {
    lines.push({ tone: "muted", text: `${gaps} ${plural(gaps, "Zeitangabe fehlt oder ist widersprüchlich", "Zeitangaben fehlen oder sind widersprüchlich")}; diese Einträge erscheinen nicht im Verlauf.` });
  }
  return lines;
}

function nextUpMarkup(model) {
  if (!model.nextUp.length) return "";
  return `
    <div class="dash-next">
      <h4>Als Nächstes möglich</h4>
      <ol>${model.nextUp.map((task) => `
        <li><button type="button" data-dash-open-task="${escapeHtml(task.id)}">
          <span>${escapeHtml(task.title)}</span>
          <small>${task.day ? escapeHtml(dayLabel(task.day)) : "ohne Tag"}</small>
        </button></li>`).join("")}
      </ol>
    </div>`;
}

/* ---- Verlauf: cumulative curves + weekly rhythm ----------------------------- */

const CHART = { w: 720, h: 220, left: 36, right: 14, top: 14, bottom: 26 };

function timelineMarkup(model) {
  const { points } = model.timeline;
  if (!points.length) {
    return '<p class="dash-empty">Noch kein Verlauf: Keine Aufgabe hat bisher einen gespeicherten Zeitpunkt.</p>';
  }
  const innerW = CHART.w - CHART.left - CHART.right;
  const innerH = CHART.h - CHART.top - CHART.bottom;
  const maxY = Math.max(1, ...points.map((point) => point.created));
  const x = (index) => CHART.left + (points.length === 1 ? innerW : (index / (points.length - 1)) * innerW);
  const y = (value) => CHART.top + innerH - (value / maxY) * innerH;
  const step = (key) => points.map((point, index) => {
    const px = x(index).toFixed(1);
    const py = y(point[key]).toFixed(1);
    if (index === 0) return `M${px} ${py}`;
    return `H${px} V${py}`;
  }).join(" ");
  const createdPath = step("created");
  const donePath = step("done");
  const base = (CHART.top + innerH).toFixed(1);
  const doneArea = `${donePath} V${base} H${x(0).toFixed(1)} Z`;
  // Open work = band between both curves.
  // Walk the created curve backwards: forward steps are "H then V", so back is "V then H".
  const last = points.length - 1;
  let reverseCreated = `L${x(last).toFixed(1)} ${y(points[last].created).toFixed(1)}`;
  for (let index = last - 1; index >= 0; index -= 1) {
    reverseCreated += ` V${y(points[index].created).toFixed(1)} H${x(index).toFixed(1)}`;
  }
  const openBand = `${donePath} ${reverseCreated} Z`;
  const ticks = [0, Math.floor((points.length - 1) / 2), points.length - 1]
    .filter((value, index, list) => list.indexOf(value) === index);
  const yTicks = [0, Math.round(maxY / 2), maxY].filter((value, index, list) => list.indexOf(value) === index);
  const data = points.map((point) => [point.day, point.created, point.done]);
  return `
    <div class="dash-chart" data-dash-chart data-points="${escapeHtml(JSON.stringify(data))}" data-left="${CHART.left}" data-width="${innerW}" data-total="${CHART.w}">
      <svg viewBox="0 0 ${CHART.w} ${CHART.h}" preserveAspectRatio="none" role="img" aria-label="Verlauf: angelegte und erledigte Aufgaben über die Zeit">
        ${yTicks.map((value) => `<line class="dash-grid" x1="${CHART.left}" x2="${CHART.w - CHART.right}" y1="${y(value).toFixed(1)}" y2="${y(value).toFixed(1)}"/>`).join("")}
        <path class="dash-band" d="${openBand}"/>
        <path class="dash-area" d="${doneArea}"/>
        <path class="dash-line is-created" d="${createdPath}"/>
        <path class="dash-line is-done" d="${donePath}"/>
        <line class="dash-cursor" data-dash-cursor x1="0" x2="0" y1="${CHART.top}" y2="${CHART.top + innerH}" hidden/>
      </svg>
      <div class="dash-axis-y" aria-hidden="true">${yTicks.map((value) => `<span style="bottom:${((CHART.bottom + (value / maxY) * innerH) / CHART.h * 100).toFixed(2)}%">${value}</span>`).join("")}</div>
      <div class="dash-axis-x" aria-hidden="true">${ticks.map((index) => `<span style="left:${(x(index) / CHART.w * 100).toFixed(2)}%">${escapeHtml(dayLabel(points[index].day))}</span>`).join("")}</div>
      <div class="dash-tooltip" data-dash-tooltip hidden></div>
    </div>
    <ul class="dash-chart-legend">
      <li><i class="is-created"></i>Angelegt (kumuliert)</li>
      <li><i class="is-done"></i>Erledigt (kumuliert)</li>
      <li><i class="is-open"></i>Dazwischen: offen</li>
    </ul>`;
}

function weeklyMarkup(model) {
  const weeks = model.weekly;
  const maxSeconds = Math.max(1, ...weeks.map((week) => week.seconds));
  const anything = weeks.some((week) => week.seconds || week.completed);
  if (!anything) return '<p class="dash-empty">In den letzten 12 Wochen keine Zeit gebucht und nichts erledigt.</p>';
  return `
    <ol class="dash-weeks" aria-label="Erfasste Zeit und Erledigungen je Woche">
      ${weeks.map((week, index) => {
        const height = Math.round((week.seconds / maxSeconds) * 100);
        const label = `Woche ab ${dayLabel(week.week)}: ${week.seconds ? formatDuration(week.seconds, "short") : "keine Zeit"}, ${week.completed} erledigt`;
        return `<li title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}">
          <span class="dash-week-bar" style="height:${Math.max(height, week.seconds ? 4 : 0)}%"></span>
          ${week.completed ? `<b class="dash-week-done">${week.completed}</b>` : ""}
          <small>${index % 3 === 0 || index === weeks.length - 1 ? escapeHtml(dayLabel(week.week).replace(/^[^,]+, /, "")) : ""}</small>
        </li>`;
      }).join("")}
    </ol>
    <p class="dash-note">Balken: gebuchte Zeit je Woche. Zahl: in dieser Woche erledigte Aufgaben.</p>`;
}

/* ---- Abhängigkeiten ---------------------------------------------------------- */

const NODE = { w: 224, h: 48, gapX: 64, gapY: 16, pad: 16 };

function graphMarkup(model, selectedId) {
  const { graph } = model;
  if (!graph.nodes.length) {
    return `<div class="dash-graph-empty">
      <p><strong>Noch keine Abhängigkeiten.</strong> Lege fest, welche Aufgabe auf welcher aufbaut. Dann zeigt der Graph, was wartet und was frei ist.</p>
      <p class="dash-note">Es werden nur Verbindungen gezeigt, die du selbst angelegt hast.</p>
    </div>`;
  }
  const columns = graph.layers.length;
  const rows = Math.max(...graph.layers.map((layer) => layer.length));
  const width = NODE.pad * 2 + columns * NODE.w + (columns - 1) * NODE.gapX;
  const height = NODE.pad * 2 + rows * NODE.h + (rows - 1) * NODE.gapY;
  const position = new Map();
  graph.layers.forEach((layer, column) => {
    const offset = ((rows - layer.length) * (NODE.h + NODE.gapY)) / 2;
    layer.forEach((id, row) => {
      position.set(id, {
        x: NODE.pad + column * (NODE.w + NODE.gapX),
        y: NODE.pad + offset + row * (NODE.h + NODE.gapY),
      });
    });
  });
  const nodeById = new Map(graph.nodes.map((node) => [node.id, node]));
  const edges = graph.edges.map((edge) => {
    const from = position.get(edge.from);
    const to = position.get(edge.to);
    if (!from || !to) return "";
    const x1 = from.x + NODE.w;
    const y1 = from.y + NODE.h / 2;
    const x2 = to.x;
    const y2 = to.y + NODE.h / 2;
    const bend = Math.max(24, (x2 - x1) / 2);
    const satisfied = ["done", "cancelled"].includes(nodeById.get(edge.from).status);
    return `<path class="dash-edge ${satisfied ? "is-satisfied" : "is-waiting"}" data-edge-from="${escapeHtml(edge.from)}" data-edge-to="${escapeHtml(edge.to)}"
      d="M${x1} ${y1} C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2 - 6} ${y2}" marker-end="url(#dashArrow)"/>`;
  }).join("");
  const nodes = graph.nodes.map((node) => {
    const pos = position.get(node.id);
    const classes = ["dash-node", `is-${node.status}`, node.external ? "is-external" : "", node.id === selectedId ? "is-selected" : ""].filter(Boolean).join(" ");
    const sub = node.status === "cancelled" ? "storniert" : node.external ? "anderes Ziel" : (node.day && node.status !== "done" ? dayLabel(node.day) : STATUS_LABELS[node.status]);
    return `<g class="${classes}" data-dash-node="${escapeHtml(node.id)}" transform="translate(${pos.x} ${pos.y})" tabindex="0" role="button" aria-label="${escapeHtml(`${node.title}, ${STATUS_LABELS[node.status]}`)}">
      <title>${escapeHtml(node.title)}</title>
      <rect width="${NODE.w}" height="${NODE.h}" rx="10"/>
      <circle class="dash-node-dot" cx="14" cy="${NODE.h / 2}" r="4.5"/>
      <text class="dash-node-title" x="26" y="19">${escapeHtml(shorten(node.title, 31))}</text>
      <text class="dash-node-sub" x="26" y="35">${escapeHtml(sub)}</text>
    </g>`;
  }).join("");
  return `
    <div class="dash-graph-scroll" data-dash-graph>
      <svg class="dash-graph" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="group" aria-label="Abhängigkeitsgraph: ${graph.nodes.length} Aufgaben, ${graph.edges.length} Verbindungen">
        <defs>
          <marker id="dashArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z"/>
          </marker>
        </defs>
        ${edges}
        ${nodes}
      </svg>
    </div>
    <p class="dash-note">Links steht, was zuerst kommt. Pfeile zeigen „baut auf … auf“. Gestrichelt: Vorgänger noch offen.
      ${graph.independent ? `${graph.independent} weitere ${plural(graph.independent, "Aufgabe hängt", "Aufgaben hängen")} von nichts ab.` : ""}
      ${graph.cyclic.length ? `${graph.cyclic.length} ${plural(graph.cyclic.length, "Aufgabe steckt", "Aufgaben stecken")} in einem Kreis (z. B. nach einem Abgleich zweier Geräte); entferne dort eine Verbindung.` : ""}</p>`;
}

function taskOptions(items, filter) {
  return items.filter(filter)
    .map(({ task }) => `<option value="${escapeHtml(task.id)}">${escapeHtml(shorten(task.title, 70))}${task.done ? " ✓" : ""}</option>`)
    .join("");
}

function dependencyPanelMarkup(model, selectedId, allTasks) {
  const byId = new Map(allTasks.map((task) => [task.id, task]));
  const item = model.items.find((entry) => entry.task.id === selectedId);
  if (!item) {
    if (model.items.length < 2) {
      return '<p class="dash-note">Für Abhängigkeiten braucht es mindestens zwei Aufgaben.</p>';
    }
    return `
      <form class="dash-link-form" data-dash-link-form>
        <h4>Verbindung anlegen</h4>
        <label><span>Aufgabe</span><select name="task" required><option value="">Wählen …</option>${taskOptions(model.items, () => true)}</select></label>
        <p class="dash-link-verb">baut auf</p>
        <label><span>Vorgänger</span><select name="prerequisite" required><option value="">Wählen …</option>${taskOptions(model.items, () => true)}</select></label>
        <button type="submit" class="btn btn-primary btn-small">Verbinden</button>
        <p class="dash-note">Tipp: Klicke im Graphen auf eine Aufgabe, um ihre Verbindungen zu sehen.</p>
      </form>`;
  }
  const { task } = item;
  const dependents = allTasks.filter((other) => dependencyIds(other).includes(task.id));
  const candidates = model.items.filter(({ task: other }) => other.id !== task.id
    && !dependencyIds(task).includes(other.id) && !wouldCreateCycle(allTasks, task.id, other.id));
  const chip = (id, removable) => {
    const other = byId.get(id);
    if (!other) return "";
    return `<li class="dash-dep-chip ${other.done ? "is-done" : ""}">
      <button type="button" class="dash-dep-name" data-dash-select="${escapeHtml(other.id)}">${other.done ? "✓ " : ""}${escapeHtml(other.title)}</button>
      ${removable ? `<button type="button" class="dash-dep-remove" data-dash-remove-dep="${escapeHtml(task.id)}" data-dep="${escapeHtml(other.id)}" aria-label="Verbindung zu „${escapeHtml(other.title)}“ entfernen">×</button>` : ""}
    </li>`;
  };
  return `
    <div class="dash-dep-panel" data-dash-selected="${escapeHtml(task.id)}">
      <p class="dash-dep-kicker">${escapeHtml(STATUS_LABELS[item.status])}${task.day ? ` · ${escapeHtml(dayLabel(task.day))}` : ""}</p>
      <h4>${escapeHtml(task.title)}</h4>
      ${item.waitingOn.length ? `<p class="dash-dep-state is-waiting">Wartet auf ${item.waitingOn.length} ${plural(item.waitingOn.length, "Vorgänger", "Vorgänger")}.</p>` : (task.done ? "" : '<p class="dash-dep-state is-ready">Frei: alle Vorgänger erledigt.</p>')}
      <h5>Baut auf</h5>
      ${item.prerequisites.length ? `<ul class="dash-dep-list">${item.prerequisites.map((id) => chip(id, true)).join("")}</ul>` : '<p class="dash-note">Keine Vorgänger.</p>'}
      ${candidates.length ? `
        <form class="dash-add-dep" data-dash-add-dep="${escapeHtml(task.id)}">
          <label class="sr-only" for="dashAddDepSelect">Vorgänger hinzufügen</label>
          <select id="dashAddDepSelect" name="prerequisite" required><option value="">Vorgänger hinzufügen …</option>${taskOptions(candidates, () => true)}</select>
          <button type="submit" class="triage-btn">Hinzufügen</button>
        </form>` : ""}
      <h5>Wird gebraucht von</h5>
      ${dependents.length ? `<ul class="dash-dep-list">${dependents.map((other) => chip(other.id, false)).join("")}</ul>` : '<p class="dash-note">Niemand wartet auf diese Aufgabe.</p>'}
      <div class="dash-dep-actions">
        <button type="button" class="triage-btn is-primary" data-dash-open-task="${escapeHtml(task.id)}">Aufgabe öffnen</button>
        <button type="button" class="triage-btn is-quiet" data-dash-select="">Auswahl aufheben</button>
      </div>
    </div>`;
}

/* ---- Aufgabenübersicht ------------------------------------------------------- */

function boardMarkup(model) {
  const columns = [
    ["open", "Eingeplant", (item) => item.status === "planned" || item.status === "overdue"],
    ["pool", "Ohne Tag", (item) => item.status === "unplanned"],
    ["cancelled", "Storniert", (item) => item.status === "cancelled"],
    ["done", "Erledigt", (item) => item.status === "done"],
  ];
  const order = (a, b) => {
    if (a.status === "done" && b.status === "done") return (b.task.completedAt || 0) - (a.task.completedAt || 0);
    if (a.task.day && b.task.day && a.task.day !== b.task.day) return a.task.day.localeCompare(b.task.day);
    return (a.task.createdAt || 0) - (b.task.createdAt || 0);
  };
  return `
    <div class="dash-board">
      ${columns.map(([key, label, filter]) => {
        const items = model.items.filter(filter).sort(order);
        return `<section class="dash-col is-${key}" aria-label="${label}">
          <h4>${label}<span class="task-group-count">${items.length}</span></h4>
          ${items.length ? `<ul>${items.map((item) => {
            const { task } = item;
            const meta = [
              item.status === "overdue" ? `<span class="dash-tag is-overdue">überfällig · ${escapeHtml(dayLabel(task.day))}</span>` : "",
              item.status === "planned" ? `<span class="dash-tag">${escapeHtml(dayLabel(task.day))}</span>` : "",
              item.status === "done" && task.completedAt ? `<span class="dash-tag">${escapeHtml(stampLabel(task.completedAt))}</span>` : "",
              item.waitingOn.length ? `<span class="dash-tag is-waiting">wartet auf ${item.waitingOn.length}</span>` : "",
              item.prerequisites.length && !item.waitingOn.length && !task.done ? '<span class="dash-tag is-ready">frei</span>' : "",
            ].filter(Boolean).join("");
            return `<li class="dash-card is-${item.status}" data-dash-search="${escapeHtml(task.title.toLowerCase())}">
              <button type="button" class="dash-card-open" data-dash-open-task="${escapeHtml(task.id)}">
                <span class="dash-card-title">${escapeHtml(task.title)}</span>
                ${meta ? `<span class="dash-card-meta">${meta}</span>` : ""}
              </button>
              <button type="button" class="dash-card-link" data-dash-select="${escapeHtml(task.id)}" title="Abhängigkeiten von „${escapeHtml(task.title)}“" aria-label="Abhängigkeiten von „${escapeHtml(task.title)}“ zeigen">
                <svg class="icon" aria-hidden="true"><use href="#i-link"/></svg><span>${item.prerequisites.length || ""}</span>
              </button>
            </li>`;
          }).join("")}</ul>` : '<p class="dash-empty">Leer.</p>'}
        </section>`;
      }).join("")}
    </div>`;
}

/* ---- Historie ---------------------------------------------------------------- */

function historyMarkup(model, { types, showAll }) {
  const events = model.history.events.filter((event) => types.has(event.type));
  const counts = Object.fromEntries(HISTORY_TYPES.map((type) => [type, model.history.events.filter((event) => event.type === type).length]));
  const visible = showAll ? events : events.slice(0, HISTORY_PAGE);
  const groups = [];
  visible.forEach((event) => {
    const key = localDayKey(event.at);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.events.push(event);
    else groups.push({ key, events: [event] });
  });
  return `
    <div class="dash-history-filter" role="group" aria-label="Ereignisse filtern">
      ${HISTORY_TYPES.map((type) => `<button type="button" class="dash-filter is-${type}" data-dash-history-type="${type}" aria-pressed="${types.has(type)}">${EVENT_LABELS[type]} <span>${counts[type]}</span></button>`).join("")}
    </div>
    ${groups.length ? `<ol class="dash-history">${groups.map((group) => `
      <li class="dash-history-day">
        <h5>${escapeHtml(stampLabel(group.events[0].at))}</h5>
        <ul>${group.events.map((event) => `
          <li class="dash-event is-${event.type}">
            <span class="dash-event-type">${EVENT_LABELS[event.type]}</span>
            <button type="button" class="dash-event-title" data-dash-open-task="${escapeHtml(event.taskId)}">${escapeHtml(event.title)}</button>
            <span class="dash-event-meta">${event.dayOnly ? "Arbeitstag" : escapeHtml(clockLabel(event.at))}${event.fields && event.fields.length ? ` · ${escapeHtml(event.fields.join(", "))}` : ""}</span>
          </li>`).join("")}</ul>
      </li>`).join("")}</ol>` : '<p class="dash-empty">Keine Ereignisse für diese Auswahl.</p>'}
    ${!showAll && events.length > HISTORY_PAGE ? `<button type="button" class="triage-btn" data-dash-history-all>Alle ${events.length} Ereignisse zeigen</button>` : ""}
    <p class="dash-note">Quellen: Anlage- und Erledigungszeitpunkt der Aufgabe, erste Zeitbuchung (Begonnen) und der letzte gespeicherte Änderungsstempel. Ältere Änderungen werden nicht protokolliert und deshalb nicht angezeigt.</p>`;
}

/* ---- Full sheet -------------------------------------------------------------- */

/**
 * Builds the dashboard markup.
 *
 * @param {object} model - Result of `buildDashboardModel`.
 * @param {object} options
 * @param {Array<object>} options.allTasks - `state.tasks` for dependency names and cycle checks.
 * @param {string|null} options.selectedId - Task selected in the dependency panel.
 * @param {Set<string>} options.historyTypes - Visible history event types.
 * @param {boolean} options.historyAll - Show the complete history.
 * @param {string} [options.runwayText] - Optional goal-runway sentence from the planner.
 */
export function dashboardMarkup(model, { allTasks, selectedId = null, historyTypes, historyAll = false, runwayText = "" }) {
  const parent = model.parent;
  const category = parent.category ? CATEGORIES[parent.category] : null;
  const status = model.kind === "goal" ? (GOAL_STATUSES[parent.goalStatus] || "Aktiv") : (parent.archived ? "Archiviert" : "Idee");
  const meta = [
    `<span class="dash-kind">${model.kind === "goal" ? "Ziel" : "Idee"}</span>`,
    `<span>${escapeHtml(status)}</span>`,
    model.subgoalCount > 0 ? `<span>inkl. ${model.subgoalCount} ${model.subgoalCount === 1 ? "Unterziel" : "Unterziele"}</span>` : "",
    category ? `<span class="idea-cat" style="--cat:${category.color};--cat-ink:${category.ink}">${escapeHtml(category.label)}</span>` : "",
    parent.targetDate ? `<span>Zieldatum ${escapeHtml(dayLabel(parent.targetDate))}</span>` : "",
    parent.createdAt ? `<span>seit ${escapeHtml(stampLabel(parent.createdAt))}</span>` : "",
  ].filter(Boolean).join("");
  const insights = insightSentences(model, { runwayText });
  return `
    <header class="dash-head">
      <div class="dash-head-copy">
        <p class="dash-meta">${meta}</p>
        <h2 id="dashboardHeading">${escapeHtml(parent.title)}</h2>
      </div>
      <nav class="dash-nav" aria-label="Bereiche des Cockpits">
        <a href="#dashOverview">Lagebild</a>
        <a href="#dashTimeline">Verlauf</a>
        <a href="#dashGraph">Abhängigkeiten</a>
        <a href="#dashBoard">Aufgaben</a>
        <a href="#dashHistory">Historie</a>
      </nav>
    </header>

    <section class="dash-section dash-overview" id="dashOverview" aria-labelledby="dashOverviewTitle">
      <h3 class="sr-only" id="dashOverviewTitle">Lagebild</h3>
      <div class="dash-ring-wrap">${ringMarkup(model)}</div>
      <div class="dash-overview-main">
        ${segmentsMarkup(model)}
        ${kpiMarkup(model)}
      </div>
      <div class="dash-insights">
        <h4>Erkenntnisse</h4>
        <ul>${insights.map((line) => `<li class="is-${line.tone}">${escapeHtml(line.text)}</li>`).join("")}</ul>
        ${nextUpMarkup(model)}
      </div>
    </section>

    <section class="dash-section" id="dashTimeline" aria-labelledby="dashTimelineTitle">
      <div class="dash-section-head">
        <h3 id="dashTimelineTitle">Verlauf</h3>
        <p>Wie das ${model.kind === "goal" ? "Ziel" : "Vorhaben"} gewachsen ist und was davon erledigt wurde.</p>
      </div>
      <div class="dash-timeline-grid">
        <div>${timelineMarkup(model)}</div>
        <div class="dash-rhythm"><h4>Wochenrhythmus</h4>${weeklyMarkup(model)}</div>
      </div>
    </section>

    <section class="dash-section" id="dashGraph" aria-labelledby="dashGraphTitle">
      <div class="dash-section-head">
        <h3 id="dashGraphTitle">Abhängigkeiten</h3>
        <p>Welche Aufgaben aufeinander aufbauen.</p>
      </div>
      <div class="dash-graph-grid">
        <div class="dash-graph-stage">${graphMarkup(model, selectedId)}</div>
        <aside class="dash-graph-side" aria-label="Verbindungen bearbeiten">${dependencyPanelMarkup(model, selectedId, allTasks)}</aside>
      </div>
    </section>

    <section class="dash-section" id="dashBoard" aria-labelledby="dashBoardTitle">
      <div class="dash-section-head">
        <h3 id="dashBoardTitle">Aufgabenübersicht</h3>
        <div class="ideas-search dash-board-search" role="search">
          <svg class="icon" aria-hidden="true"><use href="#i-search"/></svg>
          <input type="search" data-dash-filter placeholder="Aufgaben filtern …" aria-label="Aufgaben im Cockpit filtern" autocomplete="off">
        </div>
      </div>
      ${boardMarkup(model)}
    </section>

    <section class="dash-section" id="dashHistory" aria-labelledby="dashHistoryTitle">
      <div class="dash-section-head">
        <h3 id="dashHistoryTitle">Historie</h3>
        <p>Was wann passiert ist, neueste zuerst.</p>
      </div>
      ${historyMarkup(model, { types: historyTypes, showAll: historyAll })}
    </section>`;
}
