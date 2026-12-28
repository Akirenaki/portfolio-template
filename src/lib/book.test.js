import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { paginate } from "./book.js";

const entry = (length) => ({ title: "x".repeat(length) });

describe("paginate", () => {
  it("keeps every entry, in order, at one a page", () => {
    for (const count of [0, 1, 3, 4, 15]) {
      const entries = Array.from({ length: count }, () => entry(20));
      const pages = paginate(entries);
      assert.deepEqual(pages.flat(), entries);
      assert.equal(pages.length, count);
      assert.ok(pages.every((page) => page.length === 1));
    }
  });
});
