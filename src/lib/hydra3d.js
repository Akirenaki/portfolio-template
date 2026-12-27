// The Hydra in depth: each star at its real distance, seen from any viewpoint,
// with the Sun's as the usual chart. No drawing here, so it can be tested in Node.
//
// The camera uses the same azimuthal equidistant projection as the flat figure
// (lib/hydra.js), not an ordinary perspective one. Hydra spans about 95 degrees
// of sky, where the two differ by a lot; this way the view from the Sun is the
// 2D chart exactly. Far from the stars the two projections agree anyway.
import { bounds, rotate } from "./hydra.js";

const RAD = Math.PI / 180;
export const MAX_YAW = 90 * RAD;
export const MAX_PITCH = 60 * RAD;
export const LIGHT_YEARS_PER_PARSEC = 3.26156;

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const times = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => times(a, 1 / Math.hypot(...a));
// Rodrigues' rotation of v about the unit axis n.
const turn = (v, n, angle) =>
  add(add(times(v, Math.cos(angle)), times(cross(n, v), Math.sin(angle))), times(n, dot(n, v) * (1 - Math.cos(angle))));

// Stars in parsecs with the Sun at the origin, matched to distances by HIP number.
export function placeStars(stars, parallaxes) {
  const byHip = new Map(parallaxes.map((p) => [p.hip, p]));
  return stars.map((star) => {
    const match = byHip.get(star.hip);
    if (!match) throw new Error(`No parallax for HIP ${star.hip} (${star.name})`);
    const ra = star.ra * RAD;
    const dec = star.dec * RAD;
    const direction = [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)];
    return { ...star, ...match, direction, position: times(direction, match.distancePc) };
  });
}

export function createScene(placed) {
  // Same centre of projection as projectStars(): the mean direction.
  const forward = unit(placed.reduce((sum, s) => add(sum, s.direction), [0, 0, 0]));
  const east = unit([-forward[1], forward[0], 0]);
  const north = cross(forward, east);
  const depths = placed.map((s) => s.distancePc);
  const pivotDistance = depths.reduce((a, b) => a + b, 0) / depths.length;
  return {
    stars: placed,
    frame: { forward, right: times(east, -1), up: north },
    pivot: times(forward, pivotDistance),
    pivotDistance,
    farDistance: Math.max(...depths) * 4,
  };
}

// yaw and pitch move the viewpoint around the middle of the stars; roll turns
// the picture, as in the flat figure. yaw = pitch = 0 is the view from the Sun.
export function camera(scene, { yaw = 0, pitch = 0, roll = 0 } = {}) {
  const { forward, right, up } = scene.frame;
  // The directions that are vertical and horizontal on screen after the roll.
  const vertical = add(times(right, -Math.sin(roll)), times(up, Math.cos(roll)));
  const horizontal = add(times(right, Math.cos(roll)), times(up, Math.sin(roll)));
  const across = turn(horizontal, vertical, yaw);
  const move = (v) => turn(turn(v, vertical, yaw), across, pitch);
  // 0 at the Sun, 1 fully to the side. The camera backs away as it goes, so no
  // star ends up beside or behind it.
  const away = Math.min(1, Math.hypot(yaw, pitch) / MAX_YAW);
  const distance = scene.pivotDistance + (scene.farDistance - scene.pivotDistance) * away;
  const f = move(forward);
  return { position: sub(scene.pivot, times(f, distance)), forward: f, right: move(right), up: move(up), roll, away };
}

// A point in parsecs to screen units (radians of view; y grows downwards).
export function project(cam, point) {
  const d = sub(point, cam.position);
  const x = dot(d, cam.right);
  const y = dot(d, cam.up);
  const off = Math.hypot(x, y);
  const k = off === 0 ? 0 : Math.atan2(off, dot(d, cam.forward)) / off;
  return rotate([[x * k, -y * k]], cam.roll)[0];
}

// The stars seen from `view`, in the flat figure's own units: centred, and
// scaled by one factor to fit the box the flat figure fills. From the Sun
// (yaw = pitch = 0) this is projectStars() exactly.
export function viewChart(scene, view, chart) {
  const cam = camera(scene, view);
  const points = scene.stars.map((s) => project(cam, s.position));
  const box = bounds(points);
  const flat = bounds(chart);
  const scale = Math.min((flat.maxX - flat.minX) / (box.maxX - box.minX), (flat.maxY - flat.minY) / (box.maxY - box.minY));
  return points.map(([x, y]) => [(x - (box.minX + box.maxX) / 2) * scale, (y - (box.minY + box.maxY) / 2) * scale]);
}

// How round a cloud of points is: 0 for a straight streak, 1 for a disc.
export function roundness(points) {
  const n = points.length;
  const mx = points.reduce((a, p) => a + p[0], 0) / n;
  const my = points.reduce((a, p) => a + p[1], 0) / n;
  let xx = 0, yy = 0, xy = 0;
  for (const [x, y] of points) {
    xx += (x - mx) ** 2;
    yy += (y - my) ** 2;
    xy += (x - mx) * (y - my);
  }
  const root = Math.hypot(xx - yy, 2 * xy);
  return (xx + yy - root) / (xx + yy + root);
}

// Mean distance the stars are from their places in the chart, as a share of the
// chart's longer side.
export function scatter(points, chart) {
  const flat = bounds(chart);
  const span = Math.max(flat.maxX - flat.minX, flat.maxY - flat.minY);
  return points.reduce((a, p, i) => a + Math.hypot(p[0] - chart[i][0], p[1] - chart[i][1]), 0) / points.length / span;
}

export const MIN_SCATTER = 0.12;
export const MIN_ROUNDNESS = 0.06;

// A random viewpoint that looks clearly unlike the chart, without squashing the
// stars into a streak.
export function randomView(scene, chart, random = Math.random) {
  const sign = () => (random() < 0.5 ? -1 : 1);
  for (let attempt = 0; attempt < 40; attempt++) {
    const view = { yaw: sign() * (35 + random() * 40) * RAD, pitch: sign() * random() * 35 * RAD };
    const points = viewChart(scene, view, chart);
    if (scatter(points, chart) >= MIN_SCATTER && roundness(points) >= MIN_ROUNDNESS) return view;
  }
  return { yaw: 55 * RAD, pitch: 20 * RAD };
}
