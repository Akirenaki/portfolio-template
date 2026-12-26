// Slugs, /work links and the homepage "orbit" of languages, frameworks and tools.
// Imported by plain Node too (scripts/check-homepage.mjs and the tests).
import { technicalStack } from "../data/awards.js";
import { projects as allProjects } from "../data/projects.js";

// The filter parameters /work understands, in the order they are written.
export const WORK_FILTER_KEYS = ["scale", "domain", "type", "framework", "language", "tool", "live", "repo"];

export const ORBIT_RINGS = [
  { ring: "languages", field: "language", limit: 5 },
  { ring: "frameworks", field: "framework", limit: 8 },
  { ring: "tools", field: "tool", limit: 10 },
];

// Stable, lower-case, URL-safe. The symbols that tell names apart are spelled
// out, so "C", "C++" and "C#" stay different.
export function toolSlug(label) {
  const text = String(label).trim().normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  const slug = text
    .replace(/^\./, "dot-")
    .replace(/\+/g, "-plus-")
    .replace(/#/g, "-sharp-")
    .replace(/&/g, "-and-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  // A label with no Latin letters or digits at all still needs its own slug.
  return slug || Array.from(text, (c) => `u${c.codePointAt(0).toString(16)}`).join("-");
}

// workHref({ framework: ["react"] }) -> "/work?framework=react". Takes labels or
// slugs. The path has no base prefix: use it with the router's <Link to>.
export function workHref(filters = {}) {
  const params = new URLSearchParams();
  for (const key of WORK_FILTER_KEYS) {
    for (const value of new Set([filters[key] ?? []].flat().map(toolSlug))) {
      if (value) params.append(key, value);
    }
  }
  const query = params.toString();
  return query ? `/work?${query}` : "/work";
}

// The three rings, inner to outer. `href` is null when no project has the label.
export function orbitRings({ orbit = technicalStack.orbit, projects = allProjects } = {}) {
  return ORBIT_RINGS.map(({ ring, field }) => ({
    ring,
    items: (orbit?.[ring] ?? []).map((label) => {
      const count = projects.filter((p) => p.filters[field]?.includes(label)).length;
      return { label, count, href: count ? workHref({ [field]: [label] }) : null };
    }),
  }));
}

// Build warnings: rings that are too full, and projects whose filter tags and
// stack list disagree about a tool or an orbit item.
export function orbitWarnings({ orbit = technicalStack.orbit, projects = allProjects } = {}) {
  const warnings = ORBIT_RINGS.filter(({ ring, limit }) => (orbit?.[ring]?.length ?? 0) > limit).map(
    ({ ring, limit }) => `Homepage: the ${ring} orbit has ${orbit[ring].length} items (recommended: ${limit} or fewer).`,
  );

  // name -> the filter field it belongs to
  const known = new Map();
  for (const { ring, field } of ORBIT_RINGS) for (const name of orbit?.[ring] ?? []) known.set(name, field);
  for (const project of projects) for (const name of project.filters.tool ?? []) known.set(name, "tool");

  for (const project of projects) {
    const stack = [...(project.stack?.visible ?? []), ...(project.stack?.hidden ?? [])];
    for (const [name, field] of known) {
      const tagged = project.filters[field]?.includes(name) ?? false;
      const listed = stack.includes(name);
      if (tagged && !listed) warnings.push(`Projects: "${project.slug}" is tagged ${field} "${name}" but its stack does not list it.`);
      if (listed && !tagged) warnings.push(`Projects: "${project.slug}" lists "${name}" in its stack without the ${field} tag.`);
    }
  }
  return warnings;
}
