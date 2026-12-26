import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import Placeholder from "@tiptap/extension-placeholder";

export const DEFAULT_PLACEHOLDER = "Tippe # für Überschrift, - für Liste, [ ] für Aufgabe …";

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatInline(raw) {
  return escapeHtml(raw)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(>])_([^_]+)_(?=$|[\s.,!?:;)<])/g, "$1<em>$2</em>")
    .replace(/~~([^~]+)~~/g, "<s>$1</s>");
}

/**
 * Converts stored Markdown text into sanitized HTML for Tiptap ingestion.
 * Supports headings (#..###), task checkboxes (- [ ] / [x]), bullet lists (- ),
 * and inline bold (**), italic (_), and strike (~~).
 *
 * @param {string} text - Raw Markdown string.
 * @returns {string} Sanitized HTML string.
 */
export function markdownToHtml(text) {
  const source = String(text ?? "");
  if (!source.trim()) return "";
  const lines = source.split(/\r?\n/);
  const out = [];
  let mode = null; // null | "bullet" | "task"

  const closeList = () => {
    if (mode === "bullet") out.push("</ul>");
    else if (mode === "task") out.push("</ul>");
    mode = null;
  };

  for (const line of lines) {
    const headingMatch = /^(#{1,3})\s+(.*)$/.exec(line);
    if (headingMatch) {
      closeList();
      const level = headingMatch[1].length;
      out.push(`<h${level}>${formatInline(headingMatch[2])}</h${level}>`);
      continue;
    }
    const taskMatch = /^(?:[-*]\s+)?\[([ xX])\]\s*(.*)$/.exec(line);
    if (taskMatch) {
      if (mode !== "task") {
        closeList();
        out.push('<ul data-type="taskList">');
        mode = "task";
      }
      const checked = taskMatch[1].toLowerCase() === "x";
      out.push(`<li data-type="taskItem" data-checked="${checked}"><p>${formatInline(taskMatch[2])}</p></li>`);
      continue;
    }
    const bulletMatch = /^[-*]\s+(.*)$/.exec(line);
    if (bulletMatch) {
      if (mode !== "bullet") {
        closeList();
        out.push("<ul>");
        mode = "bullet";
      }
      out.push(`<li><p>${formatInline(bulletMatch[1])}</p></li>`);
      continue;
    }
    closeList();
    if (!line.trim()) out.push("<p></p>");
    else out.push(`<p>${formatInline(line)}</p>`);
  }
  closeList();
  return out.join("");
}

/**
 * Renders stored Markdown notes safely for read-only display in cards and views.
 * Never outputs raw HTML from user text.
 *
 * @param {string} text - Raw Markdown string.
 * @returns {string} Sanitized inline HTML string.
 */
export function renderRichMarkdown(text) {
  const source = String(text ?? "");
  if (!source) return "";
  return source.split(/\r?\n/).map((line) => {
    const headingMatch = /^(#{1,3})\s+(.*)$/.exec(line);
    if (headingMatch) {
      return `<strong class="note-heading is-h${headingMatch[1].length}">${formatInline(headingMatch[2])}</strong>`;
    }
    const taskMatch = /^(?:[-*]\s+)?\[([ xX])\]\s*(.*)$/.exec(line);
    if (taskMatch) {
      const done = taskMatch[1].toLowerCase() === "x";
      const icon = done ? "☑" : "☐";
      return `<span class="note-check ${done ? "is-done" : "is-open"}">${icon} ${formatInline(taskMatch[2])}</span>`;
    }
    const bulletMatch = /^[-*]\s+(.*)$/.exec(line);
    if (bulletMatch) {
      return `<span class="note-item">• ${formatInline(bulletMatch[1])}</span>`;
    }
    return formatInline(line);
  }).join("<br>");
}

function wrapMarks(text, marks) {
  if (!marks || !marks.length) return text;
  let result = text;
  for (const mark of marks) {
    if (mark.type.name === "bold") result = `**${result}**`;
    else if (mark.type.name === "italic") result = `_${result}_`;
    else if (mark.type.name === "strike") result = `~~${result}~~`;
  }
  return result;
}

function inlineToMarkdown(node) {
  if (!node || !node.content) return "";
  const parts = [];
  node.content.forEach((child) => {
    if (child.isText) {
      parts.push(wrapMarks(child.text || "", child.marks));
    } else if (child.type.name === "hardBreak") {
      parts.push("\n");
    } else if (child.content) {
      parts.push(inlineToMarkdown(child));
    }
  });
  return parts.join("");
}

function listItemToMarkdown(item) {
  const parts = [];
  item.content.forEach((child) => {
    parts.push(inlineToMarkdown(child));
  });
  return parts.join("\n");
}

/**
 * Serializes a ProseMirror/Tiptap document back into compact Markdown
 * compatible with legacy text fields, phone companion, and sync merge.
 *
 * @param {object} doc - ProseMirror document node.
 * @returns {string} Markdown text.
 */
export function docToMarkdown(doc) {
  if (!doc || !doc.content) return "";
  const lines = [];
  doc.content.forEach((node) => {
    const type = node.type.name;
    if (type === "heading") {
      const level = Math.min(3, Math.max(1, node.attrs?.level || 1));
      lines.push(`${"#".repeat(level)} ${inlineToMarkdown(node)}`);
    } else if (type === "bulletList") {
      node.content.forEach((item) => {
        lines.push(`- ${listItemToMarkdown(item)}`);
      });
    } else if (type === "orderedList") {
      let idx = 1;
      node.content.forEach((item) => {
        lines.push(`${idx++}. ${listItemToMarkdown(item)}`);
      });
    } else if (type === "taskList") {
      node.content.forEach((item) => {
        const mark = item.attrs?.checked ? "x" : " ";
        lines.push(`- [${mark}] ${listItemToMarkdown(item)}`);
      });
    } else {
      lines.push(inlineToMarkdown(node));
    }
  });
  return lines.join("\n").replace(/\n+$/, "");
}

/**
 * Mounts a Tiptap Markdown-like live editor inside `element`.
 *
 * @param {object} options - Editor configuration.
 * @param {HTMLElement} options.element - Mount container element.
 * @param {string} [options.initialMarkdown=""] - Initial Markdown content.
 * @param {string} [options.placeholder] - Placeholder text for empty editors.
 * @param {number} [options.maxLength=500] - Maximum allowed Markdown length.
 * @param {(md: string) => void} [options.onUpdate] - Called with updated Markdown.
 * @param {() => void} [options.onLimitExceeded] - Called when Markdown exceeds `maxLength`.
 * @param {() => void} [options.onSelectionChange] - Called when cursor/marks change.
 * @returns {object} Controller object wrapping the Tiptap `Editor`.
 */
export function mountTiptapEditor({
  element,
  initialMarkdown = "",
  placeholder = DEFAULT_PLACEHOLDER,
  maxLength = 500,
  onUpdate = null,
  onLimitExceeded = null,
  onSelectionChange = null,
}) {
  let lastValid = String(initialMarkdown ?? "");
  let syncing = false;

  const editor = new Editor({
    element,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        codeBlock: false,
        blockquote: false,
        horizontalRule: false,
      }),
      TaskList,
      TaskItem.configure({ nested: false }),
      Placeholder.configure({ placeholder }),
    ],
    content: markdownToHtml(lastValid),
    onUpdate({ editor: current }) {
      if (syncing) return;
      const md = docToMarkdown(current.state.doc);
      if (maxLength > 0 && md.length > maxLength) {
        if (onLimitExceeded) onLimitExceeded();
        syncing = true;
        current.commands.setContent(markdownToHtml(lastValid), { emitUpdate: false });
        syncing = false;
        return;
      }
      lastValid = md;
      if (onUpdate) onUpdate(md);
    },
    onTransaction() {
      if (onSelectionChange) onSelectionChange();
    },
  });

  return {
    editor,
    getMarkdown() {
      return lastValid;
    },
    setMarkdown(md) {
      const next = String(md ?? "");
      if (next === lastValid) return;
      lastValid = next;
      syncing = true;
      editor.commands.setContent(markdownToHtml(next), { emitUpdate: false });
      syncing = false;
    },
    focus() {
      editor.commands.focus("end");
    },
    destroy() {
      editor.destroy();
    },
  };
}
