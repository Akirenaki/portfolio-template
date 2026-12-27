// The homepage's tool orbit: how close each item sits, how fast it goes and
// which way. Plain functions, so Node can test them.
//
//   points    = for each project using it: scale × √months × recency
//   closeness = points / FULL_POINTS, at most 1

export const SCALE_POINTS = { flagship: 3, standard: 2, mini: 1 };
// About two flagship projects of six months each.
export const FULL_POINTS = 15;
export const MAX_MONTHS = 12;
// Below this closeness the line to the centre is dashed.
export const DASH_BELOW = 0.35;
export const REVERSE_SHARE = 0.3;

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

// "Aug 2026" -> months since year 0, or null.
function monthIndex(text) {
  const match = /([A-Za-z]{3})[A-Za-z]*\.?\s+(\d{4})/.exec(text ?? "");
  const month = match ? MONTHS.indexOf(match[1].toLowerCase()) : -1;
  return month < 0 ? null : Number(match[2]) * 12 + month;
}

// `now` is an ISO date. A date range that cannot be read counts as one month,
// just ended.
export function projectPoints(project, now) {
  const today = Number(now.slice(0, 4)) * 12 + Number(now.slice(5, 7)) - 1;
  const [from, to] = String(project.dateRange ?? "").split(/\s[-–—]\s/);
  const start = monthIndex(from) ?? today;
  const ongoing = /present/i.test(to ?? "");
  const end = ongoing ? today : (monthIndex(to) ?? start);
  const months = Math.min(MAX_MONTHS, Math.max(1, end - start + 1));
  const recency = ongoing ? 1 : 0.5 ** (Math.max(0, today - end) / 12);
  return (SCALE_POINTS[project.scale] ?? 1) * Math.sqrt(months) * recency;
}

export const closeness = (points) => Math.min(1, points / FULL_POINTS);

// Kepler's third law: the period grows as radius ** 1.5.
export const period = (radius, inner, innerSeconds = 16) => innerSeconds * (radius / inner) ** 1.5;

// +1 (counterclockwise) or -1 for `count` items in order of distance: exactly
// REVERSE_SHARE of them go clockwise, chosen at random, never two neighbours.
export function directions(count, random = Math.random) {
  const reversed = Math.min(Math.round(count * REVERSE_SHARE), Math.ceil(count / 2));
  // Choose among count - reversed + 1 slots, then push each choice one further
  // along per choice before it, which keeps a gap between them.
  const slots = Array.from({ length: count - reversed + 1 }, (_, i) => i);
  const chosen = Array.from({ length: reversed }, () => slots.splice(Math.floor(random() * slots.length), 1)[0]);
  const picked = new Set(chosen.sort((a, b) => a - b).map((slot, i) => slot + i));
  return Array.from({ length: count }, (_, i) => (picked.has(i) ? -1 : 1));
}
