// Lengths along the figure line, for any set of star positions.
import { HYDRA_LINE } from "../../data/hydra.js";
import { SECTIONS } from "../../lib/hydra-sections.js";

// `reading` is { n, next, f, end }: the current section, the next one, how far
// between them (0 to 1) and whether the page is at its end. Returns the line's
// whole length, the length the reader has reached and the point there.
export function alongLine(points, { n, next, f, end }) {
  const along = [0];
  for (let i = 1; i < HYDRA_LINE.length; i++) {
    const a = points[HYDRA_LINE[i - 1]];
    const b = points[HYDRA_LINE[i]];
    along.push(along[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const at = (section) => along[HYDRA_LINE.lastIndexOf(SECTIONS[section].star)];
  const from = n === 0 ? 0 : at(n);
  const total = along.at(-1);
  const reached = end ? total : from + f * (at(next) - from);
  const i = Math.max(1, along.findIndex((length) => length >= reached));
  const t = (reached - along[i - 1]) / (along[i] - along[i - 1] || 1);
  const [a, b] = [points[HYDRA_LINE[i - 1]], points[HYDRA_LINE[i]]];
  return { total, reached, point: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] };
}
