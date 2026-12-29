// Tiptap-based live Markdown editor. Notes remain stored as plain Markdown so
// legacy clients, phone companion, and field-level sync merge keep working.

const noteToolbarItems = [
  { id: "bold", label: "Fett", symbol: "B", title: "Fett (Strg+B)", active: (e) => e.isActive("bold"), run: (e) => e.chain().focus().toggleBold().run() },
  { id: "italic", label: "Kursiv", symbol: "I", title: "Kursiv (Strg+I)", active: (e) => e.isActive("italic"), run: (e) => e.chain().focus().toggleItalic().run() },
  { id: "strike", label: "Durchgestrichen", symbol: "S", title: "Durchgestrichen", active: (e) => e.isActive("strike"), run: (e) => e.chain().focus().toggleStrike().run() },
  { id: "heading", label: "Überschrift", symbol: "H", title: "Überschrift (#)", active: (e) => e.isActive("heading"), run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run() },
  { id: "bulletList", label: "Liste", symbol: "• Liste", title: "Aufzählung (-)", active: (e) => e.isActive("bulletList"), run: (e) => e.chain().focus().toggleBulletList().run() },
  { id: "taskList", label: "Aufgabe", symbol: "☑ Aufgabe", title: "Checkliste ([ ])", active: (e) => e.isActive("taskList"), run: (e) => e.chain().focus().toggleTaskList().run() },
];

const noteValueDescriptor = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value");

function richNote(text) {
  return renderRichMarkdown(text);
}

function installNoteEditor(input) {
  const label = input.closest("label");
  if (label) label.htmlFor = input.id;
  const tools = document.createElement("div");
  tools.className = "note-tools";
  tools.setAttribute("role", "group");
  tools.setAttribute("aria-label", "Notiz formatieren");

  const surface = document.createElement("div");
  surface.className = "note-tiptap";
  surface.setAttribute("data-note-for", input.id);

  const field = document.createElement("div");
  field.className = "field note-editor";
  if (label) {
    label.before(field);
    field.append(label, tools, surface, input);
    label.classList.remove("field");
  } else {
    input.before(field);
    field.append(tools, surface, input);
  }
  input.classList.add("note-source-input");
  input.setAttribute("aria-hidden", "true");
  input.tabIndex = -1;

  const buttons = new Map();
  let syncingTextarea = false;

  const updateToolbar = () => {
    buttons.forEach(({ button, item }) => {
      button.setAttribute("aria-pressed", String(Boolean(item.active(tiptap.editor))));
    });
  };

  const tiptap = mountTiptapEditor({
    element: surface,
    initialMarkdown: noteValueDescriptor.get.call(input) || "",
    maxLength: input.maxLength > 0 ? input.maxLength : 500,
    onUpdate(md) {
      syncingTextarea = true;
      noteValueDescriptor.set.call(input, md);
      syncingTextarea = false;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    },
    onLimitExceeded() {
      showToast("Die Formatierung würde die 500 Zeichen überschreiten.");
    },
    onSelectionChange: updateToolbar,
  });

  // Keep existing controller code (dom.taskNotes.value = ...) seamlessly synchronized.
  Object.defineProperty(input, "value", {
    configurable: true,
    enumerable: true,
    get() {
      return noteValueDescriptor.get.call(input);
    },
    set(next) {
      const value = next === null || next === undefined ? "" : String(next);
      noteValueDescriptor.set.call(input, value);
      if (!syncingTextarea) tiptap.setMarkdown(value);
      updateToolbar();
    },
  });

  for (const item of noteToolbarItems) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.symbol;
    button.title = item.title;
    button.setAttribute("aria-label", item.label);
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => {
      item.run(tiptap.editor);
      updateToolbar();
    });
    buttons.set(item.id, { button, item });
    tools.append(button);
  }

  if (label) {
    label.addEventListener("click", (event) => {
      event.preventDefault();
      tiptap.focus();
    });
  }

  const form = input.closest("form");
  if (form) {
    form.addEventListener("reset", () => {
      window.setTimeout(() => {
        tiptap.setMarkdown(noteValueDescriptor.get.call(input) || "");
        updateToolbar();
      }, 0);
    });
  }

  updateToolbar();
}

document.querySelectorAll("textarea[id$='Notes']").forEach(installNoteEditor);
