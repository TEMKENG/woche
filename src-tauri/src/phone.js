"use strict";

const byId = (id) => document.getElementById(id);
const token = location.hash.slice(1);
history.replaceState(null, "", "/");
const statusLine = byId("status");
const editor = byId("editor");
const date = byId("date");
let current;
let base;
let busy = false;
let expires = 0;
let changeId;

function remaining() {
  const seconds = Math.max(0, Math.ceil((expires - Date.now()) / 1000));
  if (!expires) return;
  byId("clock").textContent = seconds ? Math.ceil(seconds / 60) + " Min." : "beendet";
  if (!seconds && current && !busy) {
    current = null;
    byId("tasks").replaceChildren();
    byId("list").hidden = true;
    byId("save").disabled = true;
    statusLine.textContent = editor.hidden ? "Zeit abgelaufen. Am PC einen neuen QR-Code öffnen."
      : "Zeit abgelaufen. Kopiere deinen Entwurf und verbinde das Handy erneut.";
  }
}
setInterval(remaining, 1000);

async function send(body) {
  const response = await fetch("/tasks", {
    method: "POST", cache: "no-store", credentials: "omit",
    headers: { "Content-Type": "application/json", "X-Woche-Phone": token },
    body: JSON.stringify(body), signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw Error();
  return response.json();
}

function showList(result, message) {
  current = result;
  date.value = result.day;
  expires = Date.now() + result.seconds * 1000;
  remaining();
  editor.hidden = true;
  byId("list").hidden = false;
  byId("add").disabled = false;
  statusLine.textContent = message || "Mit dem PC verbunden";
  const list = byId("tasks");
  list.replaceChildren();
  if (!result.tasks.length) list.textContent = "Für diesen Tag ist nichts offen.";
  for (const task of result.tasks) {
    const row = document.createElement("button");
    const detail = document.createElement("small");
    const priority = { high: "↑ Hoch", normal: "= Normal", low: "↓ Niedrig" }[task.priority];
    row.textContent = task.title;
    detail.textContent = [task.time, priority, result.categories[task.category], task.estimate + " Min.", task.series ? "Serientermin" : ""].filter(Boolean).join(" · ");
    row.append(detail);
    row.onclick = () => edit(task);
    list.append(row);
  }
}

async function load(day) {
  if (busy) return;
  busy = true;
  date.disabled = true;
  byId("add").disabled = true;
  try {
    const result = await send({ action: "list", day });
    if (result.error) {
      statusLine.textContent = result.error;
      byId("tasks").replaceChildren();
    } else showList(result);
  } catch {
    byId("tasks").replaceChildren();
    statusLine.textContent = "Keine Verbindung. WLAN prüfen und bei Bedarf am PC einen neuen QR-Code öffnen.";
  } finally {
    busy = false;
    date.disabled = false;
    if (current) date.value = current.day;
  }
}

function edit(task) {
  if (busy || !current || expires <= Date.now()) return;
  base = task;
  changeId = Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
  byId("heading").textContent = !task ? "Neue Aufgabe" : task.series ? "Nur diesen Termin ändern" : "Aufgabe bearbeiten";
  byId("category").replaceChildren(...Object.entries(current.categories).map(([id, name]) => new Option(name, id)));
  if (task && !Object.hasOwn(current.categories, task.category)) byId("category").add(new Option("Archiviert", task.category));
  const values = task || { title: "", day: current.day, priority: "normal", category: "sonstiges", estimate: 30, notes: "" };
  for (const key of ["title", "day", "priority", "category", "estimate", "notes"]) byId(key).value = values[key];
  byId("day").disabled = Boolean(task?.series);
  byId("list").hidden = true;
  statusLine.textContent = "";
  editor.hidden = false;
  byId("title").focus();
}

editor.onsubmit = async (event) => {
  event.preventDefault();
  if (busy) return;
  busy = true;
  const fields = {};
  for (const key of ["title", "day", "priority", "category", "notes"]) fields[key] = byId(key).value;
  fields.estimate = Number(byId("estimate").value);
  for (const control of editor.elements) control.disabled = true;
  statusLine.textContent = "Speichere …";
  try {
    const result = await send({ action: "save", fields, base, changeId });
    if (result.error) statusLine.textContent = result.error;
    else showList(result, "Auf dem PC gespeichert");
  } catch {
    statusLine.textContent = "Speicherung unbestätigt. Verbindung prüfen und erneut speichern.";
  } finally {
    for (const control of editor.elements) control.disabled = false;
    byId("day").disabled = Boolean(base?.series);
    busy = false;
    window.scrollTo(0, 0);
  }
};
byId("add").onclick = () => edit(null);
byId("cancel").onclick = () => {
  editor.hidden = true;
  if (current) {
    byId("list").hidden = false;
    load(current.day);
  } else {
    statusLine.textContent = "Zeit abgelaufen. Am PC einen neuen QR-Code öffnen.";
  }
};
byId("today").onclick = () => load(null);
date.onchange = () => load(date.value);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && current && editor.hidden) load(date.value);
});
setInterval(() => {
  if (current && !document.hidden && editor.hidden && expires > Date.now() && document.activeElement !== date) load(current.day);
}, 10000);
load(null);
