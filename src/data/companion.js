// Heimarmene's interactive FAQ. Edit this file to change the questions.
//
// Answers are built from the same data files the pages use (profile.js,
// projects.js, writing.js, awards.js), so a figure or title cannot drift
// away from what the site itself says. Only the wording around them is
// written here. Heimarmene speaks as a guide to the site, in the third person.
//
// Each question:
//   id        unique, lower-case kebab-case
//   group     one of GROUPS below
//   question  the text on the button, and the visitor's side of the exchange
//   related   up to three ids offered as follow-ups after the answer
//   answer()  returns { text, links }. `text` supports Markdown. Each link is
//             { label, to } for a page on this site (a #section is fine) or
//             { label, href } for an external address.

import { profile } from "./profile";
import { projects, getBigFeaturedProject } from "./projects";
import { writing, getBigFeaturedWriting } from "./writing";
import { testScores, technicalStack } from "./awards";
import { TAGS_BY_ID } from "./writing-taxonomy";

export const GROUPS = [
  { id: "about", label: "About the site owner" },
  { id: "work", label: "Projects" },
  { id: "writing", label: "Writing" },
  { id: "contact", label: "Contact" },
  { id: "heimarmene", label: "About the guide" },
];

const firstName = profile.namePreferred.split(" ")[0];

// The first `count` sentences of a paragraph, so a long summary stays readable.
function lead(text, count) {
  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)/g);
  if (!sentences) return text;
  return sentences.slice(0, count).join("").trim();
}

const projectBySlug = (slug) => projects.find((p) => p.slug === slug);

export const COMPANION_QUESTIONS = [
  {
    id: "about-page",
    group: "about",
    question: "What is the About page about?",
    related: ["about-focus", "work-page", "contact-how"],
    answer: () => ({
      text: `The About page brings together ${firstName}'s background, education, test scores, experience, awards and technical stack.`,
      links: [{ label: "Explore the About page", to: "/about" }],
    }),
  },
  {
    id: "about-focus",
    group: "about",
    question: `What does ${firstName} work on?`,
    related: ["work-start", "about-page", "contact-how"],
    answer: () => ({
      text: `${profile.roleSummary.split(" | ").join(", ")}. The core areas are ${profile.coreDomains.join("; ")}.`,
      links: [{ label: "Read the About page", to: "/about" }],
    }),
  },
  {
    id: "work-page",
    group: "work",
    question: "What is the Work page about?",
    related: ["work-start", "about-focus", "writing-page"],
    answer: () => ({
      text: `The Work page presents ${projects.length} project${projects.length === 1 ? "" : "s"} through summaries and case studies. You can browse and filter the projects by their details.`,
      links: [{ label: "Browse the Work page", to: "/work" }],
    }),
  },
  {
    id: "work-start",
    group: "work",
    question: "Which project should I look at first?",
    related: ["work-page", "about-focus", "contact-how"],
    answer: () => {
      const big = getBigFeaturedProject();
      return {
        text: `The lead project is “${big.title}”. Role: ${big.role}. ${lead(big.summary, 1)}`,
        links: [{ label: "Open the case study", to: `/work/${big.slug}` }],
      };
    },
  },
  {
    id: "writing-page",
    group: "writing",
    question: "What is the Writing page about?",
    related: ["writing-start", "work-page", "contact-how"],
    answer: () => ({
      text: "The Writing page brings together Academic Writing, Creative Writing and Personal Notes. Essays and stories have their own pages; notes appear in full on the Writing page.",
      links: [{ label: "Browse the Writing page", to: "/writing" }],
    }),
  },
  {
    id: "writing-start",
    group: "writing",
    question: "Which piece should I read first?",
    related: ["writing-page", "work-start", "contact-how"],
    answer: () => {
      const big = getBigFeaturedWriting();
      return {
        text: `The featured piece is “${big.title}” (${big.wordCount} words).`,
        links: [{ label: "Read the piece", to: `/writing/${big.slug}` }],
      };
    },
  },
  {
    id: "contact-page",
    group: "contact",
    question: "What is the Contact page about?",
    related: ["contact-how", "about-page", "work-page"],
    answer: () => ({
      text: `The Contact page has ways to reach ${firstName}, plus a message form.`,
      links: [{ label: "Open the Contact page", to: "/contact" }],
    }),
  },
  {
    id: "contact-how",
    group: "contact",
    question: `How can I get in touch with ${firstName}?`,
    related: ["contact-page", "work-start", "writing-start"],
    answer: () => ({
      text: `The quickest way is email: ${profile.contact.email}. The Contact page also has a message form.`,
      links: [
        { label: "Open the Contact page", to: "/contact" },
        { label: "Send an email", href: `mailto:${profile.contact.email}` },
      ],
    }),
  },
  {
    id: "heimarmene-what",
    group: "heimarmene",
    question: "What are you?",
    related: ["heimarmene-source", "about-focus", "contact-how"],
    answer: () => ({
      text: `I am this site's draggable interactive guide. I list pre-written questions about ${firstName}, including projects, writing, and how to get in touch.`,
      links: [
        { label: "Explore the About page", to: "/about" },
        { label: "Browse the projects", to: "/work" },
      ],
    }),
  },
  {
    id: "heimarmene-source",
    group: "heimarmene",
    question: "Where is the source code?",
    related: ["heimarmene-what", "about-focus", "contact-how"],
    answer: () => ({
      text: "The source code is available on GitHub. Replace this answer with a link to your own repository.",
      links: [{ label: "Source code on GitHub", href: "https://github.com/YOUR-USERNAME/YOUR-REPO" }],
    }),
  },
];

export const QUESTIONS_BY_ID = new Map(COMPANION_QUESTIONS.map((q) => [q.id, q]));
