import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { closeness, directions, period, projectPoints } from "./orbit.js";

const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} != ${b}`);
const now = "2026-12-27T00:00:00Z";

describe("orbit distance", () => {
  it("multiplies scale, the root of the months and recency", () => {
    near(projectPoints({ scale: "flagship", dateRange: "Jul 2026 - Present" }, now), 3 * Math.sqrt(6));
    near(projectPoints({ scale: "standard", dateRange: "September 2026 - Present" }, now), 4);
    near(projectPoints({ scale: "mini", dateRange: "May 2026 - Jun 2026" }, now), Math.sqrt(2) * 0.5 ** 0.5);
  });
  it("stops counting after twelve months", () => {
    near(projectPoints({ scale: "mini", dateRange: "Jan 2020 - Present" }, now), Math.sqrt(12));
  });
  it("counts an unreadable range as one month", () => {
    near(projectPoints({ scale: "standard", dateRange: "ongoing" }, now), 2);
  });
  it("has a maximum", () => {
    assert.equal(closeness(40), 1);
    near(closeness(7.5), 0.5);
  });
  it("turns nearer items faster", () => {
    near(period(100, 50) / period(50, 50), 2 ** 1.5);
  });
});

describe("orbit direction", () => {
  it("reverses 30%, never two neighbours, and not always the same ones", () => {
    let seed = 7;
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const seen = new Set();
    for (let run = 0; run < 500; run++) {
      const d = directions(9, random);
      assert.equal(d.filter((x) => x === -1).length, 3);
      assert.ok(d.every((x, i) => x === 1 || d[i + 1] !== -1));
      seen.add(d.join());
    }
    assert.ok(seen.size > 20);
  });
  it("copes with tiny lists", () => {
    assert.deepEqual(directions(0), []);
    assert.deepEqual(directions(1), [1]);
  });
});
