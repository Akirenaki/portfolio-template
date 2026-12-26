import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { experience } from "../data/experience.js";
import { featuredWarnings, motifWarnings, onHome, parseDateRange, timeline } from "./homepage.js";

const now = new Date("2026-12-23T00:00:00Z");

describe("homepage", () => {
  it("warns only above three featured items", () => {
    assert.deepEqual(featuredWarnings({ awards: [1, 2, 3] }), []);
    assert.equal(featuredWarnings({ awards: [1, 2, 3, 4] }).length, 1);
  });
  it("warns about an unknown motif, not a missing one", () => {
    const list = [{ slug: "a" }, { slug: "b", homepageMotif: "orbit" }, { slug: "c", homepageMotif: "other" }];
    assert.equal(motifWarnings(list, ["orbit"]).length, 1);
  });
  it("follows featured, and inCV only when featured is absent", () => {
    const items = [
      { id: 1, featured: true, inCV: false },
      { id: 2, featured: false, inCV: true },
      { id: 3, inCV: true },
      { id: 4, inCV: false },
    ];
    assert.deepEqual(onHome(items).map((item) => item.id), [1, 3]);
  });
  it("reads short and long month names and Present", () => {
    assert.deepEqual(parseDateRange("January 2025 - Jun 2025", now), { start: 2025, end: 2025.5 });
    assert.equal(parseDateRange("Jul 2026 - Present", now).end, 2027);
    assert.throws(() => parseDateRange("2026", now));
  });
  it("can read every experience date", () => {
    assert.doesNotThrow(() => timeline(experience, now));
  });
  it("extends the axis each year", () => {
    const roles = [{ dateRange: "Jul 2024 - Present" }];
    assert.deepEqual(timeline(roles, now).years, [2024, 2025, 2026]);
    assert.deepEqual(timeline(roles, new Date("2027-01-02T00:00:00Z")).years, [2024, 2025, 2026, 2027]);
  });
});
