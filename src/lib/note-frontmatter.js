const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

// Optional locks use indented lists, for example:
// readFirst:
//   writings:
//     - another-writing-slug
//   work:
//     - project-slug
export function parseNoteFrontmatter(raw, filename = "note.md") {
  const normalized = raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(normalized);
  if (!match) throw new Error(`${filename}: expected title and date frontmatter`);
  const fields = {};
  const readFirst = {};
  let inReadFirst = false;
  let activeKind;
  const kinds = new Set(["questions", "writings", "work", "about", "sites"]);
  for (const line of match[1].split("\n")) {
    if (line === "readFirst:") {
      inReadFirst = true;
      activeKind = undefined;
      continue;
    }
    if (inReadFirst && /^  [a-z]+:\s*$/.test(line)) {
      const kind = line.trim().slice(0, -1);
      if (!kinds.has(kind)) throw new Error(`${filename}: unknown readFirst field "${kind}"`);
      activeKind = kind;
      readFirst[kind] = [];
      continue;
    }
    if (inReadFirst && activeKind && /^    -\s+\S/.test(line)) {
      readFirst[activeKind].push(unquote(line.trim().slice(2)));
      continue;
    }
    inReadFirst = false;
    activeKind = undefined;
    const field = /^(title|date):\s*(.*?)\s*$/.exec(line);
    if (!field) throw new Error(`${filename}: invalid frontmatter line "${line}"`);
    fields[field[1]] = unquote(field[2]);
  }
  if (!fields.title?.trim()) throw new Error(`${filename}: title is required`);
  const date = DATE.exec(fields.date ?? "");
  if (!date) throw new Error(`${filename}: date must be YYYY-MM-DD`);
  const valid = new Date(Date.UTC(+date[1], +date[2] - 1, +date[3]));
  if (valid.getUTCFullYear() !== +date[1] || valid.getUTCMonth() !== +date[2] - 1 || valid.getUTCDate() !== +date[3]) throw new Error(`${filename}: date is not a real calendar date`);
  return {
    title: fields.title.trim(),
    date: fields.date,
    body: normalized.slice(match[0].length),
    id: filename.replace(/\.md$/i, ""),
    ...(Object.keys(readFirst).length ? { readFirst } : {}),
  };
}

function unquote(value) {
  return value.replace(/^(?:"([\s\S]*)"|'([\s\S]*)')$/, (_, doubleQuoted, singleQuoted) => doubleQuoted ?? singleQuoted);
}
