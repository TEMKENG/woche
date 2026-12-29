// The phone can request one day and edit a small set of fields. All changes
// pass through the same desktop state, revision stamps and ETag merge.
const phoneDialog = document.getElementById("phoneDialog");
const phoneMenu = document.getElementById("phoneMenu");
const phoneStart = document.getElementById("phoneStart");
const phoneClose = document.getElementById("phoneClose");
const phoneQr = document.getElementById("phoneQr");
const phoneStatus = document.getElementById("phoneStatus");
const phoneActive = document.getElementById("phoneActive");
const phoneMinimize = document.getElementById("phoneMinimize");
let phoneSession = null;
const phoneFields = ["title", "day", "category", "estimate", "priority", "notes"];

function phoneTask(task) {
  return {
    id: task.id, title: task.title, day: task.day, category: task.category,
    estimate: task.estimate, priority: task.priority, notes: task.notes || "",
    time: task.time || "", series: Boolean(task.seriesId),
  };
}

function phoneDay(day) {
  return tasksInRange(day, day).get(day).filter(isOpen);
}

function validPhoneDate(day) {
  return typeof day === "string" && isISODate(day) && day >= "1000-01-01" && day < "9999-12-31";
}

function applyPhoneChange({ base, fields, changeId }, session) {
  if (typeof changeId !== "string" || !/^[0-9-]{7,48}$/.test(changeId)
      || !fields || typeof fields.title !== "string" || !fields.title.trim() || fields.title.length > 120
      || typeof fields.notes !== "string" || fields.notes.length > 500 || !validPhoneDate(fields.day)
      || !Number.isInteger(fields.estimate) || fields.estimate < 1 || fields.estimate > 600
      || typeof fields.priority !== "string" || !Object.hasOwn(PRIORITY_LABELS, fields.priority)
      || typeof fields.category !== "string" || !Object.hasOwn(CATEGORIES, fields.category)) {
    return { error: "Bitte Titel, Tag, Kategorie und Dauer (1–600 Minuten) prüfen." };
  }
  const signature = stableStringify(fields);
  const previous = session.changes.get(changeId);
  if (previous) {
    if (previous.signature === signature && previous.baseId === base?.id) return previous;
    return { error: "Die erste Änderung wurde bereits verarbeitet. Bitte die Liste neu laden." };
  }
  const conflict = { error: "Die Aufgabe wurde inzwischen geändert oder entfernt. Deine Eingabe bleibt hier. Mit „Zurück“ lädst du den aktuellen Stand." };
  const task = base && validPhoneDate(base.day) && phoneDay(base.day).find((item) => item.id === base.id);
  if (base && (!task || Boolean(task.seriesId) !== base.series)) return conflict;
  const patch = Object.fromEntries(phoneFields.map((key) => [key, fields[key]]));
  patch.title = patch.title.trim();
  if (task) {
    const current = phoneTask(task);
    for (const key of phoneFields) {
      if (current[key] === base[key] || current[key] === patch[key]) continue;
      if (patch[key] !== base[key]) return conflict;
      patch[key] = current[key];
    }
  }
  if (CATEGORIES[patch.category].archived && task?.category !== patch.category) return conflict;
  if (task?.deadline && patch.day > task.deadline) return { error: "Der gewählte Tag liegt nach der Frist." };
  let saved = task;
  if (!task) {
    saved = newTaskFromDraft(patch);
    saved.notes = patch.notes;
    state.tasks.push(saved);
  } else if (task.seriesId) {
    if (task.day !== patch.day) return { error: "Serientermine bitte am PC verschieben." };
    applyOccurrenceFields(task, { ...patch, time: task.time });
  } else {
    if (patch.day !== task.day) Object.assign(task, applyDeferral(task, patch.day, isoDate(new Date())));
    Object.assign(task, patch);
  }
  const change = { signature, baseId: base?.id, id: saved.id, patch };
  session.changes.set(changeId, change);
  state.isDemo = false;
  saveState();
  renderAll();
  return change;
}

async function handlePhoneRequest(body, session) {
  const active = () => session === phoneSession && session.until > Date.now();
  if (!active()) return { error: "Zugriff beendet." };
  await syncSharedNow();
  if (!active() || sharedSync.status !== "connected") return { error: "PC-Speicher nicht erreichbar." };
  let day = body?.day || isoDate(new Date());
  if (body?.action === "save") {
    const change = applyPhoneChange(body, session);
    if (change.error) return change;
    day = change.patch.day;
    await syncSharedNow();
    const saved = phoneDay(day).find((task) => task.id === change.id);
    const confirmed = saved && phoneTask(saved);
    if (!confirmed || phoneFields.some((key) => confirmed[key] !== change.patch[key])
        || sharedSync.status !== "connected" || holdsUnsentChanges()) {
      return { error: "Speicherung nicht bestätigt. Bitte am PC prüfen." };
    }
  } else if (body?.action !== "list" || !validPhoneDate(day)) {
    return { error: "Bitte einen gültigen Tag wählen." };
  }
  const categories = Object.fromEntries(Object.entries(CATEGORIES)
    .filter(([, category]) => !category.archived).map(([id, category]) => [id, category.label]));
  session.connected = true;
  return { day, categories, tasks: phoneDay(day).map(phoneTask), seconds: Math.max(0, Math.floor((session.until - Date.now()) / 1000)) };
}

function openPhoneDialog() {
  if (!phoneSession) phoneStatus.textContent = "";
  phoneDialog.returnValue = "";
  phoneDialog.showModal();
}

async function stopPhoneSession() {
  const session = phoneSession;
  if (!session) return;
  phoneSession = null;
  window.clearInterval(session.timer);
  phoneQr.hidden = true;
  phoneQr.removeAttribute("src");
  phoneStart.hidden = false;
  phoneActive.hidden = true;
  phoneMinimize.hidden = true;
  phoneMenu.textContent = "Handy verbinden";
  phoneClose.textContent = "Schließen";
  phoneStatus.textContent = "Zugriff beendet.";
  await window.__TAURI__.core.invoke("phone_stop");
}

phoneStart.addEventListener("click", async () => {
  const { invoke, Channel } = window.__TAURI__.core;
  phoneStart.disabled = true;
  const session = { changes: new Map(), connected: false };
  phoneSession = session;
  try {
    const channel = new Channel();
    channel.onmessage = async ({ id, body }) => {
      let result;
      try {
        result = await handlePhoneRequest(body, session);
      } catch {
        result = { error: "Bitte Angaben prüfen und erneut versuchen." };
      }
      if (session === phoneSession) await invoke("phone_reply", { id, result });
    };
    const { qr, seconds } = await invoke("phone_start", { channel });
    if (phoneSession !== session) {
      await invoke("phone_stop");
      return;
    }
    session.until = Date.now() + seconds * 1000;
    phoneQr.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(qr);
    phoneQr.hidden = false;
    phoneStart.hidden = true;
    phoneActive.hidden = false;
    phoneMinimize.hidden = false;
    phoneMenu.textContent = "Handyzugriff verwalten";
    phoneMinimize.focus();
    phoneClose.textContent = "Zugriff beenden";
    const tick = () => {
      const remaining = Math.ceil((session.until - Date.now()) / 1000);
      if (remaining <= 0) return stopPhoneSession();
      phoneQr.hidden = session.connected;
      phoneActive.title = `Handyzugriff aktiv · noch ${Math.ceil(remaining / 60)} Min.`;
      phoneStatus.textContent = `${session.connected ? "Handy verbunden" : "Bereit zum Scannen"} · noch ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")} Min.`;
      return undefined;
    };
    tick();
    session.timer = window.setInterval(tick, 1000);
  } catch (error) {
    phoneSession = null;
    phoneStatus.textContent = `Kein Handyzugriff möglich. ${String(error)}`;
  } finally {
    phoneStart.disabled = false;
  }
});
phoneActive.addEventListener("click", openPhoneDialog);
phoneMinimize.addEventListener("click", () => phoneDialog.close("minimize"));
phoneClose.addEventListener("click", () => phoneDialog.close("stop"));
phoneDialog.addEventListener("close", () => {
  if (phoneDialog.returnValue === "minimize" && phoneSession) {
    phoneActive.focus();
    return;
  }
  stopPhoneSession();
  dom.menuBtn.focus();
});
if (window.__TAURI__?.core?.Channel && !/Android|iPhone|iPad/.test(navigator.userAgent)) phoneMenu.hidden = false;
