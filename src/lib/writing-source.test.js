import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { writing } from "../data/writing.js";
import { sourceFile } from "./writing-source.js";

test("every writing entry has a local Markdown or original document source", () => {
  for (const w of writing) {
    const markdown = existsSync(fileURLToPath(new URL(`../../${sourceFile(w)}`, import.meta.url)));
    const original = w.docxPath && existsSync(fileURLToPath(new URL(`../../public${w.docxPath}`, import.meta.url)));
    assert.ok(markdown || original, `${sourceFile(w)} and ${w.docxPath ?? "no DOCX"} are missing`);
  }
  assert.equal(sourceFile(writing.find((w) => w.slug === "example-short-story")), "src/writing/creative-writing/example-short-story.md");
});
