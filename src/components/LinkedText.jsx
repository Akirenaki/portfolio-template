import { parseLinkedText } from "../lib/linked-text";

// Renders a plain-text data field, turning [label](https://...) into a real link.
// Everything is built as React elements (no innerHTML), so the text itself is
// still escaped. Links to other sites open in a new tab, like the rest of the site.
export function LinkedText({ text }) {
  return (
    <>
      {parseLinkedText(text).map((part, i) =>
        part.href ? (
          <a
            key={i}
            href={part.href}
            target="_blank"
            rel="noreferrer"
            className="text-accent-deep underline underline-offset-2 hover:text-ink"
          >
            {part.label}
          </a>
        ) : (
          part.text
        ),
      )}
    </>
  );
}
