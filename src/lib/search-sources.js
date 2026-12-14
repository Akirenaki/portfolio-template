// Gathers the content the search indexes and hands it to search-index.js.
//
// This module uses import.meta.glob (for the essays), so it is for the Vite build
// only; Node tests build the same shape from disk instead (see
// search-index.test.js). It is loaded on demand, the first time search opens, so
// it adds nothing to the initial page load.
//
// Only content that the pages themselves show is listed here. Contact details
// (profile.contact) are left out on purpose, and so is anything belonging to the
// interactive FAQ.

import { projects } from "../data/projects.js";
import { writing } from "../data/writing.js";
import { profile } from "../data/profile.js";
import { awards, certifications, technicalStack, testScores } from "../data/awards.js";
import { experience } from "../data/experience.js";
import { notes } from "./notes.js";

const essayFiles = import.meta.glob(["../writing/academic-writing/*.md", "../writing/creative-writing/*.md"], {
  query: "?raw",
  import: "default",
  eager: true,
});

const essays = Object.fromEntries(
  Object.entries(essayFiles).map(([path, raw]) => [path.match(/([^/]+)\.md$/)[1], raw]),
);

export const sources = {
  projects,
  writing,
  essays,
  notes,
  about: {
    overview: {
      roleSummary: profile.roleSummary,
      coreDomains: profile.coreDomains,
      bioParagraphs: profile.bioParagraphs,
      languages: profile.languages,
    },
    education: profile.education,
    certifications,
    testScores,
    technicalStack,
    experience,
    awards,
  },
};
