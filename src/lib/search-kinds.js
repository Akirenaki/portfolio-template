// The groups search results are listed under, in display order. This is plain
// data on purpose: the search dialog imports it at page load, while the search
// library itself (search-index.js) is only fetched the first time someone opens
// search.

export const KIND_ORDER = ["work", "writing", "note", "about", "page"];

export const KIND_LABELS = {
  work: "Work",
  writing: "Writing",
  note: "Personal notes",
  about: "About",
  page: "Pages",
};
