import assert from "node:assert/strict";
import test from "node:test";
import { companionMarkdownHtml } from "./companion-markdown.js";

test("renders Markdown formatting in companion answers", () => {
  const html = companionMarkdownHtml("**Key point**\n\n- First item\n- Second item");

  assert.match(html, /<strong>Key point<\/strong>/);
  assert.match(html, /<ul>[\s\S]*<li>First item<\/li>[\s\S]*<li>Second item<\/li>[\s\S]*<\/ul>/);
});

test("treats raw HTML in companion answers as text", () => {
  const html = companionMarkdownHtml("<img src=x onerror=alert(1)>");

  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img/);
});

test("keeps unsafe Markdown links from becoming clickable", () => {
  const html = companionMarkdownHtml("[unsafe](javascript:alert(1))");

  assert.doesNotMatch(html, /<a\b/i);
  assert.match(html, /unsafe/);
});

test("opens external Markdown links safely in a new tab", () => {
  const html = companionMarkdownHtml("[licence](https://example.com)");

  assert.match(html, /target="_blank" rel="noreferrer"/);
});
