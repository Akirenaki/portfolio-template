// Slugs, /work links and the items of the homepage orbit.
// Imported by plain Node too (scripts/check-homepage.mjs and the tests).
import { technicalStack } from "../data/awards.js";
import { projects as allProjects } from "../data/projects.js";
import { closeness, projectPoints } from "./orbit.js";

// The filter parameters /work understands, in the order they are written.
export const WORK_FILTER_KEYS = ["scale", "domain", "type", "framework", "language", "tool", "live", "repo"];

// The filter fields an orbit item can belong to.
const FIELDS = ["language", "framework", "tool"];
export const ORBIT_LIMIT = 12;
// Names that do not fit a phone's round 44px chip.
const SHORT = { JavaScript: "JS", TypeScript: "TS", Python: "Py", "Tailwind CSS": "TW", "Next.js": "Next", "Gemini API": "Gemini", "Node.js": "Node", "React Router": "Router" };

const fieldOf = (label, projects) => FIELDS.find((f) => projects.some((p) => p.filters[f]?.includes(label)));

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

// The orbit's items, closest first. `now` is the date the points are worked out
// for. `href` is null when no project has the label.
export function orbitItems({ orbit = technicalStack.orbit, projects = allProjects, now = new Date().toISOString() } = {}) {
  return (orbit ?? [])
    .map((label) => {
      const field = fieldOf(label, projects);
      const used = field ? projects.filter((p) => p.filters[field]?.includes(label)) : [];
      const points = used.reduce((sum, p) => sum + projectPoints(p, now), 0);
      return {
        label,
        short: SHORT[label] ?? label,
        kind: field ?? null,
        count: used.length,
        href: used.length ? workHref({ [field]: [label] }) : null,
        closeness: closeness(points),
      };
    })
    .sort((a, b) => b.closeness - a.closeness);
}

// Build warnings: an orbit that is too full, and projects whose filter tags and
// stack list disagree about a tool or an orbit item.
export function orbitWarnings({ orbit = technicalStack.orbit, projects = allProjects } = {}) {
  const warnings = [];
  if ((orbit?.length ?? 0) > ORBIT_LIMIT) warnings.push(`Homepage: the orbit has ${orbit.length} items (recommended: ${ORBIT_LIMIT} or fewer).`);

  // name -> the filter field it belongs to
  const known = new Map();
  for (const name of orbit ?? []) {
    const field = fieldOf(name, projects);
    if (field) known.set(name, field);
  }
  for (const project of projects) for (const name of project.filters.tool ?? []) known.set(name, "tool");

  for (const project of projects) {
    const stack = [...(project.stack?.visible ?? []), ...(project.stack?.hidden ?? [])];
    // An orbit item no project is tagged with has no field yet, but a stack that lists it should tag it.
    for (const name of orbit ?? []) {
      if (!known.has(name) && stack.includes(name)) warnings.push(`Projects: "${project.slug}" lists "${name}" in its stack without a filter tag.`);
    }
    for (const [name, field] of known) {
      const tagged = project.filters[field]?.includes(name) ?? false;
      const listed = stack.includes(name);
      if (tagged && !listed) warnings.push(`Projects: "${project.slug}" is tagged ${field} "${name}" but its stack does not list it.`);
      if (listed && !tagged) warnings.push(`Projects: "${project.slug}" lists "${name}" in its stack without the ${field} tag.`);
    }
  }
  return warnings;
}
