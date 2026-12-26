import assert from "node:assert/strict";
import { test } from "node:test";
import { FACETS, ancestorIds } from "../data/writing-taxonomy.js";
import { entryMeta, writing } from "../data/writing.js";
import { buildTagTree, countFor, EMPTY_SELECTION, filterIdsInFacet, matches, orderedNodes, usedFilterTree } from "./writing-filter.js";

const facet = (key) => FACETS.find((f) => f.key === key);
const story = writing.find((w) => w.slug === "example-short-story");
const select = (key, ...ids) => ({ ...EMPTY_SELECTION, [key]: ids });

test("a tag answers to its ancestors as well as itself", () => {
  assert.deepEqual(ancestorIds("dark-fantasy"), ["fantasy", "speculative-fiction"]);
  assert.deepEqual(ancestorIds("speculative-fiction"), []);
  assert.ok(filterIdsInFacet(story, facet("genre")).includes("fantasy"));
  assert.ok(filterIdsInFacet(story, facet("genre")).includes("speculative-fiction"));
});

test("choosing a main genre matches entries filed under any of its subgenres", () => {
  assert.equal(matches(story, select("genre", "speculative-fiction")), true);
  assert.equal(matches(story, select("genre", "fantasy")), true);
  assert.equal(matches(story, select("genre", "horror")), false);
  assert.equal(matches(story, select("genre", "cosmic-horror")), false);
});

test("counts roll up to the main genre", () => {
  assert.equal(countFor(facet("genre"), "fantasy", EMPTY_SELECTION), 1);
  assert.equal(countFor(facet("genre"), "horror", EMPTY_SELECTION), 0);
});

test("a lone root is left out of the filter and its main genres lead", () => {
  const genre = usedFilterTree(["creative"]).find((f) => f.key === "genre");
  const top = genre.groups[0].tree;
  assert.deepEqual(top.map((n) => n.tag.id), ["fantasy"]);
  assert.deepEqual(top.find((n) => n.tag.id === "fantasy").children.map((n) => n.tag.id), []);
});

test("a second kind of fiction in use brings the root level back", () => {
  const tags = [
    { id: "a", label: "A" },
    { id: "a1", label: "A1", parent: "a" },
    { id: "b", label: "B" },
  ];
  assert.deepEqual(buildTagTree(tags).map((n) => n.tag.id), ["a", "b"]);
  assert.deepEqual(buildTagTree(tags.slice(0, 2)).map((n) => n.tag.id), ["a1"]);
});

test("flat facets are unchanged", () => {
  const subject = usedFilterTree(["academic"]).find((f) => f.key === "subject");
  assert.ok(subject.groups[0].tree.every((n) => n.children.length === 0));
  assert.equal(subject.groups[0].tree.length, subject.groups[0].tags.length);
});

test("only ongoing pieces carry a status label", () => {
  assert.equal(entryMeta(story)[0], "Ongoing");
  const finished = writing.find((w) => w.status === "finished");
  assert.ok(!entryMeta(finished).includes("Finished"));
  assert.ok(!entryMeta({ ...finished, status: null }).includes("Finished"));
});

test("writing subtype labels appear without changing the existing sections", () => {
  const research = writing.find((w) => w.slug === "example-academic-essay");
  assert.equal(research.section, "academic");
  assert.equal(research.type, "Essay");
  assert.ok(entryMeta(research).includes("Essay"));
  assert.equal(story.type, "Short story");
  assert.ok(entryMeta(story).includes("Short story"));
});

// A made-up facet, so these tests do not depend on which tags the taxonomy has.
const sample = (tags) => ({ key: "sample", groups: [{ key: "sample", tags, tree: buildTagTree(tags) }] });
const entriesWith = (id, n) => Array.from({ length: n }, () => ({ tags: { sample: [id] } }));

test("flat facets list the most used tags first", () => {
  const facet = sample([{ id: "rare", label: "Rare" }, { id: "common", label: "Common" }]);
  const fifty = [...entriesWith("rare", 10), ...entriesWith("common", 40)];
  assert.deepEqual(orderedNodes(facet, fifty).map((n) => n.tag.id), ["common", "rare"]);
  assert.equal(countFor(facet, "common", EMPTY_SELECTION, fifty), 40);
});

test("a hierarchical facet keeps the taxonomy order however often a tag is used", () => {
  const facet = sample([
    { id: "a", label: "A" },
    { id: "a1", label: "A1", parent: "a" },
    { id: "b", label: "B" },
  ]);
  const fifty = [...entriesWith("a1", 1), ...entriesWith("b", 49)];
  assert.deepEqual(orderedNodes(facet, fifty).map((n) => n.tag.id), ["a", "b"]);
});
