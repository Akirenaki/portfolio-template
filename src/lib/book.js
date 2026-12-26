// Splits the featured writing into the pages of the homepage book: two entries
// a page, or one where two long titles would crowd it.
export const PAGE_TITLE_BUDGET = 90;

export function paginate(entries, budget = PAGE_TITLE_BUDGET) {
  const pages = [];
  for (let i = 0; i < entries.length; ) {
    const size = i + 1 < entries.length && entries[i].title.length + entries[i + 1].title.length <= budget ? 2 : 1;
    pages.push(entries.slice(i, i + size));
    i += size;
  }
  return pages;
}
