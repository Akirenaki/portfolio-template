// In-memory progress and content locks shared across the site.
//
// Any lockable item may carry `readFirst`, naming what the visitor must have
// done before it opens. Everything is referred to by id, never by its text:
//
//   readFirst: {
//     questions: ["ripple-02"],                 // ripple or public-question ids
//     writings: ["gender-analysis-middle-way"], // writing slugs/note ids
//     work: ["project-cherenkov", "work"],       // project slug or Work index
//     about: ["about"],                          // About page
//     sites: ["some-site"],                      // keys of data/lock-sites.js
//   }
//
// Every listed item must be done (AND). An item with no `readFirst`, or an
// empty one, is always open.
//
// Progress is a plain object of Sets held in memory by the layout, never
// stored, so a reload starts again. Visits are an honour system: the site can
// tell a page was opened, not that it was read, and cannot see another tab.
//
// This only decides what the interface shows. Locked content still ships in
// the static assets and JavaScript bundle, so this is not a security boundary.
//
// Plain Node can import this file (the tests do), so it imports nothing.

export const LOCK_KINDS = ["question", "writing", "work", "about", "site"];
const FIELD = { question: "questions", writing: "writings", work: "work", about: "about", site: "sites" };
const FIELDS = Object.values(FIELD);

export function emptyLockProgress() {
  return Object.fromEntries(LOCK_KINDS.map((kind) => [kind, new Set()]));
}

// Returns the same object when nothing changes, so React can skip a re-render.
export function markRequirementDone(progress, kind, id) {
  if (!progress[kind] || progress[kind].has(id)) return progress;
  return { ...progress, [kind]: new Set(progress[kind]).add(id) };
}

// [{ kind, id }] in the order question, writing, work, about, site.
export function requirementsOf(item) {
  const readFirst = item?.readFirst ?? {};
  return LOCK_KINDS.flatMap((kind) =>
    (Array.isArray(readFirst[FIELD[kind]]) ? readFirst[FIELD[kind]] : []).map((id) => ({ kind, id })),
  );
}

export function isRequirementDone(progress, { kind, id }) {
  return progress?.[kind]?.has(id) === true;
}

export function missingRequirements(item, progress) {
  return requirementsOf(item).filter((requirement) => !isRequirementDone(progress, requirement));
}

export function isContentOpen(item, progress) {
  return missingRequirements(item, progress).length === 0;
}

const RECOGNIZED_FIELDS = new Set(FIELDS);

function validateRequirements(item, where, available = {}) {
  const problems = [];
  const readFirst = item.readFirst;
  if (readFirst === undefined) return problems;
  if (readFirst === null || typeof readFirst !== "object" || Array.isArray(readFirst)) {
    problems.push(`${where}: readFirst must be an object`);
    return problems;
  }
  for (const key of Object.keys(readFirst)) {
    if (!RECOGNIZED_FIELDS.has(key)) problems.push(`${where}: unknown readFirst field "${key}" (use ${FIELDS.join(", ")})`);
  }
  for (const kind of LOCK_KINDS) {
    const list = readFirst[FIELD[kind]];
    if (list === undefined) continue;
    if (!Array.isArray(list)) {
      problems.push(`${where}: readFirst.${FIELD[kind]} must be an array`);
      continue;
    }
    if (new Set(list).size !== list.length) problems.push(`${where}: readFirst.${FIELD[kind]} has a duplicate`);
    for (const id of list) {
      if (typeof id !== "string" || id.length === 0) {
        problems.push(`${where}: readFirst.${FIELD[kind]} must hold non-empty strings`);
      } else if (available[kind] && !available[kind].has(id)) {
        problems.push(`${where}: ${kind} "${id}" does not exist`);
      }
    }
  }
  return problems;
}

// Checks data-driven locks together so cross-type circular locks are caught.
export function findContentLockProblems(items, available = {}) {
  const problems = [];
  const itemKeys = new Set();
  const graph = [];
  const ids = { ...available };
  for (const { kind, id } of items) {
    if (typeof id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) continue;
    const key = `${kind}:${id}`;
    if (itemKeys.has(key)) problems.push(`duplicate locked-content id "${key}"`);
    itemKeys.add(key);
  }
  for (const { kind, id } of items) {
    if (kind === "writing" || kind === "work") {
      ids[kind] ??= new Set();
      if (typeof id === "string") ids[kind].add(id);
    }
  }
  for (const item of items) {
    const where = `"${item.id}"`;
    problems.push(...validateRequirements(item, where, ids));
    if (typeof item.id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id) || !item.kind) {
      problems.push(`${where}: locked content needs a kind and id`);
      continue;
    }
    graph.push({
      key: `${item.kind}:${item.id}`,
      dependencies: requirementsOf(item)
        .map(({ kind, id }) => `${kind}:${id}`)
        .filter((key) => itemKeys.has(key)),
    });
  }
  problems.push(...findCycles(graph));
  return problems;
}

function findCycles(graph) {
  const problems = [];
  const edges = new Map(graph.map(({ key, dependencies }) => [key, dependencies]));
  const state = new Map();
  const visit = (key, path) => {
    if (state.get(key) === "done") return;
    if (state.get(key) === "visiting") {
      problems.push(`locks form a cycle: ${[...path.slice(path.indexOf(key)), key].join(" -> ")}`);
      return;
    }
    state.set(key, "visiting");
    for (const next of edges.get(key) ?? []) visit(next, [...path, key]);
    state.set(key, "done");
  };
  for (const key of edges.keys()) visit(key, []);
  return problems;
}

export function findSiteProblems(sites) {
  const problems = [];
  for (const [id, site] of Object.entries(sites)) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) problems.push(`site "${id}": id must be lower-case kebab-case`);
    if (typeof site?.label !== "string" || site.label.trim() === "") problems.push(`site "${id}": label is required`);
    if (!/^https:\/\/[^\s]+$/.test(site?.href ?? "")) problems.push(`site "${id}": href must be an https:// address`);
  }
  return problems;
}
