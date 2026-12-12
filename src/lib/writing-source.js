// Where each writing entry's Markdown text lives: one folder per section under
// src/writing/, named after the section. The file is <folder>/<slug>.md, so a piece's
// folder follows from its `section` in src/data/writing.js.
//
// Plain JavaScript with no imports, so Node scripts (check-writing.mjs,
// build-pdfs.mjs) can load it. The browser-side loader, lib/essay-text.js, has to
// list the same two folders in its import.meta.glob call because Vite needs
// literal patterns there; add a folder in both places.
export const SOURCE_DIRS = {
  academic: "academic-writing",
  creative: "creative-writing",
};

// Path relative to the repository root, e.g. src/writing/creative-writing/cerita-tanpa-judul.md
export const sourceFile = (entry) => `src/writing/${SOURCE_DIRS[entry.section]}/${entry.slug}.md`;
