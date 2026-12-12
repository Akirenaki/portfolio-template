import { Link } from "react-router";
import { motion, useReducedMotion } from "framer-motion";
import { profile } from "../data/profile";
import { getBigFeaturedProject, getOrderedFeaturedProjects } from "../data/projects";
import { getBigFeaturedWriting, getOrderedFeaturedWriting } from "../data/writing";
import { ProjectCard } from "../components/ProjectCard";
import { WritingCard } from "../components/WritingCard";
import { PlaceholderImage } from "../components/PlaceholderMedia";
import { PrintCVButton } from "../components/PrintCVButton";
import { InfoTooltip } from "../components/InfoTooltip";
import { buildMeta } from "../lib/seo";

// One deliberate motion moment for the whole site: the hero text and portrait
// settle in on first load, staggered slightly. Framer Motion was already a
// dependency but wasn't imported anywhere - everything else stays still, on
// purpose, so this doesn't compete with the ConstellationField background.
const textVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};
const portraitVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] } },
};

// No `title` override - Home uses buildMeta's own default. The description is
// deliberately not profile.homeSummary: that paragraph is ~300 characters and
// search results cut snippets off around 155-160.
export function meta() {
  return buildMeta({
    description:
      "A portfolio with projects, case studies, writing and a CV.",
    path: "/",
  });
}

export function Home() {
  const orderedFeaturedProjects = getOrderedFeaturedProjects();
  const bigProject = getBigFeaturedProject();
  const prefersReducedMotion = useReducedMotion();
  // With prefers-reduced-motion, skip straight to the resting state instead
  // of animating into it.
  const initial = prefersReducedMotion ? "visible" : "hidden";

  // Home's "Featured work" always includes the big slot plus whatever else is
  // flagged featured=true; on a 2-column grid an odd number of remaining
  // cards orphans the last one with empty space beside it. Same fix as
  // Work.jsx: give the odd one out the wide treatment so it never dangles.
  const remainingCount = orderedFeaturedProjects.length - 1;
  const isLastOdd = (i) =>
    i > 0 && remainingCount % 2 === 1 && i === orderedFeaturedProjects.length - 1;

  // Featured writing follows the same rules as featured work (same ordering,
  // same big slot, same odd-one-out fix). It only appears once an entry in
  // src/data/writing.js has featured: true.
  const orderedFeaturedWriting = getOrderedFeaturedWriting();
  const bigWriting = getBigFeaturedWriting();
  const remainingWriting = orderedFeaturedWriting.length - 1;
  const isLastOddWriting = (i) => i > 0 && remainingWriting % 2 === 1 && i === orderedFeaturedWriting.length - 1;

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-blush/70">
        <div className="relative mx-auto flex max-w-5xl flex-col gap-10 px-5 py-20 md:flex-row md:items-center md:px-8 md:py-28">
          <motion.div
            className="max-w-xl"
            initial={initial}
            animate="visible"
            variants={textVariants}
          >
            <p className="font-body text-sm tracking-wide text-ink-soft">{profile.nameLegal}</p>
            <h1 className="mt-1 font-display text-5xl font-medium leading-[1.05] text-ink md:text-6xl">
              {profile.namePreferred}
            </h1>
            {profile.pronouns && (
              <p className="mt-1.5 font-body text-sm tracking-wide text-ink-soft">
                <InfoTooltip content="Pronouns are listed in order of preference: she/they/he means she is preferred over they, then he.">
                  {profile.pronouns}
                </InfoTooltip>
              </p>
            )}
            <p className="mt-5 text-lg text-ink-soft">{profile.roleSummary}</p>
            <p className="mt-6 font-display text-xl italic text-accent-deep">"{profile.tagline}"</p>

            <p className="mt-6 max-w-md leading-relaxed text-ink">{profile.homeSummary}</p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              {/* Internal navigation */}
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/work"
                  className="rounded-full bg-accent-deep px-6 py-3 text-sm font-medium text-paper transition hover:brightness-90"
                >
                  See the work
                </Link>
                <Link
                  to="/contact"
                  className="rounded-full border border-ink/20 px-6 py-3 text-sm font-medium text-ink transition-colors hover:border-accent-deep hover:text-accent-deep"
                >
                  Get in touch
                </Link>
              </div>

              {/* Semantic divider (hidden when stacked on very small screens) */}
              <span
                aria-hidden="true"
                className="hidden h-7 w-px bg-ink/25 lg:block"
              />

              {/* External repository link */}
              <a
                href="https://github.com/YOUR-USERNAME/YOUR-REPO"
                target="_blank"
                rel="noreferrer"
                aria-label="View this portfolio's source code on GitHub"
                className="inline-flex items-center gap-1.5 rounded-full bg-accent-deep px-6 py-3 text-sm font-medium text-paper transition hover:brightness-90"
              >
                <span>View source code</span>
                <span aria-hidden="true" className="text-xs opacity-80">↗</span>
              </a>
            </div>

            <PrintCVButton variant="link" className="mt-6" />
          </motion.div>

          <motion.div
            className="w-full max-w-[280px] self-center md:ml-auto"
            initial={initial}
            animate="visible"
            variants={portraitVariants}
          >
            <PlaceholderImage
              src="/assets/portrait.jpg"
              alt={profile.namePreferred}
              aspect="4/5"
              priority
              label="Portrait — 800×1000"
              className="rounded-sm"
            />
            {profile.portraitNotice.enabled && (
              <p className="mt-3 text-xs leading-relaxed text-ink-soft">
                This image depicts {profile.portraitNotice.subject}, a{" "}
                {profile.portraitNotice.subjectType} from <em>{profile.portraitNotice.source}</em>.
                It is not a photograph of me or artwork created by me.
                {profile.portraitNotice.sourceLink && (
                  <>
                    {" "}
                    <a
                      href={profile.portraitNotice.sourceLink}
                      target="_blank"
                      rel="noreferrer"
                      className="text-accent-deep underline decoration-blush underline-offset-2 hover:decoration-accent-deep"
                    >
                      View image source
                    </a>
                  </>
                )}
              </p>
            )}
          </motion.div>
        </div>
      </section>

      {/* Core domains strip */}
      <section className="border-b border-blush/70 bg-surface px-5 py-8 md:px-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-8 gap-y-3">
          <span className="text-sm text-ink-soft">Working across</span>
          {profile.coreDomains.map((domain, i) => (
            <span key={domain} className="text-sm text-ink">
              {domain}
              {i < profile.coreDomains.length - 1 && <span className="ml-8 text-blush">·</span>}
            </span>
          ))}
        </div>
      </section>

      {/* Featured projects */}
      <section className="px-5 py-16 md:px-8 md:py-24">
        <div className="mx-auto max-w-5xl">
          <div className="mb-10 flex items-end justify-between gap-4">
            <h2 className="font-display text-3xl font-medium text-ink">Featured work</h2>
            <Link to="/work" className="text-sm text-accent-deep hover:underline">
              View all projects →
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {orderedFeaturedProjects.map((project, i) => (
              <ProjectCard
                key={project.slug}
                project={project}
                size={project.slug === bigProject?.slug || isLastOdd(i) ? "lg" : "md"}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Featured writing */}
      {orderedFeaturedWriting.length > 0 && (
        <section className="px-5 pb-16 md:px-8 md:pb-24">
          <div className="mx-auto max-w-5xl">
            <div className="mb-10 flex items-end justify-between gap-4">
              <h2 className="font-display text-3xl font-medium text-ink">Featured writing</h2>
              <Link to="/writing" className="text-sm text-accent-deep hover:underline">
                View all writing →
              </Link>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {orderedFeaturedWriting.map((entry, i) => (
                <WritingCard
                  key={entry.slug}
                  entry={entry}
                  variant="card"
                  size={entry.slug === bigWriting?.slug || isLastOddWriting(i) ? "lg" : "md"}
                />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

export default Home;
