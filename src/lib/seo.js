import { getGitHubPagesBase } from "../../scripts/github-pages-base.js";

// Vite exposes its configured base in the browser build. Node scripts use the
// repository name from GitHub Actions instead.
const viteBase = import.meta.env?.BASE_URL;
const siteBase = viteBase ?? `${getGitHubPagesBase(
  typeof process === "undefined" ? undefined : process.env.GITHUB_REPOSITORY,
)}/`;

export const SITE_ORIGIN = "https://YOUR-USERNAME.github.io"; // TEMPLATE: set your own address
export const SITE_BASE = siteBase.replace(/\/+$/, "");
export const SITE_URL = `${SITE_ORIGIN}${SITE_BASE}/`;
export const DEFAULT_OG_IMAGE = `${SITE_URL}assets/og-image.jpg`;
export const SITE_NAME = "Your Name"; // TEMPLATE: set your own name
// The full legal name, kept in step with profile.nameLegal. It is written out
// here rather than imported so scripts/build-sitemap.mjs (plain Node) can keep
// loading this file without pulling in the rest of the profile data.
export const LEGAL_NAME = "Your Full Legal Name"; // TEMPLATE: set your own legal name
// Home title: both names in one <title>, because that is the strongest on-page
// signal for a search on either name. 61 characters, so Google may clip the
// closing bracket in the results page; the full title is still indexed.
const HOME_TITLE = `${SITE_NAME} (${LEGAL_NAME})`;

// Every page is prerendered to <path>/index.html, and GitHub Pages answers a
// request for "/work" with a 301 to "/work/". Canonical, og:url and the
// sitemap must all name the URL that actually returns 200 (the slashed one),
// otherwise the canonical points at a URL that redirects somewhere else.
export function pageUrl(path = "/") {
  const clean = path.replace(/^\/+|\/+$/g, "");
  return clean ? `${SITE_URL}${clean}/` : SITE_URL;
}

// Site-wide structured data. This used to live in root.jsx's own `meta`
// export, but React Router does NOT merge a parent route's meta into a leaf
// route's: as soon as a leaf exports `meta` (every page here does), the
// root's array is discarded. The build output confirmed it - no og:image,
// no twitter:card and no JSON-LD on any page. So the shared tags are added
// here, inside buildMeta, which every page already calls.
const SITE_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${SITE_URL}#person`,
      name: SITE_NAME,
      // Every spelling of the name a searcher might use, so Google can tie them
      // to this one Person entity.
      alternateName: "Your Full Legal Name",
      url: SITE_URL,
      image: `${SITE_URL}assets/portrait.jpg`,
      jobTitle: "Your Job Title",
      description: "A one- or two-sentence description of who you are and what you do.",
      sameAs: [
        // TEMPLATE: your own profile addresses.
        "https://github.com/your-username",
        "https://www.linkedin.com/in/your-profile/",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}#website`,
      url: SITE_URL,
      name: `${SITE_NAME}’ Portfolio Site`,
      inLanguage: "en",
      publisher: { "@id": `${SITE_URL}#person` },
    },
  ],
};

// ProfilePage markup for the pages that are about the person (Home and About).
// It tells Google which entity the page is about, via the shared #person id.
export function profilePageJsonLd(path) {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${pageUrl(path)}#profilepage`,
    url: pageUrl(path),
    name: HOME_TITLE,
    inLanguage: "en",
    isPartOf: { "@id": `${SITE_URL}#website` },
    mainEntity: { "@id": `${SITE_URL}#person` },
  };
}

export function breadcrumbJsonLd(crumbs) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: c.item,
    })),
  };
}

// Article markup for a /writing/<slug> page. dateModified comes from the
// entry's own last-edited stamp (ISO 8601 with its +07:00 offset). No
// datePublished: the site doesn't record one, and inventing it would be worse
// than leaving it out.
export function articleJsonLd({ headline, description, path, inLanguage, wordCount, dateModified }) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${pageUrl(path)}#article`,
    headline,
    description,
    inLanguage,
    wordCount,
    dateModified,
    url: pageUrl(path),
    mainEntityOfPage: pageUrl(path),
    // name and url beside the @id: some consumers do not resolve @id references.
    author: { "@id": `${SITE_URL}#person`, "@type": "Person", name: SITE_NAME, url: SITE_URL },
    publisher: { "@id": `${SITE_URL}#person` },
    isPartOf: { "@id": `${SITE_URL}#website` },
  };
}

// Called from each route's `meta` export, so the tags below are baked into
// that route's prerendered HTML (link unfurlers and crawlers never run our JS).
//   noindex - adds <meta name="robots" content="noindex"> (used for /print)
//   jsonLd  - extra JSON-LD objects for this page only (e.g. breadcrumbs)
export function buildMeta({ title, description, path = "/", noindex = false, jsonLd = [] }) {
  // Keep <title> under ~60 characters so it isn't cut off in results. The
  // legal name stays in the Person schema (alternateName) and in the page body.
  const pageTitle = title ? `${title} · ${SITE_NAME}` : HOME_TITLE;
  const socialTitle = title ? `${title} — ${SITE_NAME}` : HOME_TITLE;
  const url = pageUrl(path);

  const meta = [
    { title: pageTitle },
    { name: "author", content: SITE_NAME },
    { property: "og:title", content: socialTitle },
    { name: "twitter:title", content: socialTitle },
    { property: "og:url", content: url },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: "en_US" },
    { property: "og:image", content: DEFAULT_OG_IMAGE },
    // Must match the size scripts/build-images.mjs writes for assets-src/og-image.jpg
    // (1200 wide, source is 1408x768).
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "655" },
    { property: "og:image:alt", content: socialTitle },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:image", content: DEFAULT_OG_IMAGE },
    { "script:ld+json": SITE_JSON_LD },
    ...jsonLd.map((obj) => ({ "script:ld+json": obj })),
  ];

  if (noindex) meta.push({ name: "robots", content: "noindex" });

  if (description) {
    meta.push(
      { name: "description", content: description },
      { property: "og:description", content: description },
      { name: "twitter:description", content: description },
    );
  }

  return meta;
}
