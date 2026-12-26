// TEMPLATE PLACEHOLDER: replace with your own records.
// Awards & competitions, newest first. Shown in full on About. The printable CV
// (/print) is controlled from each entry here:
//   inCV                  true to print the award on the CV, false to leave it off.
//   cv: { title, detail } the wording printed on the CV. Required on every award.
//   credentialId / credentialUrl
//                         printed under the entry on the CV: the ID (linked to
//                         the URL when both exist), or just the URL.
// `image` points at a file under public/assets/credentials/; until the
// file exists the page shows a "Photo pending" placeholder. Optional
// `imageLink` sets the destination when the award image is clicked; otherwise
// the image links to `credentialUrl` when available.
export const awards = [
  {
    title: "Example Competition - First Prize",
    issuer: "Example Organising Body",
    date: "Jun 2026",
    featured: true,
    inCV: true,
    image: "/assets/credentials/award-example-competition.jpg",
    credentialId: "",
    credentialUrl: "https://example.com/certificate",
    imageLink: "https://example.com/certificate",
    detail: "One or two sentences about the competition and what you did.",
    cv: {
      title: "First prize",
      detail: "Example Competition, national level",
    },
  },
  {
    title: "Example Scholarship",
    issuer: "Example Foundation",
    date: "Jan 2026",
    featured: true,
    inCV: true,
    image: "/assets/credentials/award-example-scholarship.jpg",
    credentialId: "",
    credentialUrl: "https://example.com/scholarship",
    imageLink: "https://example.com/scholarship",
    detail: "One sentence about the award.",
    cv: {
      title: "Scholarship recipient",
      detail: "Example Foundation",
    },
  },
];

// Set `inCV` to true for each certification that should print on the CV. The CV
// shows its issuer, date and credential ID (or URL).
export const certifications = [
  {
    title: "Example Certificate in Data Analysis",
    issuer: "Example Learning Platform",
    date: "Jul 2026",
    featured: true,
    inCV: true,
    image: "/assets/credentials/certification-example.jpg",
    credentialId: "",
    credentialUrl: "https://example.com/certificate",
  },
  {
    title: "Another Example Certificate",
    issuer: "Example Learning Platform",
    date: "Mar 2026",
    inCV: false,
    image: "/assets/credentials/certification-another-example.jpg",
    credentialId: "",
    credentialUrl: "https://example.com/another-certificate",
  },
];

// Technical stack for the About page - "daily" vs "worked with".
export const technicalStack = {
  // The homepage orbit, spelled as in projects.js. Recommended at most 5
  // languages, 8 frameworks and 10 tools.
  orbit: {
    languages: ["JavaScript", "Python", "SQL"],
    frameworks: ["React"],
    tools: ["Node.js", "Tailwind CSS", "pandas"],
  },
  daily: ["JavaScript", "React", "Git"],
  workedWith: ["Python", "SQL", "Node.js"],
};

// Standardised tests, shown in the "Test scores" section of the About page.
// `value` and `max` are numbers (they size the small bars); `decimals` is how
// many decimal places to show. Each section carries its own `max`.
// CV: `inCV` prints the overall score on the CV; `CVDescription` is a short note
// printed after it (e.g. a section breakdown), left empty for none.
export const testScores = [
  {
    name: "Example Test",
    fullName: "Example Standardised Test",
    date: "Oct 2026",
    featured: true,
    inCV: true,
    CVDescription: "",
    value: 1200,
    max: 1600,
    decimals: 0,
    sections: [
      { label: "Section A", value: 600, max: 800, decimals: 0 },
      { label: "Section B", value: 600, max: 800, decimals: 0 },
    ],
  },
];
