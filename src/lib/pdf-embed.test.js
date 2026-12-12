import assert from "node:assert/strict";
import { test } from "node:test";
import { canEmbedPdf } from "./pdf-embed.js";

const device = ({ pdfViewerEnabled, fine }) => ({
  navigator: { pdfViewerEnabled },
  matchMedia: (query) => ({ matches: query === "(pointer: fine)" ? fine : false }),
});

test("a desktop browser with a PDF viewer and a mouse can embed", () => {
  assert.equal(canEmbedPdf(device({ pdfViewerEnabled: true, fine: true })), true);
});

test("no built-in PDF viewer means no embed", () => {
  assert.equal(canEmbedPdf(device({ pdfViewerEnabled: false, fine: true })), false);
});

test("a browser that does not report pdfViewerEnabled means no embed", () => {
  assert.equal(canEmbedPdf(device({ pdfViewerEnabled: undefined, fine: true })), false);
});

test("a touch-first device means no embed, even with a PDF viewer", () => {
  assert.equal(canEmbedPdf(device({ pdfViewerEnabled: true, fine: false })), false);
});

test("no window (server render) or no matchMedia means no embed", () => {
  assert.equal(canEmbedPdf(undefined), false);
  assert.equal(canEmbedPdf({ navigator: { pdfViewerEnabled: true } }), false);
});
