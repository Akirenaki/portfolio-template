import { readdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getGitHubPagesBase } from "./github-pages-base.js";

const CLIENT = fileURLToPath(new URL("../build/client/", import.meta.url));
const base = getGitHubPagesBase(process.env.GITHUB_REPOSITORY);

if (!base) {
  console.log("pages: root site; no output path adjustment needed");
  process.exit(0);
}

const nested = path.join(CLIENT, base.slice(1));
const nestedStat = await stat(nested).catch(() => null);
if (!nestedStat?.isDirectory()) {
  throw new Error(`pages: expected prerendered project-site output at ${nested}`);
}

for (const entry of await readdir(nested)) {
  const source = path.join(nested, entry);
  const destination = path.join(CLIENT, entry);
  const destinationStat = await stat(destination).catch(() => null);

  if (destinationStat) {
    if (entry !== "index.html" || !destinationStat.isFile()) {
      throw new Error(`pages: cannot flatten ${source}; ${destination} already exists`);
    }

    const fallback = path.join(CLIENT, "__spa-fallback-root.html");
    if (await stat(fallback).catch(() => null)) {
      throw new Error(`pages: cannot preserve the existing root fallback at ${fallback}`);
    }
    await rename(destination, fallback);
  }

  await rename(source, destination);
}

await rm(nested, { recursive: true });
console.log(`pages: flattened prerendered output for ${base}`);
