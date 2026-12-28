// Splits the featured writing into the pages of the homepage book: one entry
// per page so each piece sits with its description.
export function paginate(entries) {
  return entries.map((entry) => [entry]);
}
