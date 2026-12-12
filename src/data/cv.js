// Content for the printable CV at /print.
//
// The CV is a curated, two-page document, not a dump of every record on the
// site. CV-specific wording and groupings live here, while selected records are
// read from the shared data files.
//
// What the CV selects is data-driven, so it cannot drift from the rest of the
// site:
//   - Projects: every project in projects.js whose `scale` is "flagship" or
//     "standard" is included automatically; "mini" projects never are. Titles,
//     date ranges and links are read from the project record. Condensed
//     wording lives in `cvProjectWording` below (optional; a project without an
//     entry falls back to its own `cv` lines, then to its `summary`).
//   - Awards: every entry in awards.js is included automatically, newest
//     first. An entry can set `cv: { title, detail }` for tighter CV wording,
//     or `cv: false` to leave it off the CV.
//   - Certifications: the entry in awards.js marked `onCV: true` is included.
//   - Test scores are read from awards.js, including any newly added records.
// Teaching, leadership and service entries and skills groups are curated here,
// because their wording and grouping differ from the full records.
//
// Spelling follows the CV brief: modelling, visualisation, organisation,
// programme, fertiliser.

import { projects } from "./projects.js";
import { awards, certifications, testScores } from "./awards.js";
import { profile } from "./profile.js";

// "Jun 2026 - Present" -> "June 2026 – Present". The shared records abbreviate
// months and use a plain hyphen; the CV prints full month names and en dashes.
const MONTHS = {
  Jan: "January",
  Feb: "February",
  Mar: "March",
  Apr: "April",
  Jun: "June",
  Jul: "July",
  Aug: "August",
  Sep: "September",
  Sept: "September",
  Oct: "October",
  Nov: "November",
  Dec: "December",
};

export function formatCvDate(text = "") {
  return text
    .replace(/\b(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec)\b/g, (m) => MONTHS[m])
    .replace(/\s+-\s+/g, " – ");
}

export const cvProfile = {
  displayName: profile.namePreferred,
  legalName: profile.nameLegal,
  headline: "Your Field · Your Specialty · Your Skill",
  summary:
    "A two- or three-sentence professional summary for the top of your CV. Say what you study or do, what you build, and what you are looking for.",
};

export const cvEducation = profile.education.map((education) => ({
  institution: education.institution,
  detail: education.degree,
  date: education.dateLabel,
}));

// Print the overall scores from awards.js; section scores stay on the About page.
export const cvTestScores = testScores.map((test) => ({
  name: test.name,
  score: `${test.value.toFixed(test.decimals)}/${test.max.toFixed(test.decimals)}`,
  date: formatCvDate(test.date),
}));

// Only these project scales appear on the CV (see SCALES in projects.js).
// Flagship projects print first, then standard ones; within a scale the order
// is the order in projects.js.
const CV_SCALES = ["flagship", "standard"];

export const LINK_LABELS = {
  repo: "Source Code",
  demo: "Demo",
  presentation: "Presentation",
  document: "Report",
  video: "Video",
};

// Optional condensed wording, keyed by project slug. `role` replaces the
// broader role string in projects.js; `bullets` replace the automatic text;
// `links` lists the project links to print, keyed by projects.js `links`
// (default: every available project link).
const cvProjectWording = {
  "example-flagship-project": {
    role: "Lead Developer",
    bullets: [
      "A condensed CV bullet describing what you built and the technology involved.",
      "A second bullet with a concrete result or detail.",
    ],
  },
  "example-standard-project": {
    role: "Developer",
    bullets: ["A condensed CV bullet for a smaller project."],
  },
};

// Fallback for a project with no condensed wording: its own CV lines from
// projects.js, or its summary if it has none.
function automaticBullets(project) {
  if (project.cv) {
    return [
      project.cv.problem && `Problem: ${project.cv.problem}`,
      project.cv.approach && `Approach: ${project.cv.approach}`,
      project.cv.impact && `Impact: ${project.cv.impact}`,
    ].filter(Boolean);
  }
  return [project.summary];
}

// Resolved, print-ready project entries. Nothing here is typed by hand per
// project except the optional wording above.
export const cvProjects = CV_SCALES.flatMap((scale) =>
  projects.filter((project) => project.scale === scale),
).map((project) => {
  const wording = cvProjectWording[project.slug] ?? {};
  return {
    slug: project.slug,
    title: project.title,
    dateRange: project.dateRange,
    role: wording.role ?? project.role,
    links: (wording.links ?? Object.keys(project.links ?? {}))
      .map((key) => ({ key, url: project.links?.[key] }))
      .filter((link) => link.url),
    bullets: wording.bullets ?? automaticBullets(project),
  };
});

// Newest first. `group` entries are rendered under one organisation heading
// with compact sub-entries, so the organisation is not repeated on every line.
// The IDR 40 million community funding for GIAT is deliberately omitted: it was
// the event's funding, not an amount raised or managed personally.
export const cvExperience = [
  {
    sourceTitle: "Example Role",
    title: "Example Role",
    org: "Example Organisation",
    date: "January 2026 – Present",
    bullets: [
      "A condensed bullet describing what you did and the result.",
      "A second bullet with a concrete detail.",
    ],
  },
  {
    sourceTitle: "Example Role",
    org: "Example Organisation (grouped roles)",
    group: [
      {
        sourceTitle: "Example Sub-role",
        title: "Example Sub-role",
        date: "March 2026 – April 2026",
        bullets: ["A condensed bullet for a role held inside a larger one."],
      },
    ],
  },
];

// "Jun 2026" -> a sortable number, so the CV stays newest-first even if an
// award is added out of order in awards.js. Unparseable dates sort last.
const MONTH_ORDER = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dateKey(text = "") {
  const match = text.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{4})\b/);
  return match ? Number(match[2]) * 12 + MONTH_ORDER.indexOf(match[1]) : -1;
}

// Every award in awards.js, newest first. Wording falls back to the award's
// own title and issuer when it has no `cv` override.
export const cvAwards = awards
  .filter((award) => award.cv !== false)
  .map((award, index) => ({
    sourceTitle: award.title,
    title: award.cv?.title ?? award.title,
    detail: award.cv?.detail ?? award.issuer,
    date: formatCvDate(award.date),
    key: dateKey(award.date),
    index,
  }))
  .sort((a, b) => b.key - a.key || a.index - b.index)
  .map(({ sourceTitle, title, detail, date }) => ({ sourceTitle, title, detail, date }));

const cvCertifications = certifications.filter((certification) => certification.onCV);
if (cvCertifications.length !== 1) {
  throw new Error(`cv.js: expected exactly one certification with onCV: true, found ${cvCertifications.length}`);
}
export const cvCertification = cvCertifications[0];

// Plain groups, no proficiency levels. Only technologies with practical use in
// the portfolio projects are listed.
export const cvSkills = [
  { label: "Programming", items: "JavaScript, Python, SQL" },
  { label: "Frameworks & data", items: "React, Node.js, PostgreSQL" },
  { label: "Development", items: "Git, Linux, testing" },
  { label: "Languages", items: "Your first language (native); English (your level)" },
];
