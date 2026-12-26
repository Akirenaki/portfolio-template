// Each project card + case-study page is generated from one entry here.
// stack.visible = always-shown chips; stack.hidden = tucked behind "show more".
// links left null where no repo/demo exists yet - don't fabricate a URL, just
// fill it in here when one exists and it'll appear automatically.
//
// How a project is classified (all of it drives the filters on /work):
//   scale             "flagship" | "standard" | "mini" - see SCALES below
//   filters.domain    what field it belongs to; a project can have several
//   filters.type      what kind of thing it is (web app, prototype, ...); can have several
//   filters.framework frameworks / orchestration libraries it is built on
//   filters.language  programming languages it is written in
//   filters.tool      software, libraries and services it uses. Methods (field
//                     research, electrostatics, ...) stay in `stack` only, as do
//                     SQL databases (PostgreSQL, SQLite, MySQL): the SQL
//                     language tag covers them. Git is left out.
//   A name belongs to exactly one of framework, language and tool. Every tool,
//   and every name on technicalStack.orbit (data/awards.js), is also spelled
//   the same way in `stack`; `npm run homepage` warns when they disagree.
//   Live comes from links.demo; Repo comes from links.repo or sourceCodes
//   (see isLive / hasRepo below), so the filters match the visible links.
//   links             { repo, demo, presentation, document, video }; each is an https URL
//                     or null. A null link renders no button, so a missing link
//                     never shows as a dead one. `presentation` is a slide deck
//                     (Google Slides, PDF, ...); `document` is a written report or
//                     paper (Google Docs, PDF, ...); `video` is a project video.
//   sourceCodes       optional labelled list of source-code links when one entry
//                     covers more than one code project.
// Leave a list empty when it doesn't apply (a physical prototype has no
// language). Keep spellings identical across projects; the filter UI builds
// its options from whatever values appear here.
//
// Optional fields:
//   homepageMotif  the drawing the homepage pairs with the project; one of
//              HOMEPAGE_MOTIFS below. Leave it out for no motif.
//   highlight  one line of recognition shown on the card ("Top 5 finalist ...")
//   scaleNote  one line on the case-study page about why the project is that size
//   readFirst  optional lock requirements for its card and case study. See
//              lib/content-locks.js for the supported requirement types.
//
// summary = short card text (what it is + the problem it addresses). It is also
// the page's meta description, so keep it to a few sentences.
//
// caseStudy = the longer write-up shown on /work/<slug>. Flagship projects get
// the full treatment; minis stay shorter on purpose. Each block's heading must be
// unique within its project. A good case study answers three questions in order:
// what is the problem, what was done about it, and what difference it makes (or
// could make). Where a result is a prototype or a first measurement, say so.
//
// The printable CV (/print) is controlled from here, per project:
//   inCV           true to print the project on the CV, false to leave it off.
//   CVRole         the role line printed on the CV.
//   CVDescription  the list of CV bullets. Required (with CVRole) on every
//                  project with inCV: true; the CV does not fall back to `summary`.
// Projects print in the order of this file, so keep flagship projects first.

export const SCALES = {
  flagship: {
    label: "Flagship",
    description: "A long-running, complex project, and one of my most important.",
  },
  standard: {
    label: "Standard",
    description: "A focused project with a clear goal.",
  },
  mini: {
    label: "Mini",
    description: "A compact experiment, model, or build focused on one question.",
  },
};

// trajectory: Starship V3. light-cone: Project Cherenkov. cross-match: Taraka Sutra.
export const HOMEPAGE_MOTIFS = ["trajectory", "light-cone", "cross-match"];

export const projects = [
  {
    slug: "example-flagship-project",
    title: "Example Flagship Project",
    dateRange: "Jan 2026 - Present",
    role: "Lead developer",
    scale: "flagship",
    inCV: true,
    CVRole: "Lead Developer",
    CVDescription: [
      "A condensed CV bullet describing what you built and the technology involved.",
      "A second bullet with a concrete result or detail.",
    ],
    filters: {
      domain: ["Education", "Data Science"],
      type: ["Web App"],
      framework: ["React"],
      language: ["JavaScript", "SQL"],
      tool: ["Node.js", "Tailwind CSS"],
    },
    // Optional homepage drawing: one of HOMEPAGE_MOTIFS.
    homepageMotif: "trajectory",
    featured: true,
    priority: true,
    links: { repo: "https://github.com/your-username/example-flagship-project", demo: null, presentation: null, document: null, video: null },
    summary:
      "A placeholder summary: say what the project is and what problem it addresses, in a few sentences. This text is also the page's meta description.",
    stack: {
      visible: ["React", "JavaScript", "SQL", "Node.js"],
      hidden: ["Tailwind CSS", "PostgreSQL"],
    },
    caseStudy: [
      {
        heading: "The problem",
        text: "Describe the problem the project addresses and who has it. Replace this paragraph with your own case study.",
      },
      {
        heading: "What it does",
        text: "Describe what you built and how a visitor or user would use it.",
      },
      {
        heading: "Where it leads",
        text: "Say what difference it makes, or could make, and what you would do next.",
      },
    ],
  },
  {
    slug: "example-standard-project",
    title: "Example Standard Project",
    dateRange: "Mar 2026 - Apr 2026",
    role: "Developer",
    scale: "standard",
    inCV: true,
    CVRole: "Developer",
    CVDescription: ["A condensed CV bullet for a smaller project."],
    filters: {
      domain: ["Data Science"],
      type: ["Data Analysis"],
      framework: [],
      language: ["Python"],
      tool: ["pandas"],
    },
    homepageMotif: "cross-match",
    featured: false,
    priority: false,
    links: { repo: null, demo: null, presentation: null, document: null, video: null },
    summary: "A placeholder summary for a focused project with a clear goal.",
    stack: { visible: ["Python", "pandas"], hidden: [] },
    caseStudy: [
      { heading: "The problem", text: "Describe the problem in a paragraph." },
      { heading: "The approach", text: "Describe what you did." },
    ],
  },
  {
    slug: "example-mini-project",
    title: "Example Mini Project",
    dateRange: "Dec 2025",
    role: "Developer",
    scale: "mini",
    inCV: false,
    CVDescription: [],
    filters: {
      domain: ["Education"],
      type: ["Prototype"],
      framework: [],
      language: ["JavaScript"],
      tool: [],
    },
    featured: false,
    priority: false,
    links: { repo: null, demo: null, presentation: null, document: null, video: null },
    summary: "A placeholder summary for a short build that tests a skill.",
    stack: { visible: ["JavaScript"], hidden: [] },
    caseStudy: [{ heading: "What it is", text: "Describe the small project in a paragraph." }],
  },
];

// Live / Repo filters derive from link data so they match the buttons shown on
// each card.
export const isLive = (project) => Boolean(project.links?.demo);
export const getProjectSourceCodes = (project) =>
  project.sourceCodes?.filter((source) => source.url) ??
  (project.links?.repo ? [{ label: "Source Code", url: project.links.repo }] : []);
export const hasRepo = (project) => getProjectSourceCodes(project).length > 0;
export const getProjectBySlug = (slug) =>
  projects.find((project) => project.slug === slug);

export const featuredProjects = projects.filter((p) => p.featured);

export function getBigFeaturedProject(featuredList = featuredProjects) {
  if (!featuredList || featuredList.length === 0) return null;
  const priorityProject = featuredList.find((p) => p.priority);
  return priorityProject || featuredList[0];
}

export function getOrderedFeaturedProjects(featuredList = featuredProjects) {
  const bigProject = getBigFeaturedProject(featuredList);
  if (!bigProject) return featuredList;
  return [bigProject, ...featuredList.filter((p) => p.slug !== bigProject.slug)];
}
