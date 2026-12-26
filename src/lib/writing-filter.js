import { FACETS, TAGS_BY_ID, ancestorIds } from "../data/writing-taxonomy.js";
import { writing, tagIdsInFacet } from "../data/writing.js";

export const CATEGORIES = ["academic", "creative", "notes"];
export const EMPTY_SELECTION = Object.fromEntries(FACETS.map((f) => [f.key, []]));

export function categoriesFromParams(params) {
  return [...new Set(params.getAll("category").filter((x) => CATEGORIES.includes(x)))];
}

export function selectionFromParams(params, categories = categoriesFromParams(params)) {
  const enabled = new Set(categories.length ? categories : ["academic", "creative"]);
  return Object.fromEntries(FACETS.map((facet) => [facet.key, params.getAll(facet.key)
    .filter((id, i, all) => TAGS_BY_ID.get(id)?.facet === facet.key && all.indexOf(id) === i && facet.categories.some((c) => enabled.has(c)))]));
}

export function paramsFromSelection(selection, categories = []) {
  const params = new URLSearchParams();
  for (const category of CATEGORIES) if (categories.includes(category)) params.append("category", category);
  for (const facet of FACETS) for (const tag of facet.groups.flatMap((g) => g.tags)) {
    if ((selection[facet.key] ?? []).includes(tag.id)) params.append(facet.key, tag.id);
  }
  return params;
}

// Every tag id an entry answers to within a facet: the tags it lists plus all of
// their ancestors, so an entry tagged "dark-fantasy" also matches "Fantasy".
export const filterIdsInFacet = (entry, facet) => [...new Set(tagIdsInFacet(entry, facet).flatMap((id) => [id, ...ancestorIds(id)]))];

export const selectionCount = (selection) => FACETS.reduce((n, f) => n + (selection[f.key]?.length ?? 0), 0);
const matchesFacet = (entry, facet, selection) => (selection[facet.key]?.length ?? 0) === 0 || filterIdsInFacet(entry, facet).some((id) => selection[facet.key].includes(id));
export const matches = (entry, selection, skipKey) => FACETS.every((facet) => facet.key === skipKey || matchesFacet(entry, facet, selection));
export const countFor = (facet, tagId, selection, entries = writing) => entries.filter((w) => matches(w, selection, facet.key) && filterIdsInFacet(w, facet).includes(tagId)).length;

// Arranges tags (in taxonomy order) into nested { tag, children } nodes by their
// `parent`. When there is exactly one top-level node and it has children, that node
// is only a heading with nothing to choose between ("Speculative fiction", while it
// is the only kind of fiction in use), so it is left out and its children become the
// top level. A flat group (no parents) comes back as one childless node per tag.
export function buildTagTree(tags) {
  const nodes = new Map(tags.map((tag) => [tag.id, { tag, children: [] }]));
  const roots = [];
  for (const tag of tags) {
    const parent = tag.parent ? nodes.get(tag.parent) : null;
    (parent ? parent.children : roots).push(nodes.get(tag.id));
  }
  return roots.length === 1 && roots[0].children.length ? roots[0].children : roots;
}

// The filter drawer's contents for the chosen categories: each facet's groups
// reduced to the tags in use (a tag is in use if an entry lists it or one of its
// descendants), with the nested `tree` the drawer renders.
export function usedFilterTree(categories = [], entries = writing) {
  const enabled = new Set(categories.length ? categories : ["academic", "creative"]);
  const used = new Set(entries.flatMap((w) => FACETS.flatMap((f) => filterIdsInFacet(w, f))));
  return FACETS.filter((facet) => facet.categories.some((c) => enabled.has(c))).map((facet) => ({
    ...facet,
    groups: facet.groups
      .map((group) => {
        const tags = group.tags.filter((t) => used.has(t.id));
        return { ...group, tags, tree: buildTagTree(tags) };
      })
      .filter((group) => group.tags.length),
  })).filter((facet) => facet.groups.length);
}

// The chips of one facet, in drawing order. A flat facet leads with the tags on
// most entries, then by name. A facet with parents and children keeps the
// taxonomy's order, so each family stays together.
export function orderedNodes(facet, entries = writing) {
  const nodes = facet.groups.flatMap((group) => group.tree);
  if (facet.groups.some((group) => group.tags.some((tag) => tag.parent))) return nodes;
  const count = new Map(nodes.map(({ tag }) => [tag.id, countFor(facet, tag.id, EMPTY_SELECTION, entries)]));
  return [...nodes].sort((a, b) => count.get(b.tag.id) - count.get(a.tag.id) || a.tag.label.localeCompare(b.tag.label));
}
