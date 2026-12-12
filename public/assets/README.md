# Generated Assets Output

This directory (`/public/assets`) contains **automatically generated output files** created by the build-time image pipeline (`scripts/build-images.mjs`).

> [!NOTE]
> **Do not manually add or edit files here.** Original source images belong in `/assets-src`.

When you run `npm run dev`, `npm run build`, or `npm run images`, the image script reads original images from `/assets-src` and writes optimized pairs here:
- `<filename>.webp` (primary web format, optimized with Sharp)
- `<filename>.jpg` (fallback format for browsers/crawlers without WebP support; `.png` instead for the transparent logo)

### Expected Filenames in `/assets-src`
- `portrait.jpg` (hero portrait)
- `og-image.jpg` (social link preview, resized to 1200px wide; currently 1200x655)
- `logo.png` (navbar logo, white background in the source; output is transparent)
- `favicon-48.png` (transparent) and `apple-touch-icon.png` (on the paper colour, since iOS can't show transparency) are generated from `logo.png`; there is no separate source for them
- `projects/<slug>.jpg` (project card thumbnail, 16:9)
- `projects/<slug>-hero.jpg` (case-study banner/hero image, 16:9)
- `credentials/education-*.svg` (education crests; artwork only, vectors, copied through unchanged; the frame is CSS)
- `credentials/experience-*.jpg` (experience images)
- `credentials/award-*.jpg` (award images)
- `credentials/certification-*.jpg` (certification images)

