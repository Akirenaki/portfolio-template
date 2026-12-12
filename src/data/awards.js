// TEMPLATE PLACEHOLDER: replace with your own records.
// Awards & competitions, newest first. Shown in full on About; the printable CV
// (/print) reads this list too, so a new entry here appears on the CV with no
// further edit. Optional `cv: { title, detail }` sets tighter CV wording
// (otherwise the CV prints `title` and `issuer`); `cv: false` keeps an entry off
// the CV. `image` points at a file under public/assets/credentials/; until the
// file exists the page shows a "Photo pending" placeholder. Optional
// `imageLink` sets the destination when the award image is clicked; otherwise
// the image links to `credentialUrl` when available.
export const awards = [
  {
    title: "Example Competition - First Prize",
    issuer: "Example Organising Body",
    date: "Jun 2026",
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

// Set `onCV` to true for the single certification selected for the printable CV.
export const certifications = [
  {
    title: "Example Certificate in Data Analysis",
    issuer: "Example Learning Platform",
    date: "Jul 2026",
    onCV: true,
    image: "/assets/credentials/certification-example.jpg",
    credentialId: "",
    credentialUrl: "https://example.com/certificate",
  },
  {
    title: "Another Example Certificate",
    issuer: "Example Learning Platform",
    date: "Mar 2026",
    onCV: false,
    image: "/assets/credentials/certification-another-example.jpg",
    credentialId: "",
    credentialUrl: "https://example.com/another-certificate",
  },
];

// Technical stack for the About page - "daily" vs "worked with".
export const technicalStack = {
  daily: ["JavaScript", "React", "Git"],
  workedWith: ["Python", "SQL", "Node.js"],
};

// Standardised tests, shown in the "Test scores" section of the About page.
// `value` and `max` are numbers (they size the small bars); `decimals` is how
// many decimal places to show. Each section carries its own `max`.
export const testScores = [
  {
    name: "Example Test",
    fullName: "Example Standardised Test",
    date: "Oct 2026",
    value: 1200,
    max: 1600,
    decimals: 0,
    sections: [
      { label: "Section A", value: 600, max: 800, decimals: 0 },
      { label: "Section B", value: 600, max: 800, decimals: 0 },
    ],
  },
];
