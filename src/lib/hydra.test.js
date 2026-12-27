import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { HYDRA_LINE, HYDRA_STARS } from "../data/hydra.js";
import { bandLayout, headUpAngle, projectStars, rotate, spreadLabels } from "./hydra.js";
import { SECTIONS } from "./hydra-sections.js";

const points = projectStars(HYDRA_STARS);
const byName = (name) => points[HYDRA_STARS.findIndex((s) => s.name === name)];

describe("Hydra", () => {
  it("has each star once and a figure line that uses them all", () => {
    assert.equal(new Set(HYDRA_STARS.map((s) => s.hip)).size, HYDRA_STARS.length);
    assert.equal(new Set(HYDRA_LINE).size, HYDRA_STARS.length);
  });
  it("draws east to the left and north up", () => {
    // The head (Ashlesha, RA 131) is west of and north of Alphard (RA 141, dec -9).
    assert.ok(byName("Ashlesha")[0] > byName("Alphard")[0]);
    assert.ok(byName("Ashlesha")[1] < byName("Alphard")[1]);
  });
  it("keeps every separation in proportion when rotated", () => {
    const turned = rotate(points, 1.1);
    for (let i = 1; i < points.length; i++) {
      const before = Math.hypot(points[i][0] - points[0][0], points[i][1] - points[0][1]);
      const after = Math.hypot(turned[i][0] - turned[0][0], turned[i][1] - turned[0][1]);
      assert.ok(Math.abs(before - after) < 1e-9);
    }
  });
  it("puts the head above the tail for the rail", () => {
    const head = points[0];
    const tail = points[points.length - 1];
    const [h, t] = rotate([head, tail], headUpAngle(head, tail));
    assert.ok(Math.abs(h[0] - t[0]) < 1e-9);
    assert.ok(h[1] < t[1]);
  });
  it("separates crowded labels without leaving the range", () => {
    const out = spreadLabels([10, 11, 12, 298, 299], 19, 0, 300);
    const sorted = [...out].sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i] - sorted[i - 1] >= 19 - 1e-9);
    assert.ok(sorted[0] >= 0 && sorted.at(-1) <= 300);
  });
  it("lays the top bar figure head first, without stretching, with 44px between links", () => {
    const { points: p, width, height } = bandLayout(points, 820);
    assert.ok(Math.abs(p[0][1] - p.at(-1)[1]) < 1e-9);
    assert.ok(p[0][0] < p.at(-1)[0]);
    const ratio = (i, j) => Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]) / Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]);
    for (let i = 1; i < p.length; i++) assert.ok(Math.abs(ratio(0, i) - ratio(0, 1)) < 1e-9);
    // Not mirrored: the turn from head-to-tail towards Alphard keeps its sense.
    const turnSense = (q) => Math.sign((q[17][0] - q[0][0]) * (q[8][1] - q[0][1]) - (q[17][1] - q[0][1]) * (q[8][0] - q[0][0]));
    assert.equal(turnSense(p), turnSense(points));
    for (const a of SECTIONS) {
      const [x, y] = p[a.star];
      assert.ok(x >= 22 && x <= width - 22 && y >= 22 && y <= height - 22, a.label);
      for (const b of SECTIONS) if (a !== b) assert.ok(Math.hypot(x - p[b.star][0], y - p[b.star][1]) >= 44, `${a.label} / ${b.label}`);
    }
  });
});
