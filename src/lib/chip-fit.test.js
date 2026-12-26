import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fitChips, lineCount } from "./chip-fit.js";

const chip = (family, extra) => ({ width: 100, family, ownLine: false, keep: false, ...extra });
const flat = (n) => Array.from({ length: n }, (_, i) => chip(i));
const shown = (result) => result.flatMap((v, i) => (v ? [i] : []));

describe("fitChips", () => {
  // Three 100px chips fit a 320px row with 10px gaps.
  it("shows everything that fits in two lines", () => {
    assert.deepEqual(shown(fitChips(flat(6), 320, 10)), [0, 1, 2, 3, 4, 5]);
    assert.deepEqual(shown(fitChips(flat(50), 320, 10)), [0, 1, 2, 3, 4, 5]);
  });
  it("keeps selected chips on screen, giving up others for them", () => {
    const chips = flat(50);
    chips[40].keep = true;
    assert.deepEqual(shown(fitChips(chips, 320, 10)), [0, 1, 2, 3, 4, 40]);
  });
  it("shows all selected chips even past two lines", () => {
    const chips = flat(12).map((c) => ({ ...c, keep: true }));
    assert.equal(shown(fitChips(chips, 320, 10)).length, 12);
  });
  it("does not split a family from its parent", () => {
    const family = (id, n) => Array.from({ length: n }, () => chip(id, { ownLine: true }));
    const chips = [...family("a", 2), ...family("b", 2), ...family("c", 2)];
    assert.equal(lineCount(chips, 320, 10), 3);
    assert.deepEqual(shown(fitChips(chips, 320, 10)), [0, 1, 2, 3]);
    chips[5].keep = true; // a chosen subgenre brings its parent with it
    assert.deepEqual(shown(fitChips(chips, 320, 10)), [0, 1, 4, 5]);
  });
  it("cuts a family only when the first one alone is too long", () => {
    const chips = Array.from({ length: 9 }, () => chip("a", { ownLine: true }));
    assert.deepEqual(shown(fitChips(chips, 320, 10)), [0, 1, 2, 3, 4, 5]);
  });
});
