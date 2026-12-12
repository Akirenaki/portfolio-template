import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseNoteFrontmatter } from "./note-frontmatter.js";

describe("parseNoteFrontmatter", () => {
  it("parses optional global-lock requirements from YAML-style lists", () => {
    const note = parseNoteFrontmatter(`---
title: A note
date: 2026-12-01
readFirst:
  writings:
    - another-note
  work:
    - project-cherenkov
  about:
    - about
---
Body`);

    assert.deepEqual(note.readFirst, {
      writings: ["another-note"],
      work: ["project-cherenkov"],
      about: ["about"],
    });
    assert.equal(note.body, "Body");
  });

  it("keeps notes without requirements unchanged", () => {
    const note = parseNoteFrontmatter("---\ntitle: A note\ndate: 2026-12-01\n---\nBody");
    assert.equal("readFirst" in note, false);
  });

  it("rejects unknown requirement categories", () => {
    assert.throws(
      () => parseNoteFrontmatter("---\ntitle: A note\ndate: 2026-12-01\nreadFirst:\n  essay:\n    - old\n---\nBody"),
      /unknown readFirst field "essay"/,
    );
  });
});
