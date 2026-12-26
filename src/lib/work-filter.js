// Filtering, ordering and the address-bar form of the /work page. No React, so
// it can be tested with any list of projects.
import { SCALES, hasRepo, isLive } from "../data/projects.js";
import { toolSlug, WORK_FILTER_KEYS } from "./tools.js";

const yesNo = (flag) => [flag ? "Yes" : "No"];

// One entry per filter group. `values(project)` returns the values a project has
// for that group. Options are built from the data unless a group has a `fixed`
// list (which also fixes their order).
const DEFINITIONS = {
  scale: { label: "Scale", tier: "main", fixed: Object.values(SCALES).map((s) => s.label), values: (p) => [SCALES[p.scale].label] },
  domain: { label: "Domain", tier: "main", values: (p) => p.filters.domain },
  type: { label: "Type", tier: "main", values: (p) => p.filters.type },
  framework: { label: "Framework", tier: "tech", values: (p) => p.filters.framework },
  language: { label: "Language", tier: "tech", values: (p) => p.filters.language },
  tool: { label: "Tool", tier: "tech", values: (p) => p.filters.tool },
  live: { label: "Live", tier: "tech", fixed: ["Yes", "No"], values: (p) => yesNo(isLive(p)) },
  repo: { label: "Repo", tier: "tech", fixed: ["Yes", "No"], values: (p) => yesNo(hasRepo(p)) },
};
export const GROUPS = WORK_FILTER_KEYS.map((key) => ({ key, ...DEFINITIONS[key] }));

export const EMPTY_SELECTION = Object.fromEntries(WORK_FILTER_KEYS.map((key) => [key, []]));

export const SORTS = [
  { id: "scale", label: "Scale", direction: "desc" },
  { id: "title", label: "Title", direction: "asc" },
];
const DEFAULT_SORT = SORTS[0];
export const defaultDirection = (orderBy) => SORTS.find((s) => s.id === orderBy).direction;
export const DEFAULT_STATE = { selected: EMPTY_SELECTION, orderBy: DEFAULT_SORT.id, direction: DEFAULT_SORT.direction };

// Most-used first, then by name. Fixed lists keep their own order.
export function optionsFor(projects) {
  return Object.fromEntries(
    GROUPS.map((group) => {
      if (group.fixed) return [group.key, group.fixed];
      const counts = new Map();
      for (const project of projects) {
        for (const value of new Set(group.values(project))) counts.set(value, (counts.get(value) ?? 0) + 1);
      }
      return [group.key, [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a) || a.localeCompare(b))];
    }),
  );
}

// Unknown keys and values are ignored; slugs match whatever their case.
export function stateFromParams(params, options) {
  const selected = Object.fromEntries(
    GROUPS.map(({ key }) => {
      const wanted = new Set(params.getAll(key).map((v) => v.toLowerCase()));
      return [key, options[key].filter((option) => wanted.has(toolSlug(option)))];
    }),
  );
  const asked = params.get("order")?.toLowerCase();
  const orderBy = SORTS.some((s) => s.id === asked) ? asked : DEFAULT_SORT.id;
  const direction = params.get("direction")?.toLowerCase();
  return { selected, orderBy, direction: direction === "asc" || direction === "desc" ? direction : defaultDirection(orderBy) };
}

export function paramsFromState({ selected, orderBy, direction }) {
  const params = new URLSearchParams();
  for (const { key } of GROUPS) for (const value of selected[key] ?? []) params.append(key, toolSlug(value));
  if (orderBy !== DEFAULT_SORT.id) params.append("order", orderBy);
  if (direction !== defaultDirection(orderBy)) params.append("direction", direction);
  return params;
}

// Within a group the selected options combine with OR (Astronomy or Physics);
// across groups they combine with AND (Astronomy and a Flagship). An empty
// group does not restrict anything.
const matchesGroup = (project, group, selected) =>
  selected.length === 0 || group.values(project).some((v) => selected.includes(v));

export const matches = (project, selected, skipKey) =>
  GROUPS.every((g) => g.key === skipKey || matchesGroup(project, g, selected[g.key]));

// How many projects an option would show, given the choices in the other groups.
export function countFor(projects, key, option, selected) {
  const group = GROUPS.find((g) => g.key === key);
  return projects.filter((p) => matches(p, selected, key) && group.values(p).includes(option)).length;
}

const SCALE_RANK = { mini: 0, standard: 1, flagship: 2 };

export function visibleProjects(projects, { selected, orderBy, direction }) {
  return projects
    .filter((p) => matches(p, selected))
    .sort((a, b) => {
      const comparison = orderBy === "title" ? a.title.localeCompare(b.title) : SCALE_RANK[a.scale] - SCALE_RANK[b.scale];
      return comparison * (direction === "desc" ? -1 : 1) || (orderBy === "title" ? 0 : a.title.localeCompare(b.title));
    });
}
