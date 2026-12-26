# Portfolio template

A statically generated React portfolio and publishing site: home, about, work
(projects with filters and case studies), writing (essays, stories and notes
with generated PDFs), contact, and a print-ready CV. It deploys to GitHub Pages.

<!-- attribution:start -->
This repository is generated from Renee Astraea (Raden Bagus Narendra Tsaqiif Aryasuta Maldini)'s portfolio website: https://akirenaki.github.io/
The source code of the original portfolio is available at https://github.com/Akirenaki/Akirenaki.github.io/
<!-- attribution:end -->

Everything you see is **placeholder content**. Replace it with your own before
you publish.

## Getting started

1. Click **Use this template** on GitHub, or clone the repository.
2. `npm ci`, then `npm run dev` to run the site locally.
3. Replace the placeholder content (see below), then push to `main`.
4. In your repository's **Settings → Pages**, set the source to **GitHub Actions**.

The GitHub Pages build detects the repository path automatically, so project
sites work at `https://username.github.io/repository/` as well as user sites at
the domain root. `npm run dev` continues to use the root path locally.

## What to replace

All of your content lives in a few places; the components and styling need no edits.

| Where | What it holds |
| --- | --- |
| `src/data/profile.js` | Names, bio, contact links, education, languages |
| `src/data/projects.js` | Project cards, filters and case studies (the `projects` array) |
| `src/data/writing.js` | Essay and story metadata (the `writing` array) |
| `src/data/writing-taxonomy.js` | Writing tags; delete the ones you do not use |
| `src/data/experience.js`, `awards.js`, `cv.js` | Experience, awards, certifications; each has `inCV` (and `CVDescription`) to control the CV |
| `src/data/companion.js` | The questions the floating guide answers |
| `src/writing/` | Markdown source for each essay, story and note |
| `assets-src/` | Your portrait, logo, link-preview image and credential images |

The files in `src/data/` start with comments that explain every field.

The filters on `/work` are kept in the address
(`/work?framework=react&language=sql`), so a filtered view can be shared.

Search needs no setup. The navbar search indexes whatever is in `src/data/` and
`src/writing/` automatically, shows locked items by title only, and never indexes
contact details or the floating guide's questions.

## Settings you must change before publishing

- **`src/lib/seo.js`**: set `SITE_ORIGIN` and `SITE_NAME`, and update the
  structured data (job title, description, profile links).
- **`public/robots.txt`**: replace the sitemap address.
- **`src/pages/Contact.jsx`**: set `FORMSPREE_FORM_ID` to your own
  [Formspree](https://formspree.io) form, or remove the form. Until you do,
  the form will not work.
- **Analytics**: the site ships with none. To enable cookieless
  [GoatCounter](https://www.goatcounter.com) counting, set `GOATCOUNTER_URL`
  in `src/root.jsx` and `COUNTER_URL` in `src/components/VisitorCount.jsx`.
- **`src/pages/Home.jsx`** and **`src/data/companion.js`**: replace the
  `YOUR-USERNAME/YOUR-REPO` source-code links with your own repository.
- **`src/components/Footer.jsx`** and **`CONTENT-NOTICE.md`**: the footer
  describes a licence split of "code under MIT, content all rights reserved".
  Keep it, or change it to the terms you actually want for your own content.

## Licence

The source code is under the MIT licence (see `LICENSE`; keep that notice with
your copy). The placeholder text and sample images are free to replace or reuse.
Your own content is yours: nothing in this repository gives anyone rights to it.
