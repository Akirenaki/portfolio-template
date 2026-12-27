import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { HYDRA_STARS } from "../data/hydra.js";
import { bounds, projectStars, rotate } from "./hydra.js";
import { camera, createScene, MIN_ROUNDNESS, MIN_SCATTER, placeStars, project, randomView, roundness, scatter, viewChart } from "./hydra3d.js";

const data = JSON.parse(readFileSync(new URL("../data/hydra-parallaxes.json", import.meta.url), "utf8"));
const scene = createScene(placeStars(HYDRA_STARS, data.stars));

const centred = (points) => {
  const box = bounds(points);
  return points.map(([x, y]) => [x - (box.minX + box.maxX) / 2, y - (box.minY + box.maxY) / 2]);
};

describe("Hydra in depth", () => {
  it("has a Hipparcos-2 distance for every star", () => {
    assert.equal(data.source.bibcode, "2007A&A...474..653V");
    assert.deepEqual(data.stars.map((s) => s.hip), HYDRA_STARS.map((s) => s.hip));
  });
  it("starts at the Sun", () => {
    assert.ok(Math.hypot(...camera(scene).position) < 1e-9);
  });
  for (const roll of [0, 1.3, -2.6]) {
    it(`matches the flat figure from the Sun (roll ${roll})`, () => {
      const cam = camera(scene, { roll });
      const seen = centred(scene.stars.map((s) => project(cam, s.position)));
      const flat = centred(rotate(projectStars(HYDRA_STARS), roll));
      seen.forEach(([x, y], i) => assert.ok(Math.hypot(x - flat[i][0], y - flat[i][1]) < 1e-9, HYDRA_STARS[i].name));
    });
  }
  it("gives back the chart itself from the Sun", () => {
    const chart = projectStars(HYDRA_STARS);
    viewChart(scene, {}, chart).forEach(([x, y], i) => assert.ok(Math.hypot(x - chart[i][0], y - chart[i][1]) < 1e-9));
  });
  it("picks random viewpoints that are scattered but not a streak", () => {
    const chart = projectStars(HYDRA_STARS);
    const limits = bounds(chart);
    let seed = 1;
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const seen = new Set();
    for (let i = 0; i < 300; i++) {
      const view = randomView(scene, chart, random);
      const points = viewChart(scene, view, chart);
      assert.ok(scatter(points, chart) >= MIN_SCATTER && roundness(points) >= MIN_ROUNDNESS);
      const box = bounds(points);
      assert.ok(box.maxX - box.minX <= limits.maxX - limits.minX + 1e-9 && box.maxY - box.minY <= limits.maxY - limits.minY + 1e-9);
      seen.add(view.yaw.toFixed(2));
    }
    assert.ok(seen.size > 50);
  });
});
