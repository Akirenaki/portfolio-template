import test from "node:test";
import assert from "node:assert/strict";
import { CANDIDATE, rewriteReferences, withIgnoreEntry, mergePalette } from "./vectorize-sources.mjs";

test("only education-* and experience-* rasters qualify", () => {
  for (const name of ["experience-a.jpg", "experience-a.PNG", "education-b.jpeg"]) {
    assert.ok(CANDIDATE.test(name), name);
  }
  for (const name of ["award-a.jpg", "certification-a.png", "logo.png", "portrait.jpg", "experience-a.svg", "experience-a.webp"]) {
    assert.ok(!CANDIDATE.test(name), name);
  }
});

test("rewriteReferences swaps the extension everywhere the path appears", () => {
  const src = 'a: "/assets/credentials/experience-x.jpg", b: "/assets/credentials/experience-x.jpg", c: "/assets/credentials/experience-y.jpg"';
  const { text, count } = rewriteReferences(src, "credentials/experience-x.jpg");
  assert.equal(count, 2);
  assert.equal(text, 'a: "/assets/credentials/experience-x.svg", b: "/assets/credentials/experience-x.svg", c: "/assets/credentials/experience-y.jpg"');
});

test("rewriteReferences leaves text alone when nothing matches", () => {
  const { text, count } = rewriteReferences("nothing here", "credentials/experience-x.jpg");
  assert.equal(count, 0);
  assert.equal(text, "nothing here");
});

test("withIgnoreEntry adds the entry once", () => {
  const once = withIgnoreEntry("node_modules\n", "assets-archive");
  assert.match(once, /^assets-archive\/$/m);
  assert.equal(withIgnoreEntry(once, "assets-archive"), once);
  assert.equal(withIgnoreEntry("assets-archive/\n", "assets-archive"), "assets-archive/\n");
  assert.match(withIgnoreEntry("", "assets-archive"), /assets-archive\//);
});

test("mergePalette folds anti-aliasing fringes into the main colours", () => {
  // 10 white pixels, 10 black pixels, 1 grey fringe pixel.
  const px = [];
  const push = (r, g, b, n) => { for (let i = 0; i < n; i++) px.push(r, g, b, 255); };
  push(255, 255, 255, 10);
  push(0, 0, 0, 10);
  push(120, 120, 120, 1);
  const { palette, pixels } = mergePalette(Buffer.from(px), 0.1, 10);
  assert.equal(palette.length, 2);
  assert.equal(pixels.length, px.length);
});
