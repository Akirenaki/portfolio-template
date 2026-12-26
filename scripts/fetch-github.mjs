// Snapshot of the GitHub contribution graph and languages, written to
// src/data/generated/github.json (git-ignored). Runs before `dev` and `build`.
// The token (GITHUB_TOKEN, from the environment or .env.local) stays on this
// machine. Without one, only the public languages are fetched, because GitHub
// requires a token for the contribution graph. Sample figures are never shown.
// A build removes the file on failure; `--keep` (used by `dev`) leaves the last
// real snapshot in place.
import { mkdir, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { profile } from "../src/data/profile.js";

const OUT = fileURLToPath(new URL("../src/data/generated/github.json", import.meta.url));
try {
  process.loadEnvFile(fileURLToPath(new URL("../.env.local", import.meta.url)));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const token = process.env.GITHUB_TOKEN;
const keep = process.argv.includes("--keep");
const user = profile.contact.github.label;
const LEVELS = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

async function api(url, init = {}) {
  const res = await fetch(url, {
    ...init,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), "User-Agent": "portfolio-build", Accept: "application/vnd.github+json" },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).pathname}`);
  return res.json();
}

async function contributions() {
  const query = `query($user: String!) { user(login: $user) { contributionsCollection { contributionCalendar {
    totalContributions weeks { contributionDays { date contributionLevel } } } } } }`;
  const body = await api("https://api.github.com/graphql", { method: "POST", body: JSON.stringify({ query, variables: { user } }) });
  const calendar = body.data?.user?.contributionsCollection.contributionCalendar;
  if (!calendar) throw new Error(body.errors?.[0]?.message ?? "no contribution data");
  const days = calendar.weeks.flatMap((week) => week.contributionDays);
  return {
    total: calendar.totalContributions,
    first: days[0].date,
    last: days.at(-1).date,
    weeks: calendar.weeks.map((week) => week.contributionDays.map((day) => LEVELS[day.contributionLevel])),
  };
}

async function languages() {
  const bytes = {};
  for (let page = 1; ; page++) {
    const repos = await api(`https://api.github.com/users/${user}/repos?per_page=100&page=${page}`);
    for (const repo of repos.filter((r) => !r.fork)) {
      for (const [name, size] of Object.entries(await api(repo.languages_url))) bytes[name] = (bytes[name] ?? 0) + size;
    }
    if (repos.length < 100) break;
  }
  const total = Object.values(bytes).reduce((sum, n) => sum + n, 0);
  const share = (n) => Math.round((n / total) * 1000) / 10;
  const sorted = Object.entries(bytes).sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, 6).map(([name, n]) => ({ name, percent: share(n) }));
  const rest = sorted.slice(6).reduce((sum, [, n]) => sum + n, 0);
  return share(rest) > 0 ? [...top, { name: "Other", percent: share(rest) }] : top;
}

if (!keep) await rm(OUT, { force: true });
if (/^your-/i.test(user)) {
  console.log("GitHub panel: no GitHub user set, so the panel is left out.");
} else {
  try {
    const graph = token ? await contributions() : {};
    const data = { user, ...graph, languages: await languages() };
    await mkdir(fileURLToPath(new URL(".", `file://${OUT}`)), { recursive: true });
    await writeFile(OUT, JSON.stringify(data));
    console.log(`GitHub panel: ${data.total ?? "no"} contributions, ${data.languages.length} languages.`);
    if (!token) console.log("Add GITHUB_TOKEN to .env.local to show the contribution graph.");
  } catch (error) {
    console.warn(`${process.env.GITHUB_ACTIONS ? "::warning::" : "Warning: "}GitHub data not fetched: ${error.message}`);
  }
}
