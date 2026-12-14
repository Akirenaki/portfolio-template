import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { projects } from "../data/projects.js";
import { writing } from "../data/writing.js";
import { profile } from "../data/profile.js";
import { awards, certifications, technicalStack, testScores } from "../data/awards.js";
import { experience } from "../data/experience.js";
import { PAST_REVERIE } from "../data/past-reverie.js";
import { emptyLockProgress, markRequirementDone, requirementsOf } from "./content-locks.js";
import { parseNoteFrontmatter } from "./note-frontmatter.js";
import { sourceFile } from "./writing-source.js";
import { buildDocuments, createSearch, excerptFor, markdownToText, normaliseTerm, segmentsFor } from "./search-index.js";

// The real content, gathered from disk the way search-sources.js gathers it in the
// browser. Every check below derives its examples from this data, so the same tests
// pass on the template's placeholder content.
const root = new URL("../../", import.meta.url);
const read = (relative) => readFileSync(new URL(relative, root), "utf8");

const essays = Object.fromEntries(
  writing.filter((entry) => existsSync(new URL(sourceFile(entry), root))).map((entry) => [entry.slug, read(sourceFile(entry))]),
);

const notesDirectory = new URL("src/writing/personal-notes/", root);
const notes = existsSync(notesDirectory)
  ? readdirSync(notesDirectory)
      .filter((file) => file.endsWith(".md"))
      .map((file) => {
        const note = parseNoteFrontmatter(read(`src/writing/personal-notes/${file}`), file);
        return { id: file.replace(/\.md$/, ""), ...note, dateLabel: note.date };
      })
  : [];

const sources = {
  projects,
  writing,
  essays,
  notes,
  about: {
    overview: { roleSummary: profile.roleSummary, coreDomains: profile.coreDomains, bioParagraphs: profile.bioParagraphs, languages: profile.languages },
    education: profile.education,
    certifications,
    testScores,
    technicalStack,
    experience,
    awards,
  },
};

// Progress in which every lock on the real content is open.
function everythingOpen() {
  const items = [
    ...projects,
    ...writing,
    ...notes,
    ...profile.education,
    ...certifications,
    ...awards,
    ...experience.flatMap((role) => [role, ...(role.children ?? [])]),
  ];
  let progress = emptyLockProgress();
  for (const item of items) for (const { kind, id } of requirementsOf(item)) progress = markRequirementDone(progress, kind, id);
  return progress;
}

const kindOf = (docs, kind) => docs.filter((doc) => doc.kind === kind);

test("every project, writing entry and note is indexed and links to its own page", () => {
  const docs = buildDocuments(sources, everythingOpen());
  assert.deepEqual(kindOf(docs, "work").map((d) => d.to), projects.map((p) => `/work/${p.slug}`));
  assert.deepEqual(kindOf(docs, "writing").map((d) => d.to), writing.map((w) => `/writing/${w.slug}`));
  assert.deepEqual(kindOf(docs, "note").map((d) => d.to), notes.map((n) => `/writing#note-${n.id}`));
  assert.equal(new Set(docs.map((d) => d.id)).size, docs.length, "document ids are unique");
  assert.ok(docs.every((d) => d.to.startsWith("/")));
});

test("About sections are indexed and link to their anchors", () => {
  const docs = buildDocuments(sources, everythingOpen());
  const about = kindOf(docs, "about");
  assert.ok(about.some((d) => d.to === "/about#education" && d.title === profile.education[0].institution));
  assert.ok(about.some((d) => d.to === "/about#test-scores" && d.title === testScores[0].name));
  assert.ok(about.some((d) => d.to === "/about#experience" && d.title === experience[0].title));
  assert.ok(about.some((d) => d.to === "/about#awards" && d.title === awards[0].title));
  assert.ok(about.some((d) => d.to === "/about#stack" && d.title === "Technical stack"));
});

test("a project is found by title, by a prefix of it, and despite a typo", () => {
  const search = createSearch(sources, everythingOpen());
  const project = projects[0];
  const ids = (query) => search.search(query).map((r) => r.id);
  assert.ok(ids(project.title).includes(`work:${project.slug}`));
  assert.ok(ids(project.title.slice(0, 4)).includes(`work:${project.slug}`));
  const word = project.title.split(/\s+/).find((w) => w.length >= 6);
  if (word) {
    const typo = word.slice(0, 3) + word.slice(4);
    assert.ok(ids(typo).includes(`work:${project.slug}`), `"${typo}" should still find "${project.title}"`);
  }
});

test("a project is found by its stack and filter tags", () => {
  const search = createSearch(sources, everythingOpen());
  const project = projects.find((p) => p.stack?.visible?.length);
  const term = project.stack.visible[0];
  assert.ok(search.search(term).some((r) => r.id === `work:${project.slug}`));
});

test("essay text is searchable, with an excerpt that highlights the match", () => {
  const search = createSearch(sources, everythingOpen());
  const entry = writing.find((w) => essays[w.slug]);
  assert.ok(entry, "needs at least one essay with Markdown text");
  const doc = buildDocuments(sources, everythingOpen()).find((d) => d.id === `writing:${entry.slug}`);
  const known = new Set(normaliseTerm(`${doc.title} ${doc.keywords} ${doc.summary}`).split(/[^\p{L}\p{N}]+/u));
  const word = doc.body.split(/[^\p{L}\p{N}]+/u).find((w) => w.length >= 9 && !known.has(normaliseTerm(w)));
  assert.ok(word, "needs a distinctive long word in the essay body");
  const hit = search.search(word).find((r) => r.id === doc.id);
  assert.ok(hit, `"${word}" should find the essay`);
  assert.ok(hit.excerpt?.some((part) => part.hit && normaliseTerm(part.text) === normaliseTerm(word)));
});

test("matching ignores case and accents", () => {
  assert.equal(normaliseTerm("Nāgārjuna"), "nagarjuna");
  const search = createSearch(
    { notes: [{ id: "n", title: "Notes on Nāgārjuna", date: "2026-01-01", body: "Madhyamaka and emptiness." }] },
    emptyLockProgress(),
  );
  assert.equal(search.search("NAGARJUNA").length, 1);
  assert.equal(search.search("madhyamaka").length, 1);
});

test("a locked item is found by title only, and is sealed", () => {
  const locked = { slug: "locked-one", title: "Locked Project", role: "Lead", dateRange: "2026", summary: "A secret summary.", filters: { domain: ["Hidden"] }, stack: { visible: ["Wormhole"] }, caseStudy: [{ heading: "Zebracrossing", text: "Unique zebracrossing text." }], readFirst: { writings: ["gate"] } };
  const closed = createSearch({ projects: [locked] }, emptyLockProgress());

  const byTitle = closed.search("Locked Project");
  assert.equal(byTitle.length, 1);
  assert.equal(byTitle[0].sealed, true);
  assert.equal(byTitle[0].excerpt, null);
  assert.equal(byTitle[0].subtitle, "");

  for (const probe of ["zebracrossing", "secret summary", "Wormhole", "Hidden"]) {
    assert.equal(closed.search(probe).length, 0, `"${probe}" must not reveal a locked project`);
  }
  const doc = closed.documents.find((d) => d.id === "work:locked-one");
  assert.deepEqual([doc.keywords, doc.summary, doc.body], ["", "", ""]);
  assert.ok(!JSON.stringify(closed.documents).includes("zebracrossing"));

  const open = createSearch({ projects: [locked] }, markRequirementDone(emptyLockProgress(), "writing", "gate"));
  const opened = open.search("zebracrossing");
  assert.equal(opened.length, 1);
  assert.equal(opened[0].sealed, false);
});

test("a child role is sealed while its parent role is locked", () => {
  const role = { title: "Parent Role", org: "Org", dateRange: "2026", bullets: ["Parent bullet"], readFirst: { about: ["about"] }, children: [{ title: "Child Role", org: "Org", dateRange: "2026", bullets: ["Child bulletword"] }] };
  const search = createSearch({ about: { experience: [role] } }, emptyLockProgress());
  const child = search.search("Child Role");
  assert.equal(child.length, 1);
  assert.equal(child[0].sealed, true);
  assert.equal(search.search("bulletword").length, 0);
});

test("the FAQ and its sealed collection are never imported by search", () => {
  const files = ["src/lib/search-index.js", "src/lib/search-sources.js", "src/lib/search-kinds.js", "src/components/SearchDialog.jsx"];
  for (const file of files) {
    assert.doesNotMatch(read(file), /past-reverie|companion|ripple/i, `${file} must not reference the FAQ or its sealed collection`);
  }
});

test("nothing from the sealed collection is in the index, even with every lock open", () => {
  const json = JSON.stringify(buildDocuments(sources, everythingOpen())).toLowerCase();
  assert.ok(Array.isArray(PAST_REVERIE.ripples));
  for (const ripple of PAST_REVERIE.ripples) {
    assert.ok(!json.includes(ripple.id.toLowerCase()), `${ripple.id} must not be indexed`);
    assert.ok(!json.includes(String(ripple.question).toLowerCase()), `the question of ${ripple.id} must not be indexed`);
  }
});

test("contact details are never indexed", () => {
  const json = JSON.stringify(buildDocuments(sources, everythingOpen())).toLowerCase();
  for (const value of Object.values(profile.contact ?? {})) {
    if (typeof value === "string" && /[a-z0-9]{4,}/i.test(value)) {
      assert.ok(!json.includes(value.toLowerCase()), `contact value "${value}" must not be indexed`);
    }
  }
});

test("markdownToText drops embedded images, tags, URLs and markup but keeps link text", () => {
  const raw = [
    "---\ntitle: x\n---",
    "# A heading",
    "Some **bold** text with a [link](https://example.com/page) and a bare https://example.org/path url.",
    "![alt][image1] <b>inline</b> html",
    "> quoted line",
    "- list item",
    "",
    "[image1]: <data:image/png;base64,AAAABBBBCCCC>",
  ].join("\n");
  const text = markdownToText(raw);
  assert.equal(text, "A heading Some bold text with a link and a bare url. inline html quoted line list item");
  assert.ok(!text.includes("base64"));
});

test("segmentsFor and excerptFor mark the matched words", () => {
  const terms = new Set(["gravity"]);
  assert.deepEqual(segmentsFor("Gravity bends light", terms), [
    { text: "Gravity", hit: true },
    { text: " bends light", hit: false },
  ]);
  const long = `${"word ".repeat(60)}gravity ${"more ".repeat(60)}`.trim();
  const excerpt = excerptFor(long, terms, 20);
  assert.equal(excerpt[0].text, "… ");
  assert.equal(excerpt.at(-1).text, " …");
  assert.deepEqual(excerpt.filter((part) => part.hit), [{ text: "gravity", hit: true }]);
  assert.equal(excerptFor("nothing here", terms), null);
});

test("short queries return nothing", () => {
  const search = createSearch(sources, everythingOpen());
  assert.deepEqual(search.search(""), []);
  assert.deepEqual(search.search("a"), []);
});
