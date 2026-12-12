// Each piece on /writing and /writing/<slug> is generated from one entry here,
// the same way projects.js drives /work. This file is also imported by plain
// Node (react-router.config.js for the prerender list, scripts/build-sitemap.mjs
// for the sitemap), so imports from this folder need the explicit ".js" ending.
//
// ALL SITE TEXT IS ENGLISH: summaries, labels, notes. That holds even for a piece
// whose full text is in another language; `language` states the language of the
// full text and nothing else here is translated or quoted from it. The one
// exception is a title the author has chosen to keep in the piece's own language
// (the Indonesian "Tanggapan Terhadap ..." and "Cerita Tanpa Judul"). The
// documents themselves are never edited by this site.
//
// Fields
//   slug         URL segment (/writing/<slug>); unique
//   title        English title, unless the author keeps the piece's own-language title
//   section      "academic" | "creative"; each entry belongs to exactly one.
//                Genre and Theme tags are creative-only; Subject, Topic and
//                Character tags are academic-only (see writing-taxonomy.js).
//                A section with no entries is not rendered.
//   type         the form of writing within its section, e.g. "Essay", "Research"
//                or "Short story". Personal notes have their own section.
//   status       "finished" | "ongoing", or null when not yet recorded. Only
//                "ongoing" is labelled (an "Ongoing" label on cards and on the
//                entry page); a finished or unrecorded piece shows no status.
//   featured     true = also listed under "Featured writing" on Home
//   priority     optional; with `featured`, takes the large first slot on Home,
//                exactly as for projects
//   highlight    optional; one line of recognition shown on cards and the entry page
//   firstWritten first-written date as YYYY-MM or YYYY-MM-DD. Use the month
//                precision when the exact day is not known. Use the Google
//                Docs creation date when available, otherwise the first-added
//                commit. The index can be ordered by this date ("First created").
//   wordCount    integer for the body of the piece: headings included; the
//                title, tab names, the reference list and URLs in it excluded.
//                Counted from the supplied document as whitespace-separated
//                tokens containing a letter or digit (the Indonesian text for
//                an Indonesian piece). Recount after any substantial edit.
//   language     language of the full text: "English" | "Indonesian"
//   summary      English, three to five sentences, stating the actual argument
//   tags         ids from writing-taxonomy.js, filed under the group keys defined
//                there: { subject, topic, characterFictional, characterReal }.
//                Shown on the entry page, deliberately not on the index.
//   pdf          { path, lastEdited }. The downloadable PDF. path is a site path
//                under /academic-writing/ or /creative-writing/, according to the
//                entry's section. For an essay with a Markdown file, scripts/build-pdfs.mjs
//                generates that PDF at build time (nothing to commit); an entry with no
//                Markdown file needs its PDF committed under the matching public folder.
//                path may be null when the original document is offered instead. lastEdited
//                is ISO 8601 with the +07:00 (WIB) offset and tracks edits to the essay
//                text, not metadata such as its highlight. In practice this is the
//                date the file was last committed to the repository, not the moment
//                the content itself was last changed; the site says so in a tooltip.
//   docxPath     optional path to the original DOCX under public/
//
// The full text is normally src/writing/<section folder>/<slug>.md
// (src/writing/academic-writing/ or src/writing/creative-writing/, by `section`; see
// lib/writing-source.js), rendered on the entry page (see lib/essay-text.js).
// For documents with formatting that Markdown cannot preserve (cover pages, tables, page
// numbering), skip the Markdown file, commit the PDF under the matching public folder and set
// pdf.path. The entry page then embeds that PDF on devices that can show one inline, and
// shows a notice with a download button on the rest (components/DocumentBody.jsx,
// lib/pdf-embed.js). docxPath and googleDocUrl are still offered alongside as buttons.
// Markdown wordCount values are checked by scripts/check-writing.mjs.
//   otherVersions  [{ label, language, url, embedUrl?, note }]. Versions not shown
//                above (translations, alternative drafts). A version without a
//                `url` is not rendered, so a missing link never shows as a dead
//                one. embedUrl is a Google Docs "Publish to web" link; when set,
//                the live text is embedded and labelled as the current text.
//   googleDocUrl  https link to the piece as a Google Doc, or null. When set, the
//                entry page offers a link to the online copy.
//                When null the section is not rendered (no dead links).
//   sources      four or five key references, plain text. Omitted from the page
//                when empty.
//   rights       one-line notice shown on the entry page. The default matches
//                the site-wide rule in CONTENT-NOTICE.md (writing is all rights
//                reserved). Change it only if a different licence is
//                deliberately chosen for that piece.
//   readFirst    optional lock requirements: arrays named questions, writings,
//                work, about, and/or sites. See lib/content-locks.js.
//
// The writing index orders by newest `pdf.lastEdited` by default ("Content last
// edited"), or by newest `firstWritten` ("First created"), or alphabetically by
// title. Previous/next links on an entry page follow this array's order within
// each section.

import { FACETS, GROUP_KEYS, TAGS_BY_ID } from "./writing-taxonomy.js";

export const SECTIONS = {
  academic: {
    label: "Academic Writing",
    decorativeName: "Nous Temple",
    emblem: "key-of-nous",
    description: "Academic essays, research and analysis, and other academic writing.",
  },
  creative: {
    label: "Creative Writing",
    decorativeName: "Land of the Dreams",
    emblem: "halo-of-dream",
    description: "Short stories, poems, and other imaginative writing.",
  },
};
export const NOTES_SECTION = {
  key: "notes",
  label: "Personal Notes",
  decorativeName: "Eden of Blessed Insight",
  emblem: "quill-of-insight",
  description: "Insight that come to mind, which I think are worth sharing and preserving.",
};

export const STATUSES = {
  finished: "Finished",
  ongoing: "Ongoing",
};

// BCP 47 codes for schema.org's inLanguage.
export const LANGUAGE_CODES = {
  English: "en",
  Indonesian: "id",
};

export const writing = [
  {
    slug: "example-academic-essay",
    title: "An Example Academic Essay",
    section: "academic",
    type: "Essay",
    status: "finished",
    featured: true,
    priority: true,
    firstWritten: "2026-12-01",
    wordCount: 102,
    language: "English",
    summary:
      "A placeholder summary of three to five sentences. State the actual argument of the essay, not just its topic. Replace this with a summary of your own piece.",
    tags: {
      subject: ["philosophy"],
      topic: ["consciousness"],
      characterFictional: [],
      characterReal: [],
    },
    pdf: { path: "/academic-writing/example-academic-essay.pdf", lastEdited: "2026-12-01T12:00:00+07:00" },
    otherVersions: [],
    googleDocUrl: null,
    sources: ["Author, A. (2026). Title of an example source. Example Press."],
    rights: "© Your Name. All rights reserved",
  },
  {
    slug: "example-short-story",
    title: "An Example Short Story",
    section: "creative",
    type: "Short story",
    status: "ongoing",
    featured: true,
    priority: false,
    firstWritten: "2026-12",
    wordCount: 61,
    language: "English",
    summary:
      "A placeholder summary for a piece of creative writing. Describe what the story is about without giving away its ending.",
    tags: {
      genre: ["fantasy"],
      theme: ["theme-memory"],
    },
    pdf: { path: "/creative-writing/example-short-story.pdf", lastEdited: "2026-12-01T12:00:00+07:00" },
    otherVersions: [],
    googleDocUrl: null,
    sources: [],
    rights: "© Your Name. All rights reserved",
  },
];

// ---- ordering and Home, mirroring projects.js ------------------------------

export const featuredWriting = writing.filter((w) => w.featured);

export function getBigFeaturedWriting(featuredList = featuredWriting) {
  if (!featuredList || featuredList.length === 0) return null;
  const priorityEntry = featuredList.find((w) => w.priority);
  return priorityEntry || featuredList[0];
}

export function getOrderedFeaturedWriting(featuredList = featuredWriting) {
  const big = getBigFeaturedWriting(featuredList);
  if (!big) return featuredList;
  return [big, ...featuredList.filter((w) => w.slug !== big.slug)];
}

export const entriesInSection = (sectionKey) => writing.filter((w) => w.section === sectionKey);

// ---- display helpers (deterministic: same output at prerender and in the browser) ----

export const formatWordCount = (n) => `${new Intl.NumberFormat("en-GB").format(n)} words`;

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// "2026-10-17T14:30:00+07:00" -> "17 October 2026, 14:30 WIB". Parsed from the
// string rather than through Intl, so no time-zone conversion can creep in.
export function formatLastEdited(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso);
  if (!m) return iso;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}, ${m[4]}:${m[5]} WIB`;
}

export function formatFirstWritten(date) {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(date);
  if (!m) return date;
  const day = m[3] ? `${Number(m[3])} ` : "";
  return `${day}${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

// The small facts line used on cards and on the entry page. Status appears only
// while a piece is ongoing; a finished piece (or one with no recorded status) shows none.
export function entryMeta(entry) {
  return [
    entry.status === "ongoing" ? STATUSES.ongoing : null,
    entry.type,
    `First written: ${formatFirstWritten(entry.firstWritten)}`,
    `Full text: ${entry.language}`,
    formatWordCount(entry.wordCount),
  ].filter(Boolean);
}

// ---- build-time validation ------------------------------------------------
// Runs whenever this module is loaded (build, prerender list, sitemap), so a
// mistake in an entry stops the build with a message instead of shipping.

(function validateWriting() {
  const slugs = new Set();
  for (const w of writing) {
    const where = `writing.js: "${w.slug}"`;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(w.slug)) throw new Error(`${where}: slug must be lower-case kebab-case`);
    if (slugs.has(w.slug)) throw new Error(`${where}: duplicate slug`);
    slugs.add(w.slug);
    if (!SECTIONS[w.section]) throw new Error(`${where}: section must be one of ${Object.keys(SECTIONS).join(", ")}`);
    if (typeof w.type !== "string" || !w.type.trim()) throw new Error(`${where}: type is required`);
    if (w.status !== null && !STATUSES[w.status]) throw new Error(`${where}: status must be finished, ongoing or null`);
    if (!LANGUAGE_CODES[w.language]) throw new Error(`${where}: language must be one of ${Object.keys(LANGUAGE_CODES).join(", ")}`);
    if (!/^\d{4}-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?$/.test(w.firstWritten ?? "")) {
      throw new Error(`${where}: firstWritten must be YYYY-MM or YYYY-MM-DD`);
    }
    if (!Number.isInteger(w.wordCount) || w.wordCount <= 0) throw new Error(`${where}: wordCount must be a positive integer`);
    if (!w.summary?.trim()) throw new Error(`${where}: summary is required`);
    const expectedPdfPath = `/${w.section}-writing/${w.slug}.pdf`;
    if (w.pdf?.path !== null && w.pdf?.path !== expectedPdfPath) throw new Error(`${where}: pdf.path must be ${expectedPdfPath} or null`);
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+07:00$/.test(w.pdf?.lastEdited ?? "")) {
      throw new Error(`${where}: pdf.lastEdited must be ISO 8601 with the +07:00 offset`);
    }
    if (!w.pdf?.path && !w.docxPath && !w.googleDocUrl) throw new Error(`${where}: a PDF, DOCX or Google Docs copy is required`);
    const expectedDocxPath = `/${w.section}-writing/${w.slug}.docx`;
    if (w.docxPath && w.docxPath !== expectedDocxPath) {
      throw new Error(`${where}: docxPath must be ${expectedDocxPath}`);
    }
    for (const key of Object.keys(w.tags ?? {})) {
      if (!GROUP_KEYS.includes(key)) throw new Error(`${where}: unknown tag group "${key}"`);
    }
    for (const key of GROUP_KEYS) {
      for (const id of w.tags?.[key] ?? []) {
        const tag = TAGS_BY_ID.get(id);
        if (!tag) throw new Error(`${where}: tag "${id}" is not defined in writing-taxonomy.js`);
        if (tag.group !== key) throw new Error(`${where}: tag "${id}" belongs under "${tag.group}", not "${key}"`);
        const facet = FACETS.find((f) => f.key === tag.facet);
        if (!facet.categories.includes(w.section)) throw new Error(`${where}: tag "${id}" belongs to a facet unavailable to ${w.section} writing`);
      }
    }
    if (w.googleDocUrl !== null && w.googleDocUrl !== undefined && !/^https:\/\/(docs|drive)\.google\.com\//.test(w.googleDocUrl)) {
      throw new Error(`${where}: googleDocUrl must be an https://docs.google.com/ (or drive.google.com) link, or null`);
    }
    for (const v of w.otherVersions ?? []) {
      if (!v.label || !v.language || !v.note) throw new Error(`${where}: each otherVersions item needs label, language and note`);
      if (v.url !== null && !/^https:\/\//.test(v.url ?? "")) throw new Error(`${where}: otherVersions url must be https:// or null`);
      if (v.embedUrl && !/^https:\/\//.test(v.embedUrl)) throw new Error(`${where}: embedUrl must be https://`);
    }
  }
  // FACETS is referenced so an empty/broken taxonomy import fails here, not later.
  if (!FACETS.length) throw new Error("writing.js: taxonomy has no facets");
})();

// Tag ids an entry carries within one facet (the union of the facet's groups),
// so "any character" matches fictional and real alike.
export const tagIdsInFacet = (entry, facet) => facet.groups.flatMap((g) => entry.tags[g.key] ?? []);
