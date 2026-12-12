// Run with `npm test`. Covers the lock logic in lib/content-locks.js and
// checks that every lock in data/past-reverie.js points at something real.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { PAST_REVERIE } from "../data/past-reverie.js";
import { LOCK_SITES } from "../data/lock-sites.js";
import { projects } from "../data/projects.js";
import { writing } from "../data/writing.js";
import {
  emptyLockProgress,
  findContentLockProblems,
  findSiteProblems,
  isContentOpen,
  markRequirementDone,
  missingRequirements,
  requirementsOf,
} from "./content-locks.js";

const locked = {
  id: "ripple-x",
  readFirst: {
    questions: ["ripple-a"],
    writings: ["some-writing"],
    work: ["some-project"],
    about: ["about"],
    sites: ["some-site"],
  },
};

function validateQuestionLocks(items, available = {}) {
  const availableIds = {
    writing: available.writingIds,
    work: available.workIds,
    about: available.aboutIds,
    site: available.siteIds,
  };
  if (available.publicQuestionIds) {
    availableIds.question = new Set([...available.publicQuestionIds, ...items.map(({ id }) => id)]);
  }
  return findContentLockProblems(items.map((item) => ({ ...item, kind: "question" })), availableIds);
}

describe("lock logic", () => {
  it("opens content with no lock, or an empty one", () => {
    assert.equal(isContentOpen({ id: "a" }, emptyLockProgress()), true);
    assert.equal(isContentOpen({ id: "a", readFirst: {} }, emptyLockProgress()), true);
    assert.equal(isContentOpen({ id: "a", readFirst: { questions: [], writings: [], work: [], about: [], sites: [] } }, emptyLockProgress()), true);
  });

  it("lists requirements in the order question, writing, work, about, site", () => {
    assert.deepEqual(requirementsOf(locked), [
      { kind: "question", id: "ripple-a" },
      { kind: "writing", id: "some-writing" },
      { kind: "work", id: "some-project" },
      { kind: "about", id: "about" },
      { kind: "site", id: "some-site" },
    ]);
  });

  it("needs every requirement, and only opens once all are done", () => {
    let progress = emptyLockProgress();
    assert.equal(isContentOpen(locked, progress), false);
    progress = markRequirementDone(progress, "question", "ripple-a");
    progress = markRequirementDone(progress, "writing", "some-writing");
    progress = markRequirementDone(progress, "work", "some-project");
    progress = markRequirementDone(progress, "about", "about");
    assert.equal(isContentOpen(locked, progress), false);
    assert.deepEqual(missingRequirements(locked, progress), [{ kind: "site", id: "some-site" }]);
    progress = markRequirementDone(progress, "site", "some-site");
    assert.equal(isContentOpen(locked, progress), true);
  });

  it("keeps kinds apart: a writing slug never satisfies a question id", () => {
    const progress = markRequirementDone(emptyLockProgress(), "writing", "ripple-a");
    assert.equal(isContentOpen({ id: "b", readFirst: { questions: ["ripple-a"] } }, progress), false);
  });

  it("markRequirementDone leaves progress untouched when nothing changes, and never mutates", () => {
    const before = emptyLockProgress();
    const after = markRequirementDone(before, "writing", "some-writing");
    assert.equal(before.writing.size, 0);
    assert.equal(after.writing.has("some-writing"), true);
    assert.equal(markRequirementDone(after, "writing", "some-writing"), after);
    assert.equal(markRequirementDone(after, "bogus", "x"), after);
  });
});

describe("question content lock validation", () => {
  const ok = {
    writingIds: new Set(["some-writing"]),
    workIds: new Set(["some-project"]),
    aboutIds: new Set(["about"]),
    siteIds: new Set(["some-site"]),
  };

  it("accepts a valid lock", () => {
    assert.deepEqual(validateQuestionLocks([{ id: "ripple-a" }, locked], ok), []);
  });

  it("rejects unknown writing, work, sites and field names", () => {
    const problems = validateQuestionLocks([
      { id: "r", readFirst: { writings: ["nope"], work: ["nope"], sites: ["nope"], essay: ["typo"] } },
    ], ok);
    assert.equal(problems.length, 4);
  });

  it("rejects self-reference, duplicates and non-arrays", () => {
    assert.match(validateQuestionLocks([{ id: "r", readFirst: { questions: ["r"] } }], ok).join(" "), /cycle/);
    assert.equal(validateQuestionLocks([{ id: "r", readFirst: { writings: ["some-writing", "some-writing"] } }], ok).length, 1);
    assert.equal(validateQuestionLocks([{ id: "r", readFirst: { writings: "some-writing" } }], ok).length, 1);
    assert.equal(validateQuestionLocks([{ id: "r", readFirst: { questions: { id: "r" } } }], ok).length, 1);
  });

  it("rejects cycles between ripples", () => {
    const problems = validateQuestionLocks([
      { id: "a", readFirst: { questions: ["b"] } },
      { id: "b", readFirst: { questions: ["a"] } },
    ], ok);
    assert.equal(problems.length > 0, true);
    assert.match(problems.join(" "), /cycle/);
  });

  it("checks non-ripple question ids only when public ids are supplied", () => {
    const list = [{ id: "r", readFirst: { questions: ["about-focus"] } }];
    assert.deepEqual(validateQuestionLocks(list, ok), []);
    assert.equal(validateQuestionLocks(list, { ...ok, publicQuestionIds: new Set(["about-study"]) }).length, 1);
    assert.deepEqual(validateQuestionLocks(list, { ...ok, publicQuestionIds: new Set(["about-focus"]) }), []);
  });
});

describe("findSiteProblems", () => {
  it("accepts https sites and rejects the rest", () => {
    assert.deepEqual(findSiteProblems({ "some-site": { label: "Some site", href: "https://example.org/a" } }), []);
    assert.equal(findSiteProblems({ "some-site": { label: "Some site", href: "http://example.org" } }).length, 1);
    assert.equal(findSiteProblems({ "Bad Id": { label: "", href: "https://example.org" } }).length, 2);
  });
});

describe("Ripple locks in the real data", () => {
  it("points every lock at a ripple, public question, writing, work, about page or site that exists", () => {
    const publicSource = readFileSync(new URL("../data/companion.js", import.meta.url), "utf8");
    const publicIds = new Set([...publicSource.matchAll(/\bid:\s*"([^"]+)"/g)].map((m) => m[1]));
    const problems = validateQuestionLocks(PAST_REVERIE.ripples, {
      writingIds: new Set(writing.map((w) => w.slug)),
      workIds: new Set([...projects.map((project) => project.slug), "work"]),
      aboutIds: new Set(["about"]),
      siteIds: new Set(Object.keys(LOCK_SITES)),
      publicQuestionIds: publicIds,
    });
    assert.deepEqual(problems, []);
  });

  it("can open every ripple once everything it asks for is done", () => {
    let progress = emptyLockProgress();
    for (const ripple of PAST_REVERIE.ripples) {
      for (const { kind, id } of requirementsOf(ripple)) progress = markRequirementDone(progress, kind, id);
    }
    for (const ripple of PAST_REVERIE.ripples) assert.equal(isContentOpen(ripple, progress), true);
  });
});

describe("global content lock validation", () => {
  it("rejects circular locks across writing and work items", () => {
    const problems = findContentLockProblems([
      { kind: "writing", id: "writing-a", readFirst: { work: ["project-b"] } },
      { kind: "work", id: "project-b", readFirst: { writings: ["writing-a"] } },
    ], {
      writing: new Set(["writing-a"]),
      work: new Set(["project-b", "work"]),
    });
    assert.match(problems.join(" "), /cycle/);
  });

  it("requires stable ids for locked About records and validates all requirement types", () => {
    const problems = findContentLockProblems([
      { kind: "about-item", readFirst: { writings: ["missing"] } },
    ], { writing: new Set(["known"]) });
    assert.match(problems.join(" "), /locked content needs a kind and id/);
    assert.match(problems.join(" "), /writing "missing" does not exist/);
  });

  it("reports malformed global requirement lists without throwing", () => {
    const problems = findContentLockProblems([
      { kind: "writing", id: "writing-a", readFirst: { work: "project-b" } },
    ], { work: new Set(["project-b"]) });
    assert.match(problems.join(" "), /readFirst\.work must be an array/);
  });
});
