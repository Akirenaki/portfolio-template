// Geometry for the Hydra figure. Positions are only ever projected once, then
// rotated and scaled uniformly: no star is mirrored, stretched or moved.
const RAD = Math.PI / 180;

// Azimuthal equidistant projection about the figure's mean direction.
// Screen coordinates: north up (y grows downwards), east to the LEFT, as the
// sky looks from the ground.
export function projectStars(stars) {
  const vec = stars.map(({ ra, dec }) => [
    Math.cos(dec * RAD) * Math.cos(ra * RAD),
    Math.cos(dec * RAD) * Math.sin(ra * RAD),
    Math.sin(dec * RAD),
  ]);
  const [mx, my, mz] = [0, 1, 2].map((i) => vec.reduce((sum, v) => sum + v[i], 0));
  const ra0 = Math.atan2(my, mx);
  const dec0 = Math.atan2(mz, Math.hypot(mx, my));

  const flat = stars.map(({ ra, dec }) => {
    const dl = ra * RAD - ra0;
    const p = dec * RAD;
    const c = Math.acos(
      Math.min(1, Math.sin(dec0) * Math.sin(p) + Math.cos(dec0) * Math.cos(p) * Math.cos(dl))
    );
    const k = c === 0 ? 1 : c / Math.sin(c);
    const east = k * Math.cos(p) * Math.sin(dl);
    const north = k * (Math.cos(dec0) * Math.sin(p) - Math.sin(dec0) * Math.cos(p) * Math.cos(dl));
    return [-east, -north];
  });

  const { minX, maxX, minY, maxY } = bounds(flat);
  return flat.map(([x, y]) => [x - (minX + maxX) / 2, y - (minY + maxY) / 2]);
}

export function bounds(points) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

export function rotate(points, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return points.map(([x, y]) => [x * cos - y * sin, x * sin + y * cos]);
}

// The angle that puts the head straight above the tail.
export function headUpAngle(head, tail) {
  return Math.PI / 2 - Math.atan2(tail[1] - head[1], tail[0] - head[0]);
}

// Shifts labels vertically so neighbours are at least `gap` apart and all stay
// inside [top, bottom]. `ys` are the star positions; the stars never move.
export function spreadLabels(ys, gap, top, bottom) {
  const order = ys.map((_, i) => i).sort((a, b) => ys[a] - ys[b]);
  const out = [...ys];
  let previous = top - gap;
  for (const i of order) previous = out[i] = Math.max(ys[i], previous + gap);
  let next = bottom + gap;
  for (const i of [...order].reverse()) next = out[i] = Math.min(out[i], next - gap);
  return out;
}

// Pink to purple to blue, ordered by B-V. Stylised: not the true star colour.
export function starColour(bv) {
  if (bv > 1.2) return "#D8579C";
  if (bv > 0.95) return "#C45CB4";
  if (bv > 0.6) return "#A866CC";
  if (bv > 0) return "#8A6CC9";
  return "#5F7AC5";
}

// The angle that puts the head at the left, level with the tail.
export function headLeftAngle(head, tail) {
  return -Math.atan2(tail[1] - head[1], tail[0] - head[0]);
}

// The phone top bar: the figure laid horizontally, `figureWidth` pixels from end
// to end, with room around it for targets and labels. One scale for x and y.
// `place` puts any other set of chart points (a different viewpoint) through the
// same turn, scale and offset.
export function bandLayout(points, figureWidth, { side = 40, top = 34, bottom = 38 } = {}) {
  const angle = headLeftAngle(points[0], points[points.length - 1]);
  const box = bounds(rotate(points, angle));
  const scale = figureWidth / (box.maxX - box.minX);
  const place = (chart) => rotate(chart, angle).map(([x, y]) => [side + (x - box.minX) * scale, top + (y - box.minY) * scale]);
  return {
    width: figureWidth + side * 2,
    height: Math.ceil((box.maxY - box.minY) * scale) + top + bottom,
    angle,
    place,
    points: place(points),
  };
}
