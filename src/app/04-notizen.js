// Formatting stays in the original text so old clients can still edit and merge it.
const noteFormats = [
  ["Fett", "**", "B", "b"],
  ["Kursiv", "_", "I", "i"],
  ["Durchgestrichen", "~~", "S", ""],
  ["Liste", "- ", "• Liste", ""],
];

function richNote(text) {
  return text.split("\n").map((line) => {
    const bullet = line.startsWith("- ");
    const body = escapeHtml(bullet ? line.slice(2) : line)
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[\s(>])_([^_]+)_(?=$|[\s.,!?:;)<])/g, "$1<em>$2</em>")
      .replace(/~~([^~]+)~~/g, "<s>$1</s>");
    return bullet ? `<span class="note-item">• ${body}</span>` : body;
  }).join("<br>");
}

function installNoteEditor(input) {
  const label = input.closest("label");
  label.htmlFor = input.id;
  const tools = document.createElement("div");
  tools.className = "note-tools";
  tools.setAttribute("role", "group");
  tools.setAttribute("aria-label", "Notiz formatieren");
  const preview = document.createElement("div");
  preview.className = "note-preview";
  preview.hidden = true;
  const field = document.createElement("div");
  field.className = "field note-editor";
  label.before(field);
  field.append(label, tools, input, preview);
  label.classList.remove("field");

  function refresh() {
    if (!preview.hidden) preview.innerHTML = richNote(input.value) || "Noch keine Notiz";
  }

  function applyFormat([name, mark]) {
    const { value, selectionStart: start, selectionEnd: end } = input;
    const list = mark === "- ";
    const from = list && start > 0 ? value.lastIndexOf("\n", start - 1) + 1 : start;
    const part = value.slice(from, end);
    const lines = part.split("\n");
    const multiline = lines.length > 1;
    const surrounded = !list && !multiline && from >= mark.length
      && value.slice(from - mark.length, from) === mark && value.startsWith(mark, end);
    const strip = part && lines.every((line) => !line || (line.startsWith(mark)
      && (list || (line.length >= 2 * mark.length && line.endsWith(mark)))));
    const offset = surrounded ? mark.length : 0;
    const replacement = surrounded ? part : lines.map((line) => {
      if (!line && multiline) return "";
      if (strip) return list ? line.slice(mark.length) : line.slice(mark.length, -mark.length);
      return list ? mark + line : mark + (line || name) + mark;
    }).join("\n");
    input.focus();
    if (value.length - part.length - offset * 2 + replacement.length > input.maxLength) {
      showToast("Die Formatierung würde die 500 Zeichen überschreiten.");
      return;
    }
    input.setRangeText(replacement, from - offset, end + offset, "select");
    if (list && start === end) {
      const cursor = from + replacement.length;
      input.setSelectionRange(cursor, cursor);
    } else if (!list && !multiline && !strip && !surrounded) {
      input.setSelectionRange(start + mark.length, start + replacement.length - mark.length);
    }
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }

  for (const format of noteFormats) {
    const [name, , symbol, key] = format;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = symbol;
    button.title = key ? `${name} (Strg+${symbol})` : name;
    button.setAttribute("aria-label", name);
    button.addEventListener("click", () => applyFormat(format));
    tools.append(button);
  }
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.textContent = "Vorschau";
  const setPreview = (show) => {
    toggle.setAttribute("aria-pressed", String(show));
    preview.hidden = !show;
    refresh();
  };
  setPreview(false);
  toggle.addEventListener("click", () => setPreview(preview.hidden));
  tools.append(toggle);
  input.closest("dialog").addEventListener("close", () => setPreview(false));
  input.addEventListener("input", refresh);
  input.addEventListener("keydown", (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
    const format = noteFormats.find((entry) => entry[3] && entry[3] === event.key.toLowerCase());
    if (!format) return;
    event.preventDefault();
    event.stopPropagation();
    applyFormat(format);
  });
}

document.querySelectorAll("textarea[id$='Notes']").forEach(installNoteEditor);
