// The layout and per-frame drawing of the Hydra in the phone's top bar
// (HydraStrip.jsx has the markup).
import { HYDRA_LINE, HYDRA_STARS } from "../../data/hydra.js";
import { bandLayout, bounds, projectStars, rotate } from "../../lib/hydra.js";
import { SECTIONS } from "../../lib/hydra-sections.js";
import { alongLine } from "./hydra-line.js";

export const HEIGHT = 60;
export const LAYOUT = bandLayout(projectStars(HYDRA_STARS), 820);
// The height to hold in the middle of the window: the average height of the
// stars in and near it, weighted towards its centre, so it changes smoothly as
// the window slides and the crowded head stays in view.
export function heightAt(x, width) {
  let sum = 0;
  let weights = 0;
  for (const [px, py] of LAYOUT.points) {
    const weight = Math.max(0, 1 - Math.abs(px - x) / (width * 0.7)) ** 2 + 1e-6;
    sum += py * weight;
    weights += weight;
  }
  return sum / weights;
}

export const path = (points) => "M" + HYDRA_LINE.map((i) => points[i].join(",")).join("L");

// Returns the function HydraRail calls on each frame. `redraw` asks for one
// more, after the reader swipes the window.
export function createStripPainter(root, redraw) {
  const view = root.querySelector(".hydra-strip-window");
  const faint = root.querySelector(".hydra-strip-line");
  const lit = root.querySelector(".hydra-strip-progress");
  const stars = [...root.querySelectorAll("[data-star]")];
  let lastY = null;
  view.addEventListener("scroll", redraw, { passive: true });

  function paint({ points, e, reading, y }) {
    const width = view.clientWidth;
    if (!width) return;
    const assembling = e < 0.999;
    view.toggleAttribute("data-assembling", assembling);

    // Follow the page, but leave a swipe alone until the page moves again.
    if (y !== lastY) {
      const [px] = alongLine(LAYOUT.points, reading).point;
      view.scrollLeft = Math.max(0, px * e - width / 2);
      lastY = y;
    }
    const left = view.scrollLeft;
    // A little above the middle, to leave room for labels under the stars.
    const lift = HEIGHT / 2 - 4 - heightAt(left + width / 2, width);

    // Before assembly: every star, fitted into the window.
    const turned = rotate(points, LAYOUT.angle);
    const box = bounds(turned);
    const fit = Math.min((width - 20) / (box.maxX - box.minX), (HEIGHT - 14) / (box.maxY - box.minY));
    const placed = LAYOUT.place(points);
    const q = turned.map(([x, yy], i) => {
      const small = [
        left + width / 2 + (x - (box.minX + box.maxX) / 2) * fit,
        HEIGHT / 2 + (yy - (box.minY + box.maxY) / 2) * fit,
      ];
      return [small[0] + (placed[i][0] - small[0]) * e, small[1] + (placed[i][1] + lift - small[1]) * e];
    });

    const { total, reached } = alongLine(q, reading);
    faint.setAttribute("d", path(q));
    lit.setAttribute("d", path(q));
    faint.style.strokeDasharray = `${total * e} 99999`;
    lit.style.strokeDasharray = `${reached * e} 99999`;

    stars.forEach((el) => {
      const [x, yy] = q[+el.dataset.star];
      for (const circle of el.querySelectorAll("circle")) {
        circle.setAttribute("cx", x);
        circle.setAttribute("cy", yy);
        // Smaller while the whole figure has to fit.
        if (circle.dataset.r) circle.setAttribute("r", circle.dataset.r * (0.55 + 0.45 * e));
      }
      const i = el.dataset.section;
      if (i === undefined) return;
      const text = el.querySelector("text");
      text.setAttribute("x", x);
      text.setAttribute("y", yy + (SECTIONS[i].above ? -10 : 19));
      el.setAttribute("tabindex", assembling ? "-1" : "0");
      if (+i === reading.n) el.setAttribute("aria-current", "location");
      else el.removeAttribute("aria-current");
    });

    view.toggleAttribute("data-more-before", !assembling && left > 2);
    view.toggleAttribute("data-more-after", !assembling && left < LAYOUT.width - width - 2);
  }
  paint.stop = () => view.removeEventListener("scroll", redraw);
  return paint;
}
