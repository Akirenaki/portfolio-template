// Single source of truth for how wide each kind of image is rendered on the site.
// Used by scripts/build-images.mjs (writes the final web images) and by
// scripts/shrink-sources.mjs (sizes the working copies kept in assets-src/),
// so the two can never drift apart.

import { extname } from "node:path";

// Target output widths, matched against each source file's path/name.
// First matching rule wins. Add new rules here rather than hardcoding
// widths elsewhere - this is the one place display-size assumptions live.
export const WIDTH_RULES = [
  { test: (rel) => rel.startsWith("credentials/certification-"), width: 960 }, // shown up to ~480px CSS on Home and About
  { test: (rel) => rel.startsWith("credentials/"), width: 480 }, // ~160px CSS, 3x for retina
  { test: (rel) => rel.startsWith("projects/") && /-hero\.[^.]+$/.test(rel), width: 1536 }, // case-study hero, max-w-3xl container
  { test: (rel) => rel.startsWith("projects/"), width: 1280 }, // project cards
  { test: (rel) => rel === `portrait${extname(rel)}`, width: 640 }, // Home.jsx max-w-[280px]
  { test: (rel) => rel === `og-image${extname(rel)}`, width: 1200 }, // link-preview card; keep in sync with og:image:width in src/lib/seo.js
  { test: (rel) => rel === `logo${extname(rel)}`, width: 256 }, // Nav.jsx renders it at ~34px, so ~7x headroom for retina and reuse
  { test: () => true, width: 1280 }, // fallback if something new shows up unclassified
];

export function widthFor(relPath) {
  return WIDTH_RULES.find((rule) => rule.test(relPath)).width;
}
