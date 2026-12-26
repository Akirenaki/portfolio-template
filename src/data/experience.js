// TEMPLATE PLACEHOLDER: replace with your own roles.
// `image` may be a path under /assets/credentials/ or null. `children` draws
// indented sub-roles under an entry on the About page.
//
// The printable CV (/print) reads these fields straight from each entry:
//   inCV           true to print the entry on the CV, false to leave it off.
//   CVTitle        the title printed on the CV.
//   CVDescription  the list of CV bullets. Required on every entry with inCV: true.
// The CV prints the date from `dateRange` and the line under the title from `org`.
// A role with `children` prints as one organisation block, with its CV roles
// indented beneath it. On that parent, `CVGroupTitle` is the block's heading and
// `CVOrg` the small italic line under it. Entries print in the order of this
// file, so keep it newest first.
export const experience = [
  {
    title: "Example Role",
    org: "Example School · Example Organisation",
    dateRange: "Jan 2026 - Present",
    image: null,
    featured: true,
    inCV: true,
    CVTitle: "Example Role",
    CVGroupTitle: "Example Organisation",
    CVOrg: "Example School",
    CVDescription: [
      "A condensed bullet describing what you did and the result.",
      "A second bullet with a concrete detail.",
    ],
    bullets: [
      "Describe what you did and what changed because of it.",
      "Add a second bullet with a concrete detail.",
    ],
    children: [
      {
        title: "Example Sub-role",
        org: "Example School · Example Organisation",
        dateRange: "Mar 2026 - Apr 2026",
        image: null,
        inCV: true,
        CVTitle: "Example Sub-role",
        CVDescription: ["A condensed bullet for a role held inside a larger one."],
        bullets: ["Describe the sub-role in one or two bullets."],
      },
    ],
  },
  {
    title: "Another Example Role",
    org: "Another Organisation",
    dateRange: "Jun 2025 - Dec 2025",
    image: null,
    inCV: false,
    CVTitle: "Another Example Role",
    CVDescription: ["A condensed bullet for the CV."],
    bullets: ["Describe what you did."],
  },
];
