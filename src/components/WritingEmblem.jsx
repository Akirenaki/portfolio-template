import { EMBLEMS } from "../data/writing-emblems";

// The three emblems are very different shapes (the Key and Quill are long and
// thin, the Halo is nearly round), so each is sized by its own visual weight
// rather than boxed to one common size. Class names are written out in full so
// Tailwind can see them.
const SIZES = {
  "key-of-nous": { heading: "h-8", nav: "h-[18px]", panel: "h-20" },
  "quill-of-insight": { heading: "w-[4.5rem]", nav: "w-9", panel: "w-40" },
  "halo-of-dream": { heading: "h-9", nav: "h-5", panel: "h-24" },
};

// Purely decorative: hidden from assistive technology, never focusable.
export function WritingEmblem({ id, size = "heading", className = "" }) {
  const emblem = EMBLEMS[id];
  if (!emblem) return null;
  return (
    <svg
      viewBox={`0 0 ${emblem.width} ${emblem.height}`}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${SIZES[id][size]} ${className}`}
    >
      <path fillRule="evenodd" pathLength="1" d={emblem.d} />
    </svg>
  );
}
