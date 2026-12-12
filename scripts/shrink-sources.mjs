// Makes slim working copies of your image originals for scripts/build-images.mjs.
//
//   node scripts/shrink-sources.mjs <originals-folder> <output-folder>
//   npm run images:shrink -- <originals-folder> assets-src
//
// Why: build-images.mjs only ever writes images 256-1536px wide (see
// scripts/image-widths.mjs), so keeping 4000px scans in git costs space and
// buys nothing. Each working copy is capped at twice the width the pipeline
// will finally write (three times for the logo, which is cropped first), so the
// pipeline still has headroom to resize from. Smaller images are never enlarged.
//
// The originals folder is only read, never modified. The output folder must not
// exist or must be empty, which stops a half-merged assets-src (see below).
// Files that are not images (such as assets-src/README.md) are copied across
// unchanged, so the output folder is a complete replacement for assets-src.
//
// Naming: every PNG except the logo becomes a high-quality JPEG, and ".jpeg"
// becomes ".jpg". That is safe because build-images.mjs names its outputs from
// the basename alone (x.png and x.jpg both give x.jpg + x.webp), and none of the
// current sources has transparency. Two sources with the same basename but
// different extensions would therefore collide, so this script refuses to run
// if it finds that. The logo stays a PNG: its transparency is derived from its
// white background by build-images.mjs.

import { readdir, mkdir, stat, copyFile } from "node:fs/promises";
import { join, dirname, extname, relative, resolve } from "node:path";
import sharp from "sharp";
import { widthFor } from "./image-widths.mjs";

const JPEG_QUALITY = 90; // build-images.mjs re-encodes at 82 (jpg) / 80 (webp)
const isLogo = (rel) => /^logo\.[^.]+$/.test(rel);
const headroom = (rel) => (isLogo(rel) ? 3 : 2);

// Returns { images, others }: the files to shrink, and everything else worth keeping.
const JUNK = /^(\..*|thumbs\.db|desktop\.ini)$/i; // hidden files and Windows folder debris

async function collect(dir) {
  const found = { images: [], others: [] };
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name.startsWith(".")) continue;
      const sub = await collect(full);
      found.images.push(...sub.images);
      found.others.push(...sub.others);
    } else if (/\.(jpe?g|png)$/i.test(entry.name)) found.images.push(full);
    else if (!JUNK.test(entry.name)) found.others.push(full);
  }
  return found;
}

async function main() {
  const [inArg, outArg] = process.argv.slice(2);
  if (!inArg || !outArg) {
    console.error("usage: node scripts/shrink-sources.mjs <originals-folder> <output-folder>");
    process.exit(1);
  }
  const inDir = resolve(inArg);
  const outDir = resolve(outArg);
  if (inDir === outDir) throw new Error("input and output folders must be different");

  await stat(inDir).catch(() => {
    throw new Error(`originals folder not found: ${inDir}`);
  });
  const existing = await readdir(outDir).catch(() => []);
  if (existing.length > 0) {
    throw new Error(
      `${outDir} already has files in it. Move or delete it first: merging a new set into an old\n` +
        "assets-src leaves stale .png files beside the new .jpg ones, and build-images.mjs\n" +
        "would then write both to the same output file."
    );
  }

  // Work out every destination first, so a collision aborts before anything is written.
  const plan = new Map();
  const { images, others } = await collect(inDir);
  for (const src of images) {
    const rel = relative(inDir, src).replaceAll("\\", "/");
    const keepPng = isLogo(rel) && extname(rel).toLowerCase() === ".png";
    const outRel = keepPng ? rel : rel.replace(/\.[^.]+$/, ".jpg");
    if (plan.has(outRel)) {
      throw new Error(`"${plan.get(outRel).rel}" and "${rel}" would both become "${outRel}"; rename one`);
    }
    plan.set(outRel, { src, rel, keepPng });
  }
  if (plan.size === 0) throw new Error(`no .jpg/.jpeg/.png files found in ${inDir}`);

  let bytesIn = 0;
  let bytesOut = 0;
  for (const [outRel, { src, rel, keepPng }] of [...plan].sort()) {
    const dest = join(outDir, outRel);
    await mkdir(dirname(dest), { recursive: true });
    const pipeline = sharp(src).resize({
      width: widthFor(rel) * headroom(rel),
      withoutEnlargement: true,
    });
    const info = keepPng
      ? await pipeline.png({ compressionLevel: 9 }).toFile(dest)
      : await pipeline
          .flatten({ background: "#ffffff" })
          .jpeg({ quality: JPEG_QUALITY, mozjpeg: true })
          .toFile(dest);
    const before = (await stat(src)).size;
    bytesIn += before;
    bytesOut += info.size;
    console.log(`  ${rel}: ${(before / 1024).toFixed(0)}kb -> ${(info.size / 1024).toFixed(0)}kb (${info.width}px wide)`);
  }
  for (const src of others) {
    const rel = relative(inDir, src);
    await mkdir(dirname(join(outDir, rel)), { recursive: true });
    await copyFile(src, join(outDir, rel));
    console.log(`  ${rel.replaceAll("\\", "/")}: copied unchanged`);
  }
  const mb = (n) => (n / 1048576).toFixed(1);
  console.log(`shrink: ${plan.size} images, ${mb(bytesIn)} MB -> ${mb(bytesOut)} MB in ${outDir}`);
}

main().catch((err) => {
  console.error("shrink: failed:", err.message);
  process.exit(1);
});
