// Site search: turns the site's content into documents and searches them with
// MiniSearch (an inverted index with prefix and typo-tolerant matching), entirely
// in the visitor's browser. Nothing is sent anywhere.
//
// This module is plain ESM with no Vite-only imports, so `node --test` can run it
// (see search-index.test.js). The Vite-only part - gathering the Markdown files -
// lives in search-sources.js, which hands this module everything it indexes.
//
// What is indexed, and what is not
//   - Work, Writing (including the full text of each essay), personal notes, the
//     About page's sections, and the main pages.
//   - Locked content follows the same rule as the pages: an item whose lock is
//     closed contributes its TITLE ONLY (the title is all a locked item shows
//     anyway) and is marked `sealed`. None of its other text enters the index, so
//     a query cannot be used to probe words in a locked item. The index is
//     rebuilt from the visitor's current lock progress each time search opens,
//     so unlocking something mid-visit takes effect.
//   - Contact details (email, phone, social links) are never indexed.
//   - The interactive FAQ and its sealed collection are deliberately not
//     indexed, and this module must never import their data. A test enforces it.

import MiniSearch from "minisearch";
import { isContentOpen } from "./content-locks.js";
import { SECTIONS } from "../data/writing.js";
import { TAGS_BY_ID, ancestorIds } from "../data/writing-taxonomy.js";

const MIN_QUERY_LENGTH = 2;
const MAX_RESULTS = 24;

// The same split MiniSearch's default tokenizer uses, so highlighting finds the
// words the index matched.
const WORD = /[^\n\r\p{Z}\p{P}]+/gu;

// Case- and accent-insensitive: "Nagarjuna" finds "Nāgārjuna".
export const normaliseTerm = (term) => term.normalize("NFD").replace(/\p{M}+/gu, "").toLowerCase();

// Plain searchable text from Markdown. Google Docs exports park embedded images
// as huge `[image1]: <data:...>` reference lines; those, image tags, HTML tags and
// bare URLs are dropped, and links keep only their text.
export function markdownToText(markdown) {
  return String(markdown ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/^---\n[\s\S]*?\n---\n/, "")
    .replace(/^\[[^\]\n]+\]:[ \t]*<?\S+>?[ \t]*$/gm, "")
    .replace(/!\[[^\]]*\](?:\([^)]*\)|\[[^\]]*\])/g, "")
    .replace(/\[([^\]]+)\](?:\([^)]*\)|\[[^\]]*\])/g, "$1")
    .replace(/<[^>\n]+>/g, " ")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/^[ \t]{0,3}(?:#{1,6}[ \t]+|>[ \t]?|[-*+][ \t]+|\d+[.)][ \t]+)/gm, "")
    .replace(/[*_`~|\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const join = (...parts) =>
  parts
    .flat(Infinity)
    .filter((part) => typeof part === "string" && part.trim() !== "")
    .join(" ");
const dot = (...parts) => parts.filter(Boolean).join(" · ");

// A tag's searchable words: its label and original-language term, plus those of
// its ancestors, so a piece tagged "dark fantasy" is also found by "fantasy".
function tagTerms(id) {
  return [id, ...ancestorIds(id)].flatMap((tagId) => {
    const tag = TAGS_BY_ID.get(tagId);
    return tag ? [tag.label, tag.original] : [];
  });
}

const formatScore = (value, decimals = 0) => (Number.isFinite(value) ? Number(value).toFixed(decimals) : "");

// One document. `item` carries the lock (readFirst); `gates` are parent items that
// must be open too (a child role inside a locked role). A closed lock leaves the
// title and nothing else.
function makeDocument(item, progress, base, content = {}, gates = []) {
  const open = [item, ...gates].every((candidate) => isContentOpen(candidate, progress));
  if (!open) return { ...base, subtitle: "", keywords: "", summary: "", body: "", sealed: true };
  return { subtitle: "", keywords: "", summary: "", body: "", ...content, ...base, sealed: false };
}

function workDocuments({ projects = [] }, progress) {
  return projects.map((project) =>
    makeDocument(
      project,
      progress,
      { id: `work:${project.slug}`, kind: "work", title: project.title, to: `/work/${project.slug}` },
      {
        subtitle: dot(project.role, project.dateRange),
        keywords: join(Object.values(project.filters ?? {}), project.stack?.visible, project.stack?.hidden),
        summary: markdownToText(project.summary),
        body: markdownToText(join((project.caseStudy ?? []).map((block) => [block.heading, block.text]))),
      },
    ),
  );
}

function writingDocuments({ writing = [], essays = {} }, progress) {
  return writing.map((entry) =>
    makeDocument(
      entry,
      progress,
      { id: `writing:${entry.slug}`, kind: "writing", title: entry.title, to: `/writing/${entry.slug}` },
      {
        subtitle: dot(SECTIONS[entry.section]?.label, entry.type),
        keywords: join(entry.type, entry.language, entry.highlight, Object.values(entry.tags ?? {}).flat().flatMap(tagTerms)),
        summary: markdownToText(entry.summary),
        body: markdownToText(essays[entry.slug]),
      },
    ),
  );
}

// Notes have no page of their own: they sit on /writing, each with a #note-<id> anchor.
function noteDocuments({ notes = [] }, progress) {
  return notes.map((note) =>
    makeDocument(
      note,
      progress,
      { id: `note:${note.id}`, kind: "note", title: note.title, to: `/writing#note-${note.id}` },
      { subtitle: note.dateLabel ?? note.date ?? "", body: markdownToText(note.body) },
    ),
  );
}

// About-page sections. `about` is { overview, education, certifications, testScores,
// technicalStack, experience, awards }. Contact details are not part of it.
function aboutDocuments({ about = {} }, progress) {
  const { overview, education = [], certifications = [], testScores = [], technicalStack, experience = [], awards = [] } = about;
  const docs = [];

  if (overview) {
    docs.push(
      makeDocument(
        {},
        progress,
        { id: "about:overview", kind: "about", title: "About", to: "/about" },
        {
          subtitle: overview.roleSummary ?? "",
          keywords: join(overview.coreDomains, (overview.languages ?? []).map((l) => [l.name, l.level])),
          summary: markdownToText(overview.bioParagraphs?.[0]),
          body: markdownToText(join(overview.bioParagraphs?.slice(1))),
        },
      ),
    );
  }

  education.forEach((item, i) => {
    docs.push(
      makeDocument(
        item,
        progress,
        { id: `about:education-${i}`, kind: "about", title: item.institution, to: "/about#education" },
        {
          subtitle: dot(item.degree, item.dateLabel),
          keywords: join(item.degree, item.dateLabel, item.graduation),
          summary: markdownToText(item.description),
          body: markdownToText(join(item.bullets)),
        },
      ),
    );
  });

  // Certifications are drawn inside the Technical stack section.
  certifications.forEach((item, i) => {
    docs.push(
      makeDocument(
        item,
        progress,
        { id: `about:certification-${i}`, kind: "about", title: item.title, to: "/about#stack" },
        { subtitle: dot(item.issuer, item.date), keywords: join(item.issuer, item.date, "certification") },
      ),
    );
  });

  testScores.forEach((item, i) => {
    docs.push(
      makeDocument(
        item,
        progress,
        { id: `about:test-${i}`, kind: "about", title: item.name, to: "/about#test-scores" },
        {
          subtitle: dot(`${formatScore(item.value, item.decimals)} / ${item.max}`, item.date),
          keywords: join(item.fullName, item.date, "test score"),
          body: join((item.sections ?? []).map((s) => `${s.label} ${formatScore(s.value, s.decimals)}`)),
        },
      ),
    );
  });

  if (technicalStack) {
    docs.push(
      makeDocument(
        {},
        progress,
        { id: "about:stack", kind: "about", title: "Technical stack", to: "/about#stack" },
        {
          subtitle: "Used daily, and worked with",
          keywords: "tools languages frameworks skills",
          body: join(technicalStack.daily, technicalStack.workedWith),
        },
      ),
    );
  }

  experience.forEach((role, i) => {
    const content = (r) => ({ subtitle: dot(r.org, r.dateRange), keywords: join(r.org, r.dateRange), body: markdownToText(join(r.bullets)) });
    docs.push(makeDocument(role, progress, { id: `about:role-${i}`, kind: "about", title: role.title, to: "/about#experience" }, content(role)));
    (role.children ?? []).forEach((child, j) => {
      docs.push(makeDocument(child, progress, { id: `about:role-${i}-${j}`, kind: "about", title: child.title, to: "/about#experience" }, content(child), [role]));
    });
  });

  awards.forEach((item, i) => {
    docs.push(
      makeDocument(
        item,
        progress,
        { id: `about:award-${i}`, kind: "about", title: item.title, to: "/about#awards" },
        { subtitle: dot(item.date, item.issuer), keywords: join(item.issuer, item.date, "award competition"), summary: markdownToText(item.detail) },
      ),
    );
  });

  return docs;
}

// The site's own pages. Titles and a few descriptive words only.
const PAGES = [
  { id: "home", title: "Home", to: "/", keywords: "portfolio featured projects featured writing" },
  { id: "work", title: "Work", to: "/work", keywords: "projects case studies filters flagship" },
  { id: "writing", title: "Writing", to: "/writing", keywords: "essays stories poems personal notes filters tags" },
  { id: "about", title: "About & Credentials", to: "/about", keywords: "education test scores experience awards certifications technical stack languages" },
  { id: "contact", title: "Contact", to: "/contact", keywords: "email message form social links get in touch" },
  { id: "cv", title: "Printable CV", to: "/print", keywords: "curriculum vitae resume pdf print" },
];

function pageDocuments() {
  return PAGES.map((page) => ({
    id: `page:${page.id}`,
    kind: "page",
    title: page.title,
    to: page.to,
    subtitle: "Page",
    keywords: page.keywords,
    summary: "",
    body: "",
    sealed: false,
  }));
}

export function buildDocuments(sources, progress) {
  return [
    ...workDocuments(sources, progress),
    ...writingDocuments(sources, progress),
    ...noteDocuments(sources, progress),
    ...aboutDocuments(sources, progress),
    ...pageDocuments(),
  ];
}

// Splits `text` into [{ text, hit }] pieces, marking the words the index matched.
// `terms` is a Set of normalised index terms (a result's `terms`).
export function segmentsFor(text, terms) {
  const out = [];
  let last = 0;
  for (const match of String(text ?? "").matchAll(WORD)) {
    if (!terms.has(normaliseTerm(match[0]))) continue;
    if (match.index > last) out.push({ text: text.slice(last, match.index), hit: false });
    out.push({ text: match[0], hit: true });
    last = match.index + match[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), hit: false });
  return out;
}

// A short passage around the first matched word, or null when `text` has none.
export function excerptFor(text, terms, radius = 80) {
  if (!text) return null;
  for (const match of text.matchAll(WORD)) {
    if (!terms.has(normaliseTerm(match[0]))) continue;
    const wordEnd = match.index + match[0].length;
    let start = Math.max(0, match.index - radius);
    let end = Math.min(text.length, wordEnd + radius);
    if (start > 0) {
      const space = text.indexOf(" ", start);
      if (space !== -1 && space < match.index) start = space + 1;
    }
    if (end < text.length) {
      const space = text.lastIndexOf(" ", end);
      if (space > wordEnd) end = space;
    }
    return [
      ...(start > 0 ? [{ text: "… ", hit: false }] : []),
      ...segmentsFor(text.slice(start, end), terms),
      ...(end < text.length ? [{ text: " …", hit: false }] : []),
    ];
  }
  return null;
}

// Builds the index for the visitor's current lock progress.
export function createSearch(sources, progress) {
  const documents = buildDocuments(sources, progress);
  const byId = new Map(documents.map((doc) => [doc.id, doc]));
  const engine = new MiniSearch({
    fields: ["title", "keywords", "summary", "body"],
    processTerm: (term) => normaliseTerm(term) || null,
  });
  engine.addAll(documents);

  return {
    documents,
    size: documents.length,
    search(query) {
      const text = String(query ?? "").trim();
      if ([...text].length < MIN_QUERY_LENGTH) return [];
      const hits = engine.search(text, {
        prefix: (term) => term.length >= 2,
        fuzzy: (term) => (term.length >= 5 ? 0.2 : false),
        boost: { title: 5, keywords: 3, summary: 2, body: 1 },
        combineWith: "AND",
      });
      return hits.slice(0, MAX_RESULTS).map((hit) => {
        const doc = byId.get(hit.id);
        const terms = new Set(hit.terms);
        const excerpt = doc.sealed ? null : excerptFor(doc.summary, terms) ?? excerptFor(doc.body, terms);
        return {
          id: doc.id,
          kind: doc.kind,
          to: doc.to,
          sealed: doc.sealed,
          subtitle: doc.subtitle,
          title: segmentsFor(doc.title, terms),
          excerpt,
          score: hit.score,
        };
      });
    },
  };
}
