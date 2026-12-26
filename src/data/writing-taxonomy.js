// The one place tags are defined. Entries in writing.js refer to tags by id,
// so a concept is never spelled two ways, and the build fails loudly (see
// validateWriting in writing.js) if an entry uses an id that isn't defined
// here or files it under the wrong group.
//
// Structure
//   FACET   a top-level filter on /writing (Subject, Topic, Character).
//           Facet keys are also the URL parameters: /writing?subject=philosophy
//   GROUP   where tags actually live. Most facets have one group; Character has
//           two (fictional and real), which is what makes the filter hierarchical.
//           A group's `key` is the key an entry uses in its own `tags` object.
//           A group's `label` is only shown when its facet has more than one.
//   TAG     { id, label, original?, originalLang? }
//             id            lower-case ASCII kebab-case, unique across the WHOLE file
//             label         the English term
//             original      the term in its source language, when there is a useful one
//             originalLang  BCP 47 tag for `original`, used as the lang attribute
//                           ("de", "ar", "sa-Latn" for romanised Sanskrit)
//             parent        optional id of another tag in the same group, which makes this
//                           tag a child of it (see "Hierarchy" below)
//           Sanskrit terms use IAST for `original` (Pratītyasamutpāda, Śūnyatā) with
//           the English term as `label`. Proper names with no useful translation
//           (Madhyamaka Buddhism, people, characters) use `label` only.
//
// Hierarchy
//   A tag with a `parent` is a child of that tag; the parent must be defined in the
//   same group. An entry only lists the most specific tags it needs, and it also
//   answers to every ancestor of them: tagging an entry "dark-fantasy" makes it
//   match the "Fantasy" and "Speculative fiction" filters without listing them.
//   Genre uses three levels: kind of fiction > main genre > subgenre. On /writing a
//   level that has only one branch in use is not worth a filter button, so a lone
//   root ("Speculative fiction", while that is all there is) is left out and its
//   main genres are shown as the top level (see buildTagTree in lib/writing-filter.js).
//
// To add a new facet, add an object to FACETS. Nothing else in the code names a
// facet: the filter, the entry-page tag list and the URL parameters are all
// built from this array. Tags nobody uses yet are simply not shown on /writing.
// Tag order here is the display order for hierarchical facets (Genre); flat
// facets are listed by how many entries use each tag.

export const FACETS = [
  {
    key: "subject",
    label: "Subject",
    categories: ["academic"],
    groups: [
      {
        key: "subject",
        tags: [
          { id: "history", label: "History" },
          { id: "philosophy", label: "Philosophy" },
          { id: "science", label: "Science" },
        ],
      },
    ],
  },
  {
    key: "topic",
    label: "Topic",
    categories: ["academic"],
    groups: [
      {
        key: "topic",
        tags: [
          { id: "consciousness", label: "Consciousness" },
          { id: "example-topic", label: "Example topic" },
        ],
      },
    ],
  },
  {
    key: "character",
    label: "Character",
    categories: ["academic"],
    groups: [
      {
        key: "characterFictional",
        label: "Fictional",
        tags: [{ id: "example-fictional-character", label: "Example fictional character" }],
      },
      {
        key: "characterReal",
        label: "Real",
        tags: [{ id: "example-real-person", label: "Example real person" }],
      },
    ],
  },
  {
    key: "genre",
    label: "Genre",
    categories: ["creative"],
    groups: [
      {
        key: "genre",
        tags: [
          // Kind of fiction (top level).
          { id: "speculative-fiction", label: "Speculative fiction" },
          { id: "literary-fiction", label: "Literary fiction" },

          // Main genres of speculative fiction, then their subgenres.
          { id: "fantasy", label: "Fantasy", parent: "speculative-fiction" },
          { id: "dark-fantasy", label: "Dark fantasy", parent: "fantasy" },
          { id: "philosophical-fantasy", label: "Philosophical fantasy", parent: "fantasy" },

          { id: "horror", label: "Horror", parent: "speculative-fiction" },
          { id: "cosmic-horror", label: "Cosmic horror", parent: "horror" },
          { id: "psychological-horror", label: "Psychological horror", parent: "horror" },

          { id: "science-fiction", label: "Science fiction", parent: "speculative-fiction" },
          { id: "dystopian-science-fiction", label: "Dystopian science fiction", parent: "science-fiction" },
          { id: "philosophical-science-fiction", label: "Philosophical science fiction", parent: "science-fiction" },
          { id: "social-science-fiction", label: "Social science fiction", parent: "science-fiction" },

          { id: "science-fantasy", label: "Science fantasy", parent: "speculative-fiction" },
          { id: "philosophical-science-fantasy", label: "Philosophical science fantasy", parent: "science-fantasy" },

          { id: "magical-realism", label: "Magical realism", parent: "speculative-fiction" },
        ],
      },
    ],
  },
  {
    key: "theme",
    label: "Theme",
    categories: ["creative"],
    groups: [{ key: "theme", tags: [
      { id: "theme-identity", label: "Identity" },
      { id: "theme-meaning", label: "Meaning" },
      { id: "theme-memory", label: "Memory" },
      { id: "theme-time", label: "Time" },
    ] }],
  },
];

// ---- derived lookups (no need to edit below this line) -------------------

export const GROUP_KEYS = FACETS.flatMap((f) => f.groups.map((g) => g.key));

// id -> { ...tag, group, facet }
export const TAGS_BY_ID = new Map(
  FACETS.flatMap((facet) =>
    facet.groups.flatMap((group) => group.tags.map((tag) => [tag.id, { ...tag, group: group.key, facet: facet.key }])),
  ),
);

// The ids above `id` in its hierarchy, nearest first: ancestorIds("dark-fantasy")
// is ["fantasy", "speculative-fiction"]. Empty for a tag with no parent.
export function ancestorIds(id) {
  const out = [];
  for (let tag = TAGS_BY_ID.get(id); tag?.parent; tag = TAGS_BY_ID.get(tag.parent)) out.push(tag.parent);
  return out;
}

const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// Ancestors of `id` among `tags` only, stopping if a loop is found (validation runs
// before TAGS_BY_ID can be trusted to be loop-free).
function ancestorIdsIn(tags, id) {
  const out = [];
  for (let t = tags.find((x) => x.id === id); t?.parent && !out.includes(t.parent) && out.length < tags.length; t = tags.find((x) => x.id === t.parent)) out.push(t.parent);
  return out;
}

// Catches typos in this file at build time rather than as a silent filter bug.
(function validateTaxonomy() {
  const seen = new Set();
  const facetKeys = new Set();
  const groupKeys = new Set();
  for (const facet of FACETS) {
    if (facetKeys.has(facet.key)) throw new Error(`writing-taxonomy: duplicate facet key "${facet.key}"`);
    facetKeys.add(facet.key);
    for (const group of facet.groups) {
      if (groupKeys.has(group.key)) throw new Error(`writing-taxonomy: duplicate group key "${group.key}"`);
      groupKeys.add(group.key);
      for (const tag of group.tags) {
        if (!ID_PATTERN.test(tag.id)) throw new Error(`writing-taxonomy: tag id "${tag.id}" must be lower-case ASCII kebab-case`);
        if (seen.has(tag.id)) throw new Error(`writing-taxonomy: tag id "${tag.id}" is defined twice`);
        seen.add(tag.id);
        if (tag.parent) {
          const parent = group.tags.find((t) => t.id === tag.parent);
          if (!parent) throw new Error(`writing-taxonomy: tag "${tag.id}" has parent "${tag.parent}", which is not a tag in group "${group.key}"`);
          if (ancestorIdsIn(group.tags, tag.id).includes(tag.id)) throw new Error(`writing-taxonomy: tag "${tag.id}" is its own ancestor`);
        }
        if (tag.original && !tag.originalLang) {
          throw new Error(`writing-taxonomy: tag "${tag.id}" has an original term but no originalLang`);
        }
      }
    }
  }
})();
