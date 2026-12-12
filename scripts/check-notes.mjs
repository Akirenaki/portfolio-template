import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseNoteFrontmatter } from "../src/lib/note-frontmatter.js";
import { awards, certifications } from "../src/data/awards.js";
import { experience } from "../src/data/experience.js";
import { PAST_REVERIE } from "../src/data/past-reverie.js";
import { LOCK_SITES } from "../src/data/lock-sites.js";
import { projects } from "../src/data/projects.js";
import { writing } from "../src/data/writing.js";
import { findContentLockProblems } from "../src/lib/content-locks.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src/writing/personal-notes");
let files;
try { files = (await readdir(root)).filter((name) => name.endsWith(".md")); }
catch (error) { if (error.code === "ENOENT") files = []; else throw error; }
const ids = new Set();
const notes = [];
for (const filename of files) {
  const id = filename.slice(0, -3);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error(`src/writing/personal-notes/${filename}: filename must be lower-case kebab-case`);
  if (ids.has(id)) throw new Error(`src/writing/personal-notes/${filename}: duplicate filename`);
  ids.add(id);
  notes.push(parseNoteFrontmatter(await readFile(path.join(root, filename), "utf8"), filename));
}
const publicQuestionSource = await readFile(new URL("../src/data/companion.js", import.meta.url), "utf8");
const publicQuestionIds = new Set([...publicQuestionSource.matchAll(/\bid:\s*"([^"]+)"/g)].map((match) => match[1]));
const aboutItems = [
  ...awards.map((item) => ({ kind: "about-item", id: item.lockId, readFirst: item.readFirst })),
  ...certifications.map((item) => ({ kind: "about-item", id: item.lockId, readFirst: item.readFirst })),
  ...experience.flatMap((item) => [
    { kind: "about-item", id: item.lockId, readFirst: item.readFirst },
    ...(item.children ?? []).map((child) => ({ kind: "about-item", id: child.lockId, readFirst: child.readFirst })),
  ]),
].filter((item) => item.readFirst !== undefined);
const lockProblems = findContentLockProblems([
  ...PAST_REVERIE.ripples.map((item) => ({ ...item, kind: "question" })),
  ...writing.filter((item) => item.readFirst !== undefined).map((item) => ({ ...item, kind: "writing", id: item.slug })),
  ...notes.filter((item) => item.readFirst !== undefined).map((item) => ({ ...item, kind: "writing" })),
  ...projects.filter((item) => item.readFirst !== undefined).map((item) => ({ ...item, kind: "work", id: item.slug })),
  ...aboutItems,
], {
  question: new Set([...publicQuestionIds, ...PAST_REVERIE.ripples.map((item) => item.id)]),
  writing: new Set([...writing.map((item) => item.slug), ...notes.map((item) => item.id)]),
  work: new Set([...projects.map((item) => item.slug), "work"]),
  about: new Set(["about"]),
  site: new Set(Object.keys(LOCK_SITES)),
});
if (lockProblems.length) throw new Error(`Invalid content locks: ${lockProblems.join("; ")}`);
console.log(`Checked ${files.length} note${files.length === 1 ? "" : "s"}.`);
