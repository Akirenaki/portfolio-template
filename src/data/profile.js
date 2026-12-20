// TEMPLATE PLACEHOLDER: replace every value with your own.
// Edit this file to update hero, bio, contact links, and languages.
// Nothing here is fetched or generated - it's the single source of truth
// for the text that appears across Home, About, and Contact.

export const profile = {
  nameLegal: "Your Full Legal Name",
  namePreferred: "Your Name",

  // Shown on Home, About and the printable CV. Delete this line to remove it everywhere.
  pronouns: "they/them",

  tagline: "A short line about you or what you care about.",
  roleSummary: "Your Role, Your Other Role",

  location: "City, Country",

  // Set `enabled` to false when the portrait is a personal photograph.
  portraitNotice: {
    enabled: false,
    subject: "",
    subjectType: "",
    source: "",
    sourceLink: "",
  },

  // Core domains - shown as a brief strip on Home. Keep it honest to what you have actually done.
  coreDomains: ["Your first domain", "Your second domain", "Your third domain"],

  // About bio.
  bioParagraphs: [
    "Introduce yourself here: who you are, what you work on, and what you are aiming for.",
    "Describe one or two things you have built or studied, and why they matter to you.",
    "Say what the rest of the site shows, such as case studies, writing and a printable CV.",
  ],

  // Home summary - a shorter restatement for the landing page.
  homeSummary:
    "A two- or three-sentence summary of your interests and what visitors will find on this site.",

  // List the current programme first, then completed courses. `dateLabel` is the
  // line shown on About; `graduation` is the short date on the printable CV.
  // `image` falls back to a labelled placeholder until the file exists in
  // assets-src/credentials/.
  // The printable CV (/print) is controlled from each entry:
  //   inCV           true to print the entry on the CV, false to leave it off.
  //   CVDescription  the list of CV bullets printed under the entry (empty for
  //                  none: the CV then prints only the institution, degree and date).
  education: [
    {
      institution: "Example University",
      degree: "Bachelor of Science in Your Subject",
      graduation: "May 2030",
      dateLabel: "Expected May 2030",
      image: "/assets/credentials/education-example-university.svg",
      inCV: true,
      CVDescription: [],
      description: "One or two sentences about your programme and focus.",
      bullets: ["A highlight from your studies.", "Another highlight."],
    },
  ],

  languages: [
    { name: "Your first language", level: "Native" },
    { name: "English", level: "Professional working proficiency" },
  ],

  // Replace every address below. Delete a line to remove that link, if the
  // component that shows it allows it; otherwise point it at your own profile.
  contact: {
    email: "you@example.com",
    casualEmail: "you.personal@example.com",
    whatsapp: "+00 000-0000-0000",
    hoyolab: "https://example.com/your-hoyolab-profile",
    linkedin: "https://www.linkedin.com/in/your-profile/",
    github: { label: "your-username", url: "https://github.com/your-username" },
    instagram: { label: "your-handle", url: "https://www.instagram.com/your-handle/" },
    kaggle: { label: "your-username", url: "https://www.kaggle.com/your-username" },
    freecodecamp: { label: "your-username", url: "https://www.freecodecamp.org/your-username" },
  },
};
