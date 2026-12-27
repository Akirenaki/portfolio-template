// Pure maths and timing behind the homepage showcases (components/showcase).
// Nothing here knows about any particular project.

export const clamp01 = (n) => Math.min(1, Math.max(0, n));
const lerp = (a, b, t) => a + (b - a) * t;
const range = (p, from, to) => clamp01((p - from) / (to - from));
const smooth = (t) => t * t * (3 - 2 * t);

export const SHOWCASE_TYPES = ["module-tour", "resolver-pipeline", "flight-profile"];

// The showcase a project asks for, or null: then the card keeps its cover image.
export const showcaseFor = (project, showcases) => {
  const found = Object.hasOwn(showcases, project.showcase ?? "") ? showcases[project.showcase] : null;
  return found && SHOWCASE_TYPES.includes(found.type) ? found : null;
};

export const showcaseWarnings = (projects, showcases) =>
  projects
    .filter((p) => p.showcase !== undefined && !SHOWCASE_TYPES.includes(showcases[p.showcase]?.type))
    .map((p) => `Homepage: "${p.slug}" names a showcase "${p.showcase}" that data/showcases.js does not define with a known type (${SHOWCASE_TYPES.join(", ")}).`);

// ---- Scroll progress -------------------------------------------------------

// How far through a scroll-driven showcase the reader is, 0 to 1. It reads the
// page's position only; nothing here moves it.
//   sticky: the card sticks in the work stack. `naturalTop` is where the card
//           would be if it did not stick, `dwell` the empty space after it.
//   flow:   the showcase may stick inside its own `track`; the track is taller
//           than the stage by the runway.
export function scrollBounds({ sticky, viewport, navTop, naturalTop, stickTop, dwell, trackTop, trackHeight, stageHeight }) {
  const top = sticky ? naturalTop : trackTop;
  const runway = sticky ? 0 : Math.max(0, trackHeight - stageHeight);
  // Flow layouts with a runway start once most of the stage is on screen.
  const start = viewport * (sticky ? 0.45 : runway > 0 ? 0.25 : 0.6);
  const end = sticky ? stickTop - dwell * 0.85 : navTop - runway;
  return { top, start, end };
}

export function scrollProgress(metrics) {
  const { top, start, end } = scrollBounds(metrics);
  return clamp01((start - top) / Math.max(1, start - end));
}

export function scrollYForProgress(metrics, currentScrollY, targetP) {
  const { top, start, end } = scrollBounds(metrics);
  const targetTop = start - clamp01(targetP) * (start - end);
  return Math.max(0, currentScrollY + (top - targetTop));
}

// ---- Module tour -----------------------------------------------------------

// The frame shown at progress p. The last one keeps a full share, so it can be read.
export const frameAt = (p, count) => Math.min(count - 1, Math.floor(clamp01(p) * count));

// The tour keeps the end of its progress for leaving: from `LEAVE` on, it
// answers `count`, one past the last frame.
export const LEAVE = 0.9;
export const tourAt = (p, count) => (p >= LEAVE ? count : frameAt(p / LEAVE, count));

// ---- Cherenkov light -------------------------------------------------------

// A charged particle going faster than light does in a medium (speed bc, with
// b * n > 1) leaves a cone of light behind it. Each point it has passed sends
// out a circular wavefront; by the time the particle is `d` further on, that
// circle's radius is d / (b n). The cone is the line touching them all, at
// sin(halfAngle) = 1 / (b n) to the track. The particle is at (0, 0), moving
// towards +x.
export function cherenkovCone({ index = 1.33, beta = 1, length = 260, rings = 5 } = {}) {
  const sine = 1 / (beta * index);
  if (!(sine < 1)) return null; // too slow: no light
  const halfAngle = Math.asin(sine);
  const cosine = Math.cos(halfAngle);
  return {
    halfAngle,
    edge: [-length * cosine, length * sine],
    // The circles that touch the cone within its drawn length.
    circles: Array.from({ length: rings }, (_, i) => {
      const d = ((length / cosine) * (i + 1)) / rings;
      return { x: -d, r: d * sine };
    }),
  };
}

// ---- Resolver pipeline -----------------------------------------------------

// Seconds at which each thing happens. `endpoints` are tried one after another,
// then `batches` are sent one after another.
export function pipelineSchedule(endpoints, batches) {
  const box = 0.7; // after the sparkle
  const type = [1.2, 2.4];
  const link = 2.7;
  const service = 3.4; // the query's pulse arrives
  const tries = Array.from({ length: endpoints }, (_, i) => ({ start: service + 0.3 + i * 0.7, done: service + 0.7 + i * 0.7 }));
  const answered = tries.length ? tries.at(-1).done : service;
  const burst = answered + 0.3;
  const bundle = burst + 2.2;
  const archive = bundle + 0.7;
  const send = archive + 0.6;
  const sendGap = 0.9;
  const flight = 0.8; // how long one batch takes to arrive
  const badge = send + Math.max(0, batches - 1) * sendGap + flight;
  return { box, type, link, service, tries, burst, bundle, archive, send, sendGap, flight, badge, result: badge + 0.3, end: badge + 0.8 };
}

export function typedText(text, t, [from, to]) {
  return text.slice(0, Math.round(range(t, from, to) * text.length));
}

// ---- Flight profile --------------------------------------------------------

const cubic = (a, b, c, d, t) => {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
};

// A cubic Bezier that can be walked by distance, so speed is set by the easing
// alone and not by where the control points happen to be.
export function path(points) {
  const at = (t) => [0, 1].map((k) => cubic(points[0][k], points[1][k], points[2][k], points[3][k], t));
  const steps = 120;
  const lengths = [0];
  let last = at(0);
  for (let i = 1; i <= steps; i++) {
    const next = at(i / steps);
    lengths.push(lengths[i - 1] + Math.hypot(next[0] - last[0], next[1] - last[1]));
    last = next;
  }
  const length = lengths[steps];
  const tAt = (fraction) => {
    const want = clamp01(fraction) * length;
    let i = 1;
    while (i < steps && lengths[i] < want) i++;
    const span = lengths[i] - lengths[i - 1] || 1;
    return (i - 1 + (want - lengths[i - 1]) / span) / steps;
  };
  return {
    length,
    d: `M${points[0]}C${points[1]} ${points[2]} ${points[3]}`,
    point: (fraction) => at(tAt(fraction)),
    // Degrees clockwise from straight up.
    heading: (fraction) => {
      const t = tAt(fraction);
      const [x1, y1] = at(Math.max(0, t - 0.001));
      const [x2, y2] = at(Math.min(1, t + 0.001));
      return (Math.atan2(x2 - x1, y1 - y2) * 180) / Math.PI;
    },
  };
}

export const FLIGHT = { ignition: 0.04, separation: 0.36 };

// Each stage leaves the separation point, then: start speed (the upper stage
// leaves faster, which opens the gap), when it lands, when its landing burn
// starts, and how far it sat from the middle of the stacked rocket.
export const STAGES = {
  upper: { speed: 1.9, lands: 0.96, burn: 0.8, offset: 32.5 },
  booster: { speed: 0.5, lands: 0.86, burn: 0.76, offset: -21 },
};

const offsetAlong = ([x, y], degrees, by) => {
  const a = (degrees * Math.PI) / 180;
  return [x + Math.sin(a) * by, y - Math.cos(a) * by];
};

export function flightPaths(layout) {
  return { ascent: path(layout.ascent), upper: path(layout.upper), booster: path(layout.booster) };
}

// Everything on screen at progress p, from p alone, so scrolling back reverses it.
export function flightState(p, paths) {
  const rising = range(p, FLIGHT.ignition, FLIGHT.separation);
  // Slow off the pad, then faster.
  const climbed = Math.pow(rising, 1.6);
  const separated = p > FLIGHT.separation;
  const sepAngle = paths.ascent.heading(1);
  const stages = {};
  for (const [name, stage] of Object.entries(STAGES)) {
    if (!separated) {
      const angle = climbed === 0 ? 0 : paths.ascent.heading(climbed);
      const [x, y] = offsetAlong(paths.ascent.point(climbed), angle, stage.offset);
      stages[name] = { x, y, angle, flown: 0, burn: name === "booster" && p > 0.01, legs: 0, landed: false };
      continue;
    }
    const t = range(p, FLIGHT.separation, stage.lands);
    // Leaves at `speed` and arrives at rest.
    const flown = stage.speed * (t * t * t - 2 * t * t + t) + (3 * t * t - 2 * t * t * t);
    const angle = lerp(sepAngle, 0, smooth(range(t, 0.08, 0.6)));
    // The stacked offset fades as the stage settles on to its own path.
    const [x, y] = offsetAlong(paths[name].point(flown), angle, stage.offset * (1 - smooth(range(t, 0, 0.35))));
    const landed = t >= 1;
    stages[name] = {
      x,
      y,
      angle,
      flown,
      burn: !landed && (p >= stage.burn || (name === "upper" && t < 0.12)),
      legs: smooth(range(p, stage.burn - 0.04, stage.burn + 0.03)),
      landed,
    };
  }
  return {
    stages,
    climbed,
    separated,
    // A ring at the separation point, gone soon after.
    spark: separated ? 1 - range(p, FLIGHT.separation, FLIGHT.separation + 0.08) : 0,
    // Smoke at the pad, clearing as the rocket leaves.
    smoke: range(p, 0.005, 0.1) * (1 - range(p, 0.18, 0.34)),
    // Flame length, the same for the same p.
    flicker: 1 + 0.18 * Math.sin(p * 520),
  };
}
