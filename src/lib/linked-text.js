// Tiny inline-link syntax for plain-text fields in src/data/ (summaries, case-study
// paragraphs, bio paragraphs):
//
//     "Source code: [portfolio-template](https://github.com/you/portfolio-template)."
//
// Only [label](http or https address) is recognised. Nothing else is parsed, so
// these fields stay plain text everywhere except where <LinkedText> renders them.
//
// Fields that are ALSO used as plain text (meta descriptions, JSON-LD) must go
// through stripLinks(), otherwise the brackets would show in search results and
// link previews. Both functions share one pattern so they cannot disagree about
// what counts as a link. Kept as plain JavaScript (no JSX) so Node scripts and
// tests can import it.

const LINK = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;

// "a [b](https://c) d" -> [{ text: "a " }, { label: "b", href: "https://c" }, { text: " d" }]
export function parseLinkedText(text) {
  const parts = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index) });
    parts.push({ label: match[1], href: match[2] });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

// "a [b](https://c) d" -> "a b d"
export function stripLinks(text) {
  return text.replace(LINK, "$1");
}
