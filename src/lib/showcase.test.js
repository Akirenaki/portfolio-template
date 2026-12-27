import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FLIGHT_LAYOUTS, showcases } from "../data/showcases.js";
import { projects } from "../data/projects.js";
import { cherenkovCone, flightPaths, flightState, frameAt, LEAVE, pipelineSchedule, tourAt, scrollProgress, scrollYForProgress, showcaseWarnings } from "./showcase.js";

describe("showcases", () => {
  it("every project names a showcase that exists", () => {
    assert.deepEqual(showcaseWarnings(projects, showcases), []);
  });
  it("warns about a missing showcase, not a project without one", () => {
    assert.equal(showcaseWarnings([{ slug: "a" }, { slug: "b", showcase: "nothing" }], showcases).length, 1);
  });
  it("shares the progress range between frames", () => {
    assert.deepEqual([0, 0.24, 0.25, 0.99, 1].map((p) => frameAt(p, 4)), [0, 0, 1, 3, 3]);
  });
  it("runs from 0 to 1 and never beyond", () => {
    const base = { sticky: true, viewport: 900, stickTop: 116, dwell: 800 };
    assert.equal(scrollProgress({ ...base, naturalTop: 900 }), 0);
    assert.equal(scrollProgress({ ...base, naturalTop: -900 }), 1);
    const flow = { sticky: false, viewport: 800, navTop: 80, trackHeight: 1400, stageHeight: 700 };
    assert.equal(scrollProgress({ ...flow, trackTop: 200 }), 0);
    assert.equal(scrollProgress({ ...flow, trackTop: -620 }), 1);
  });
  it("computes scrollY targets that invert scrollProgress", () => {
    const metrics = { sticky: true, viewport: 900, stickTop: 116, dwell: 1800, naturalTop: 200 };
    const currentY = 1200;
    const y0 = scrollYForProgress(metrics, currentY, 0);
    const y1 = scrollYForProgress(metrics, currentY, 1);
    assert.equal(scrollProgress({ ...metrics, naturalTop: metrics.naturalTop + (currentY - y0) }), 0);
    assert.equal(scrollProgress({ ...metrics, naturalTop: metrics.naturalTop + (currentY - y1) }), 1);
  });
  it("tries each endpoint in turn before the answer", () => {
    const schedule = pipelineSchedule(3, 2);
    assert.ok(schedule.tries.every((t, i) => i === 0 || t.start >= schedule.tries[i - 1].done));
    assert.ok(schedule.tries.at(-1).done < schedule.burst && schedule.badge < schedule.end);
  });
  it("shows the tick only once the last batch has arrived", () => {
    for (const count of [1, 2, 3]) {
      const s = pipelineSchedule(3, count);
      assert.ok(Math.abs(s.badge - (s.send + (count - 1) * s.sendGap + s.flight)) < 1e-9);
    }
  });
  it("leaves only after the last frame", () => {
    assert.deepEqual([0, LEAVE - 0.001, LEAVE, 1].map((p) => tourAt(p, 4)), [0, 3, 4, 4]);
  });
  it("draws wavefronts that touch the Cherenkov cone", () => {
    const cone = cherenkovCone({ index: 1.33 });
    assert.ok(Math.abs((cone.halfAngle * 180) / Math.PI - 48.75) < 0.1);
    for (const { x, r } of cone.circles) {
      // Distance from the circle's centre to the line through (0, 0) along the edge.
      const [ex, ey] = cone.edge;
      assert.ok(Math.abs(Math.abs(x * ey) / Math.hypot(ex, ey) - r) < 1e-9);
    }
    assert.equal(cherenkovCone({ index: 1.33, beta: 0.7 }), null);
  });
});

for (const [name, layout] of Object.entries(FLIGHT_LAYOUTS)) {
  describe(`flight, ${name} layout`, () => {
    const paths = flightPaths(layout);
    const at = (p) => flightState(p, paths);
    it("starts on the pad and ends with both stages upright on the ground", () => {
      assert.equal(at(0).stages.booster.x, layout.ascent[0][0]);
      const { upper, booster } = at(1).stages;
      for (const [stage, key] of [[upper, "upper"], [booster, "booster"]]) {
        assert.ok(stage.landed && !stage.burn);
        assert.ok(Math.abs(stage.angle) < 0.001);
        assert.ok(Math.abs(stage.x - layout[key][3][0]) < 0.5 && Math.abs(stage.y - layout[key][3][1]) < 0.5);
      }
    });
    it("opens a clear gap soon after separation", () => {
      const { upper, booster } = at(0.42).stages;
      assert.ok(Math.hypot(upper.x - booster.x, upper.y - booster.y) > 60);
    });
    it("moves without jumps", () => {
      let last = at(0);
      for (let i = 1; i <= 1000; i++) {
        const next = at(i / 1000);
        for (const key of ["upper", "booster"]) {
          const step = Math.hypot(next.stages[key].x - last.stages[key].x, next.stages[key].y - last.stages[key].y);
          assert.ok(step < 7, `${key} jumps ${step.toFixed(1)} at ${i / 1000}`);
        }
        last = next;
      }
    });
    it("stays above the ground", () => {
      for (let i = 0; i <= 100; i++) {
        for (const stage of Object.values(at(i / 100).stages)) assert.ok(stage.y < layout.ground);
      }
    });
  });
}
