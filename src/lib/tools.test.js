import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { technicalStack } from "../data/awards.js";
import { projects } from "../data/projects.js";
import { orbitItems, orbitWarnings, toolSlug, workHref } from "./tools.js";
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
      ...technicalStack.orbit,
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
    for (const [name, set] of fields) assert.equal(set.size, 1, `"${name}" is in ${[...set].join(" and ")}`);
  });
  it("agree with every stack list", () => {
    assert.deepEqual(orbitWarnings(), []);
  });
});

describe("orbit", () => {
  const list = [
    { ...fake("a", { language: ["C++"], framework: ["React"] }), scale: "flagship", dateRange: "Jan 2026 - Present" },
    { ...fake("b", { framework: ["React"] }), scale: "mini", dateRange: "Jan 2025 - Jan 2025" },
  ];
  const now = "2026-12-01";

  it("returns the items closest first, with counts and matching links", () => {
    const items = orbitItems({ orbit: ["C", "C++", "React"], projects: list, now });
    assert.deepEqual(items.map((i) => [i.label, i.count, i.href]), [
      ["React", 2, "/work?framework=react"],
      ["C++", 1, "/work?language=c-plus-plus"],
      ["C", 0, null],
    ]);
    assert.ok(items[0].closeness >= items[1].closeness && items[2].closeness === 0);
  });
  it("uses the site's own list by default", () => {
    assert.deepEqual(orbitItems().map((i) => i.label).sort(), [...technicalStack.orbit].sort());
  });
  it("warns about a full orbit and about tags that disagree with the stack", () => {
    assert.equal(orbitWarnings({ orbit: Array.from({ length: 13 }, (_, i) => `${i}`), projects: [] }).length, 1);
    const tagged = fake("tagged", { tool: ["D3"] });
    const listed = fake("listed", {}, ["D3", "React"]);
    const warnings = orbitWarnings({ orbit: ["C", "React", "D3"], projects: [tagged, listed] });
    assert.equal(warnings.length, 3);
    assert.ok(warnings.some((w) => /"tagged" is tagged tool "D3"/.test(w)));
  });
});
