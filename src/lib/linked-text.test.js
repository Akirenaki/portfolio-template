import assert from "node:assert/strict";
import test from "node:test";
import { parseLinkedText, stripLinks } from "./linked-text.js";

test("plain text is returned as a single text part", () => {
  assert.deepEqual(parseLinkedText("No links here."), [{ text: "No links here." }]);
  assert.deepEqual(parseLinkedText(""), []);
});

test("a link is split out from the text around it", () => {
  assert.deepEqual(parseLinkedText("See [the template](https://example.com/t) now."), [
    { text: "See " },
    { label: "the template", href: "https://example.com/t" },
    { text: " now." },
  ]);
});

test("several links, and links at the very start or end, are handled", () => {
  assert.deepEqual(parseLinkedText("[a](https://a.example)[b](http://b.example)"), [
    { label: "a", href: "https://a.example" },
    { label: "b", href: "http://b.example" },
  ]);
});

test("only http and https addresses become links", () => {
  for (const bad of ["javascript:alert(1)", "mailto:me@example.com", "/relative", "//host/path", "data:text/html,x"]) {
    const input = `[x](${bad})`;
    assert.deepEqual(parseLinkedText(input), [{ text: input }], bad);
    assert.equal(stripLinks(input), input, bad);
  }
});

test("stripLinks keeps the label and drops the address", () => {
  assert.equal(stripLinks("Access it at [portfolio-template](https://example.com/t)."), "Access it at portfolio-template.");
  assert.equal(stripLinks("Nothing to strip."), "Nothing to strip.");
});

test("parse and strip agree on what a link is", () => {
  const sample = "A [b](https://b.example) c [d](https://d.example) e [f](nope)";
  const rebuilt = parseLinkedText(sample).map((p) => p.text ?? p.label).join("");
  assert.equal(rebuilt, stripLinks(sample));
});

test("labels cannot smuggle markup: html in a label stays text", () => {
  const [part] = parseLinkedText("[<b>x</b>](https://example.com)");
  assert.equal(part.label, "<b>x</b>");
});
