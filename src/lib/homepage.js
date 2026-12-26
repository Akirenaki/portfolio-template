// What the homepage shows, and the date maths behind the experience timeline.
// Imported by plain Node too (scripts/check-homepage.mjs and the tests).
export const HOME_LIMIT = 3;

// `featured` decides; an entry without the field follows its CV flag.
export const onHome = (items) => items.filter((item) => item.featured ?? item.inCV);

export function featuredWarnings(sections) {
  return Object.entries(sections)
    .filter(([, items]) => items.length > HOME_LIMIT)
    .map(([name, items]) => `Homepage: ${name} has ${items.length} featured items (recommended: ${HOME_LIMIT} or fewer).`);
}

export const motifWarnings = (projects, allowed) =>
  projects
    .filter((p) => p.homepageMotif !== undefined && !allowed.includes(p.homepageMotif))
    .map((p) => `Homepage: "${p.slug}" has an unknown homepageMotif "${p.homepageMotif}" (use ${allowed.join(", ")}).`);

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function parseMonth(text) {
  const match = /^([A-Za-z]{3})[a-z]*\.?\s+(\d{4})$/.exec(text.trim());
  const month = match ? MONTHS.indexOf(match[1].toLowerCase()) : -1;
  if (month < 0) throw new Error(`Unreadable date "${text}" (expected e.g. "Jul 2026")`);
  return { year: Number(match[2]), month };
}

// "Jul 2024 - Aug 2026" or "Nov 2024 - Present", as fractional years. The start
// is the beginning of its month and the end is the end of its month.
export function parseDateRange(dateRange, now) {
  const [from, to = from] = dateRange.split(/\s+[-–]\s+/);
  const start = parseMonth(from);
  const end = /^present$/i.test(to.trim())
    ? { year: now.getUTCFullYear(), month: now.getUTCMonth() }
    : parseMonth(to);
  return { start: start.year + start.month / 12, end: end.year + (end.month + 1) / 12 };
}

// Whole years from the earliest start to the end of the current year, so the
// axis gains a column by itself each January.
export function timeline(roles, now) {
  const spans = roles.map((role) => parseDateRange(role.dateRange, now));
  const first = Math.floor(Math.min(...spans.map((s) => s.start), now.getUTCFullYear()));
  const last = Math.max(now.getUTCFullYear() + 1, Math.ceil(Math.max(...spans.map((s) => s.end), first + 1)));
  const length = last - first;
  return {
    years: Array.from({ length }, (_, i) => first + i),
    bars: spans.map((s) => ({ left: (s.start - first) / length, width: Math.max(0, s.end - s.start) / length })),
  };
}

// The other bars that share some time with bar `index`. Meeting end to start
// does not count.
export function overlaps(bars, index) {
  const a = bars[index];
  return bars.flatMap((b, i) =>
    i !== index && b.left + b.width - a.left > 1e-9 && a.left + a.width - b.left > 1e-9 ? [i] : [],
  );
}

// Where `now` falls on the axis that starts in `firstYear`, from 0 to 1.
export function axisPosition(now, firstYear, years) {
  const month = now.getUTCMonth() + (now.getUTCDate() - 1) / 31;
  return Math.min(1, Math.max(0, (now.getUTCFullYear() + month / 12 - firstYear) / years));
}
