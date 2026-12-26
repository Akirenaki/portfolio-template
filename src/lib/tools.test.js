import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { technicalStack } from "../data/awards.js";
import { projects } from "../data/projects.js";
import { ORBIT_RINGS, orbitRings, orbitWarnings, toolSlug, workHref } from "./tools.js";
import { GROUPS } from "./work-filter.js";

const fake = (slug, filters, stack = []) => ({ slug, filters: { framework: [], language: [], tool: [], ...filters }, stack: { visible: stack, hidden: [] } });

describe("toolSlug", () => {
  it("is URL-safe and keeps symbol names apart", () => {
    assert.deepEqual(["C", "C++", "C#", "F#", ".NET", "Next.js", "AI & Machine Learning"].map(toolSlug), ["c", "c-plus-plus", "c-sharp", "f-sharp", "dot-net", "next-js", "ai-and-machine-learning"]);
  });
  it("is stable when applied twice", () => {
    for (const label of ["C++", "Three.js", "OpenEarth"]) assert.equal(toolSlug(toolSlug(label)), toolSlug(label));
  });
  it("gives every label in the real data its own slug", () => {
    const labels = new Set([
      ...GROUPS.flatMap((g) => g.fixed ?? projects.flatMap(g.values)),
      ...Object.values(technicalStack.orbit).flat(),
      ...projects.flatMap((p) => [...p.stack.visible, ...p.stack.hidden]),
    ]);
    const slugs = [...labels].map(toolSlug);
    assert.equal(new Set(slugs).size, labels.size);
    for (const slug of slugs) assert.match(slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
});

describe("workHref", () => {
  it("builds filtered addresses in a fixed order", () => {
    assert.equal(workHref({ framework: ["react"] }), "/work?framework=react");
    assert.equal(workHref({ language: ["SQL"], framework: "React" }), "/work?framework=react&language=sql");
    assert.equal(workHref({ language: ["C++"], unknown: ["x"] }), "/work?language=c-plus-plus");
    assert.equal(workHref(), "/work");
  });
});

describe("filter names", () => {
  it("each belong to exactly one of framework, language and tool", () => {
    const fields = new Map();
    for (const project of projects) {
      for (const field of ["framework", "language", "tool"]) {
        assert.ok(Array.isArray(project.filters[field]), `${project.slug} needs filters.${field}`);
        for (const name of project.filters[field]) fields.set(name.toLowerCase(), (fields.get(name.toLowerCase()) ?? new Set()).add(field));
      }
    }
    for (const { ring, field } of ORBIT_RINGS) {
      for (const name of technicalStack.orbit[ring]) fields.set(name.toLowerCase(), (fields.get(name.toLowerCase()) ?? new Set()).add(field));
    }
    for (const [name, set] of fields) assert.equal(set.size, 1, `"${name}" is in ${[...set].join(" and ")}`);
  });
  it("agree with every stack list", () => {
    assert.deepEqual(orbitWarnings(), []);
  });
});

describe("orbit", () => {
  const orbit = { languages: ["C", "C++"], frameworks: ["React"], tools: ["D3"] };
  const list = [fake("a", { language: ["C++"], framework: ["React"] }), fake("b", { framework: ["React"] })];

  it("returns the three rings with counts and matching links", () => {
    assert.deepEqual(orbitRings({ orbit, projects: list }), [
      { ring: "languages", items: [{ label: "C", count: 0, href: null }, { label: "C++", count: 1, href: "/work?language=c-plus-plus" }] },
      { ring: "frameworks", items: [{ label: "React", count: 2, href: "/work?framework=react" }] },
      { ring: "tools", items: [{ label: "D3", count: 0, href: null }] },
    ]);
  });
  it("uses the site's own list by default", () => {
    const rings = orbitRings();
    assert.deepEqual(rings.map((r) => r.ring), ["languages", "frameworks", "tools"]);
    assert.deepEqual(rings.map((r) => r.items.map((i) => i.label)), [technicalStack.orbit.languages, technicalStack.orbit.frameworks, technicalStack.orbit.tools]);
  });
  it("warns about full rings and about tags that disagree with the stack", () => {
    const full = { languages: ["1", "2", "3", "4", "5", "6"], frameworks: [], tools: [] };
    assert.equal(orbitWarnings({ orbit: full, projects: [] }).length, 1);
    const tagged = fake("tagged", { tool: ["D3"] });
    const listed = fake("listed", {}, ["D3", "React"]);
    const warnings = orbitWarnings({ orbit, projects: [tagged, listed] });
    assert.equal(warnings.length, 3);
    assert.match(warnings[0], /"tagged" is tagged tool "D3"/);
  });
});
