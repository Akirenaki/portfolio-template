// Turns screenshot-style logos in /assets-src into SVGs, to keep the repository
// (and its ZIP) small.
//
//   npm run images:vectorize              convert what qualifies
//   npm run images:vectorize -- --dry-run show what would happen, change nothing
//
// It also runs at the start of `npm run images` (so on every `npm run dev` and
// `npm run build`), which means dropping a new `education-*` or `experience-*`
// screenshot into assets-src/ is all it takes.
//
// What it does, for every assets-src/**/education-* or experience-* .png/.jpg/.jpeg:
//   1. Traces it into a flat-colour SVG next to the original (same basename).
//   2. Keeps the SVG only if it passes two checks, otherwise leaves the raster
//      alone and the normal WebP/JPG pipeline (build-images.mjs) handles it:
//        - it looks like flat artwork: the SVG, rendered back to pixels, stays
//          close to the source and needs only a modest number of shapes;
//        - size: the SVG, gzipped (which is how git and a ZIP store it), is
//          smaller than the raster file.
//      Flat logos and crests pass; photographs and scans fail and stay raster.
//   3. Rewrites the "/assets/..." references in src/ from the old extension to .svg.
//   4. Moves the original into /assets-archive (git-ignored; this script adds the
//      line to .gitignore before creating the folder) instead of deleting it, and
//      removes the stale generated copies from public/assets. Empty
//      assets-archive/ whenever you like.
//
// An .svg that already exists beside a raster of the same name (such as the
// hand-edited education crests) is never overwritten; the pair is skipped with a
// warning so the two files cannot fight over one output name.
//
// Tracing is done by imagetracerjs (pure JavaScript, no native binary beyond
// sharp, which the project already uses). The screenshots are JPEG-noisy, so the
// colours are cleaned first: sharp quantises to 16 colours, then rarely used or
// near-identical colours (mostly anti-aliasing fringes) are merged away. The
// tracer then only ever sees the few colours that really are in the logo.

import { readdir, readFile, writeFile, mkdir, rename, copyFile, unlink, stat } from "node:fs/promises";
import { join, dirname, relative, extname, basename } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import sharp from "sharp";
import ImageTracer from "imagetracerjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const SRC_ROOT = join(ROOT, "assets-src");
const CODE_ROOT = join(ROOT, "src");
const OUT_ROOT = join(ROOT, "public", "assets");
const ARCHIVE_DIR = "assets-archive"; // must be listed in .gitignore (ensured below)

// Which sources qualify. Only these name prefixes are ever touched: project
// banners, award photos, the portrait and the navbar logo stay raster.
export const CANDIDATE = /^(education|experience)-.+\.(png|jpe?g)$/i;

// Tracing knobs. The screenshots are about 340-780px; tracing at 500px keeps
// the path data small and the curves smooth, and the SVG scales freely anyway.
const TRACE_SIDE = 500;
const PATHOMIT = 16; // drop traced specks shorter than this many points
const LINE_TOLERANCE = 1; // curve-fitting error allowed by the tracer
const MIN_COLOR_SHARE = 0.004; // merge colours covering less than 0.4% of the image
const MERGE_DISTANCE = 40; // merge colours closer than this (RGB distance)

// "Is this flat artwork?" gates. Both are heuristics, calibrated on the logos
// and on the photos, scans and screenshots already in assets-src:
//   - MAX_BAD_PIXELS: share of pixels whose rendered colour is off by more than
//     60/255 from the source. Logos land at 0.5-1.2%; photos and busy scans at 1.6-3.7%.
//   - MAX_PATHS: how many shapes the trace needed. Logos need 130-180; photos,
//     portraits and certificates need 340-650.
// A photo that slips through is still only a smaller, posterised copy, and its
// original is waiting in assets-archive/ to be restored.
const MAX_BAD_PIXELS = 0.015;
const MAX_PATHS = 260;

// ---------------------------------------------------------------------------
// Pure helpers (exported so scripts/vectorize-sources.test.mjs can cover them)

// "/assets/credentials/experience-x.jpg" -> same path with .svg, wherever it appears in `text`.
export function rewriteReferences(text, relPath) {
  const from = `assets/${relPath}`;
  const to = `assets/${relPath.replace(/\.[^./]+$/, ".svg")}`;
  const count = text.split(from).length - 1;
  return { text: count ? text.replaceAll(from, to) : text, count };
}

// Returns .gitignore text guaranteed to contain `entry` on a line of its own.
export function withIgnoreEntry(gitignore, entry) {
  const lines = gitignore.split(/\r?\n/).map((l) => l.trim());
  if ([entry, `${entry}/`, `/${entry}`, `/${entry}/`].some((form) => lines.includes(form))) return gitignore;
  const sep = gitignore === "" || gitignore.endsWith("\n") ? "" : "\n";
  return (
    `${gitignore}${sep}\n# Originals moved here by scripts/vectorize-sources.mjs after they become SVGs.\n` +
    `# Local safety copy only; delete the contents whenever you like.\n${entry}/\n`
  );
}

// Merges a 16-colour quantised image down to the colours that really matter.
// `pixels` is RGBA raw data whose colours all come from a small palette.
export function mergePalette(pixels, minShare = MIN_COLOR_SHARE, mergeDistance = MERGE_DISTANCE) {
  const total = pixels.length / 4;
  const index = new Map();
  const colors = [];
  const ids = new Int32Array(total);
  for (let i = 0, p = 0; i < pixels.length; i += 4, p++) {
    const key = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2];
    let id = index.get(key);
    if (id === undefined) {
      id = colors.length;
      index.set(key, id);
      colors.push({ r: pixels[i], g: pixels[i + 1], b: pixels[i + 2], n: 0 });
    }
    colors[id].n++;
    ids[p] = id;
  }

  let live = colors.map((c, i) => ({ ...c, members: [i] }));
  const dist = (a, b) => Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
  for (;;) {
    let best = null;
    for (const a of live) {
      for (const b of live) {
        if (a === b || a.n > b.n) continue; // always fold the smaller colour into the larger
        const d = dist(a, b);
        if ((a.n / total < minShare || d < mergeDistance) && (!best || d < best.d)) best = { a, b, d };
      }
    }
    if (!best || live.length <= 2) break;
    const { a, b } = best;
    const n = a.n + b.n;
    b.r = Math.round((a.r * a.n + b.r * b.n) / n);
    b.g = Math.round((a.g * a.n + b.g * b.n) / n);
    b.b = Math.round((a.b * a.n + b.b * b.n) / n);
    b.n = n;
    b.members.push(...a.members);
    live = live.filter((c) => c !== a);
  }

  const remap = new Int32Array(colors.length);
  live.forEach((c, i) => c.members.forEach((m) => (remap[m] = i)));
  const out = Buffer.alloc(pixels.length);
  for (let p = 0; p < total; p++) {
    const c = live[remap[ids[p]]];
    out[p * 4] = c.r;
    out[p * 4 + 1] = c.g;
    out[p * 4 + 2] = c.b;
    out[p * 4 + 3] = 255;
  }
  return { pixels: out, palette: live.map(({ r, g, b }) => ({ r, g, b, a: 255 })) };
}

// ---------------------------------------------------------------------------
// Tracing

// Returns { svg, width, height, colors, paths, bad } for one raster file.
export async function traceToSvg(srcPath) {
  // Transparent screenshots are flattened onto white, like the rest of the pipeline does.
  const flat = await sharp(srcPath)
    .flatten({ background: "#ffffff" })
    .resize({ width: TRACE_SIDE, height: TRACE_SIDE, fit: "inside", withoutEnlargement: true })
    .median(3) // softens JPEG block noise before quantising
    .png()
    .toBuffer();

  const quantised = await sharp(flat).png({ palette: true, colors: 16, dither: 0, effort: 10 }).toBuffer();
  const { data, info } = await sharp(quantised).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { pixels, palette } = mergePalette(data);

  let svg = ImageTracer.imagedataToSVG(
    { width: info.width, height: info.height, data: pixels },
    {
      pal: palette,
      numberofcolors: palette.length,
      colorsampling: 0, // use `pal` exactly, do not re-quantise
      colorquantcycles: 1,
      pathomit: PATHOMIT,
      ltres: LINE_TOLERANCE,
      qtres: LINE_TOLERANCE,
      roundcoords: 1,
      blurradius: 0,
      strokewidth: 0,
      viewbox: true,
      desc: false,
    }
  );
  // Scalable, with no fixed pixel size (the viewBox stays). The page sets the size through CSS.
  svg = svg.replace(/ width="[\d.]+" height="[\d.]+"/, "");

  // Fidelity: render the SVG back and count the pixels that differ visibly from
  // the (resized, flattened) source.
  const rendered = await sharp(Buffer.from(svg), { density: 96 })
    .resize({ width: info.width, height: info.height, fit: "fill" })
    .flatten({ background: "#ffffff" })
    .removeAlpha()
    .raw()
    .toBuffer();
  const reference = await sharp(flat).removeAlpha().raw().toBuffer();
  let bad = 0;
  for (let i = 0; i < reference.length; i += 3) {
    const d = Math.max(
      Math.abs(reference[i] - rendered[i]),
      Math.abs(reference[i + 1] - rendered[i + 1]),
      Math.abs(reference[i + 2] - rendered[i + 2])
    );
    if (d > 60) bad++;
  }

  return {
    svg,
    width: info.width,
    height: info.height,
    colors: palette.length,
    paths: (svg.match(/<path/g) || []).length,
    bad: bad / (reference.length / 3),
  };
}

// ---------------------------------------------------------------------------
// File handling

async function collect(dir) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await collect(full)));
    else if (CANDIDATE.test(entry.name)) found.push(full);
  }
  return found;
}

async function exists(path) {
  return stat(path).then(() => true, () => false);
}

async function ensureIgnored() {
  const file = join(ROOT, ".gitignore");
  const current = await readFile(file, "utf8").catch(() => "");
  const next = withIgnoreEntry(current, ARCHIVE_DIR);
  if (next !== current) await writeFile(file, next);
}

async function sourceFiles(dir) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await sourceFiles(full)));
    else if (/\.(jsx?|mjs|json)$/i.test(entry.name)) found.push(full);
  }
  return found;
}

async function updateReferences(relPath) {
  let replaced = 0;
  for (const file of await sourceFiles(CODE_ROOT)) {
    const before = await readFile(file, "utf8");
    const { text, count } = rewriteReferences(before, relPath);
    if (count) {
      await writeFile(file, text);
      replaced += count;
    }
  }
  return replaced;
}

async function archive(srcPath, relPath) {
  let dest = join(ROOT, ARCHIVE_DIR, relPath);
  if (await exists(dest)) {
    const ext = extname(dest);
    dest = `${dest.slice(0, -ext.length)}-${Date.now()}${ext}`;
  }
  await mkdir(dirname(dest), { recursive: true });
  try {
    await rename(srcPath, dest);
  } catch {
    await copyFile(srcPath, dest); // rename can fail across drives
    await unlink(srcPath);
  }
  return relative(ROOT, dest).replaceAll("\\", "/");
}

// build-images.mjs wrote .jpg/.webp (or .png) copies of the raster into
// public/assets. They are generated and git-ignored; drop them so they do not linger.
async function removeStaleOutputs(relPath) {
  const base = join(OUT_ROOT, relPath.replace(/\.[^./]+$/, ""));
  for (const ext of [".jpg", ".jpeg", ".png", ".webp"]) await unlink(base + ext).catch(() => {});
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const candidates = (await exists(SRC_ROOT)) ? await collect(SRC_ROOT) : [];
  if (candidates.length === 0) {
    console.log("vectorize: nothing to convert");
    return;
  }

  let converted = 0;
  let kept = 0;
  let skipped = 0;
  for (const srcPath of candidates.sort()) {
    const relPath = relative(SRC_ROOT, srcPath).replaceAll("\\", "/");
    const svgRel = relPath.replace(/\.[^./]+$/, ".svg");
    const svgPath = join(SRC_ROOT, svgRel);

    if (await exists(svgPath)) {
      console.log(`  vectorize: ${relPath} skipped, ${basename(svgRel)} already exists (rename one of them)`);
      skipped++;
      continue;
    }

    const rasterBytes = (await stat(srcPath)).size;
    const { svg, colors, paths, bad } = await traceToSvg(srcPath);
    const svgBytes = gzipSync(svg).length;
    const kb = (n) => `${(n / 1024).toFixed(1)} KB`;

    const flat = bad <= MAX_BAD_PIXELS && paths <= MAX_PATHS;
    if (!flat || svgBytes >= rasterBytes) {
      const why = flat
        ? "the SVG would not be smaller"
        : `it is not flat artwork (${paths} shapes, ${(bad * 100).toFixed(1)}% of pixels off)`;
      console.log(`  vectorize: ${relPath} kept as raster, ${why}`);
      kept++;
      continue;
    }

    if (dryRun) {
      console.log(`  vectorize: ${relPath} would become ${basename(svgRel)} (${colors} colors, ${kb(rasterBytes)} -> ${kb(svgBytes)} gzipped)`);
      converted++;
      continue;
    }

    await ensureIgnored(); // before the archive folder exists, never after
    await writeFile(svgPath, svg);
    const refs = await updateReferences(relPath);
    const archived = await archive(srcPath, relPath);
    await removeStaleOutputs(relPath);
    console.log(
      `  vectorize: ${relPath} -> ${basename(svgRel)} (${colors} colors, ${kb(rasterBytes)} -> ${kb(svgBytes)} gzipped), ` +
        `${refs} reference${refs === 1 ? "" : "s"} updated, original moved to ${archived}`
    );
    if (refs === 0) {
      console.log(`    note: nothing in src/ pointed at /assets/${relPath}; update any reference by hand`);
    }
    converted++;
  }
  console.log(
    `vectorize: ${converted} ${dryRun ? "would convert" : "converted"}, ${kept} kept as raster, ${skipped} skipped`
  );
}

// Only run when executed directly, not when the tests import the helpers.
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error("vectorize: failed:", err);
    process.exit(1);
  });
}
