// Build-time checks on writing sources. Warns (never fails), so a slip can't
// block a deploy, but nothing else in the build would notice these:
//   - an entry without Markdown has no committed PDF, DOCX or Google Docs copy;
//   - an entry's declared local PDF or DOCX is missing;
//   - a Markdown writing entry's wordCount no longer matches its source.
// Runs as part of `npm run build` (see "prebuild" in package.json).
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { writing } from "../src/data/writing.js";
import { countEssayWords } from "../src/lib/essay-wordcount.js";
import { sourceFile } from "../src/lib/writing-source.js";

const here = (rel) => fileURLToPath(new URL(rel, import.meta.url));
let warnings = 0;
const warn = (msg) => {
  warnings += 1;
  console.warn(`writing: WARNING - ${msg}`);
};

for (const w of writing) {
  const mdPath = here(`../${sourceFile(w)}`);
  if (!existsSync(mdPath)) {
    if (w.pdf?.path && !existsSync(here(`../public${w.pdf.path}`))) {
      warn(`public${w.pdf.path} is missing (PDF for "${w.slug}")`);
    }
    if (w.docxPath && !existsSync(here(`../public${w.docxPath}`))) {
      warn(`public${w.docxPath} is missing (original document for "${w.slug}")`);
    }
    if (!w.pdf?.path && !w.docxPath && !w.googleDocUrl) {
      warn(`${sourceFile(w)} is missing and "${w.slug}" has no other full-text copy`);
    }
    continue;
  }
  const counted = countEssayWords(readFileSync(mdPath, "utf8"));
  if (counted !== w.wordCount) warn(`"${w.slug}": writing.js says ${w.wordCount} words, the Markdown counts ${counted}`);
}

if (warnings === 0) console.log(`writing: all ${writing.length} entries have a source; Markdown word counts match`);
