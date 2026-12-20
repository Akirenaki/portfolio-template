// Support for the printable CV at /print. It builds no entries of its own.
//
// What the CV contains is set on each record, and /print reads those records
// directly:
//   - projects.js     inCV, CVRole, CVDescription
//   - experience.js   inCV, CVTitle, CVDescription (and CVGroupTitle, CVOrg on a
//                     role with children)
//   - profile.js      education: inCV, CVDescription
//   - awards.js       awards: inCV and cv: { title, detail }; certifications:
//                     inCV; test scores: inCV, CVDescription
// Entries print in the order of their file, so keep each file newest first.
//
// This file holds only what has no record of its own: the profile paragraph and
// the skills groups, plus the formatting helpers /print uses.
//
// Spelling follows the CV brief: modelling, visualisation, organisation,
// programme, fertiliser.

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

// The credential printed under an award or certification: its ID (linked to the
// URL when there is one), otherwise the URL. Null when the record has neither.
export function cvCredential({ credentialId, credentialUrl } = {}) {
  const id = credentialId?.trim();
  const url = credentialUrl?.trim();
  if (id) return { label: "Credential ID", text: id, url: url || null };
  if (url) return { label: "Credential", text: shortUrl(url), url };
  return null;
}

// "https://www.kaggle.com/learn/x" -> "kaggle.com/learn/x". Long links (Drive
// files, for instance) are cut to the host, since the whole address is not
// readable on paper; the printed text is still a link in the saved PDF.
function shortUrl(url) {
  try {
    const { host, pathname } = new URL(url);
    const full = `${host.replace(/^www\./, "")}${pathname === "/" ? "" : pathname.replace(/\/$/, "")}`;
    return full.length <= 60 ? full : host.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export const cvProfile = {
  displayName: profile.namePreferred,
  legalName: profile.nameLegal,
  headline: "Your Field · Your Specialty · Your Skill",
  summary:
    "A two- or three-sentence professional summary for the top of your CV. Say what you study or do, what you build, and what you are looking for.",
};

export const LINK_LABELS = {
  repo: "Source Code",
  demo: "Demo",
  presentation: "Presentation",
  document: "Report",
  video: "Video",
};

// Plain groups, no proficiency levels. Only technologies with practical use in
// the portfolio projects are listed.
export const cvSkills = [
  { label: "Programming", items: "JavaScript, Python, SQL" },
  { label: "Frameworks & data", items: "React, Node.js, PostgreSQL" },
  { label: "Development", items: "Git, Linux, testing" },
  { label: "Languages", items: "Your first language (native); English (your level)" },
];
