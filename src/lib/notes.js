import { markdownHtml } from "./essay-text";
import { parseNoteFrontmatter } from "./note-frontmatter.js";

export const NOTE_COLLAPSE_WORDS = 120;
const files = import.meta.glob("../writing/personal-notes/*.md", { query: "?raw", import: "default", eager: true });
const formatDate = (value) => {
  const [year, month, day] = value.split("-").map(Number);
  return `${day} ${new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, day)))} ${year}`;
};
export const notes = Object.entries(files).map(([path, raw]) => {
  const id = path.match(/([^/]+)\.md$/)[1];
  const note = parseNoteFrontmatter(raw, `${id}.md`);
  const words = note.body.trim().split(/\s+/).filter(Boolean).length;
  return { ...note, words, long: words > NOTE_COLLAPSE_WORDS, dateLabel: formatDate(note.date), html: markdownHtml(note.body, { tidy: false }) };
}).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
