// Run from the repository root:  node scripts/fetch-hydra-parallaxes.mjs
// Writes src/data/hydra-parallaxes.json from Hipparcos-2 via VizieR. Needs Node 18 or newer.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const ENDPOINTS = [
  "https://vizier.cfa.harvard.edu/viz-bin/asu-tsv",
  "https://vizier.cds.unistra.fr/viz-bin/asu-tsv",
  "https://vizier.iucaa.in/viz-bin/asu-tsv",
  "https://vizier.inasan.ru/viz-bin/asu-tsv",
];

const { HYDRA_STARS } = await import(pathToFileURL(resolve("src/data/hydra.js")));
const hipIds = new Set(HYDRA_STARS.map(({ hip }) => hip));

async function ask(url) {
  const res = await fetch(url, {
    method: "POST",
    body: new URLSearchParams({
      "-source": "I/311/hip2",
      "-out": "HIP,Plx,e_Plx",
      "-out.max": "unlimited",
      HIP: [...hipIds].join(","),
    }),
    signal: AbortSignal.timeout(360_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const text = await res.text();
  const rows = new Map();
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*(\d+)\s+([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s+([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*$/);
    if (!match) continue;
    const hip = Number(match[1]);
    if (hipIds.has(hip)) {
      rows.set(hip, { parallaxMas: Number(match[2]), errorMas: Number(match[3]) });
    }
  }
  return rows;
}

for (const url of ENDPOINTS) {
  try {
    const byHip = await ask(url);
    const stars = HYDRA_STARS.map(({ hip, name }) => {
      const { parallaxMas, errorMas } = byHip.get(hip) ?? {};
      if (!(parallaxMas > 0)) throw new Error(`no usable Hipparcos-2 parallax for HIP ${hip}`);
      return { hip, name, parallaxMas, errorMas, distancePc: 1000 / parallaxMas };
    });
    const out = {
      source: {
        catalog: "I/311/hip2",
        title: "Hipparcos, the New Reduction (van Leeuwen, 2007)",
        bibcode: "2007A&A...474..653V",
        url: "https://cdsarc.cds.unistra.fr/viz-bin/cat/I/311",
      },
      endpoint: url,
      retrieved: new Date().toISOString().slice(0, 10),
      stars,
    };
    writeFileSync("src/data/hydra-parallaxes.json", JSON.stringify(out, null, 2) + "\n");
    console.log(`Wrote ${stars.length} stars using ${url}`);
    process.exit(0);
  } catch (error) {
    console.error(`${url}: ${error.cause?.code ?? error.message}`);
  }
}
console.error("No endpoint succeeded; nothing was written.");
process.exit(1);
