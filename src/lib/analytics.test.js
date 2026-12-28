import { test } from "node:test";
import assert from "node:assert/strict";
import { createVisitQueue, isPrintButtonVisit, landingReferrer, pathToCount } from "./analytics.js";

test("a link tag wins over the browser referrer", () => {
  assert.equal(landingReferrer("?ref=whatsapp", "https://example.com/"), "whatsapp");
  assert.equal(landingReferrer("", "https://example.com/"), "https://example.com/");
  assert.equal(landingReferrer("", ""), "");
});

test("unknown routes share one path", () => {
  assert.equal(pathToCount("/wp-admin", "pages/NotFound"), "/404");
  assert.equal(pathToCount("/about", "pages/About"), "/about");
});

test("only the Print CV button link skips the gate", () => {
  assert.ok(isPrintButtonVisit("/print", "?auto=1"));
  assert.ok(isPrintButtonVisit("/print/", "?auto=1"));
  assert.ok(!isPrintButtonVisit("/print", ""));
  assert.ok(!isPrintButtonVisit("/about", "?auto=1"));
});

test("pages are held until the queue opens, then sent once, in order", () => {
  const sent = [];
  const queue = createVisitQueue({ send: (hit) => sent.push(hit), referrer: "ig" });
  queue.page("/work/a", "A");
  queue.page("/work", "Work");
  assert.equal(sent.length, 0);

  queue.open();
  queue.open();
  queue.page("/about", "About");
  assert.deepEqual(sent, [
    { path: "/work/a", title: "A", referrer: "ig" },
    { path: "/work", title: "Work" },
    { path: "site-visit", title: "Site visit", event: true, referrer: "ig" },
    { path: "/about", title: "About" },
  ]);
});
