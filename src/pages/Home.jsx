import { Fragment, useRef } from "react";
import { Link } from "react-router";
import { profile } from "../data/profile";
import { awards, certifications } from "../data/awards";
import { experience } from "../data/experience";
import { getOrderedFeaturedProjects } from "../data/projects";
import { getOrderedFeaturedWriting } from "../data/writing";
import { ProjectCard } from "../components/ProjectCard";
import { PlaceholderImage } from "../components/PlaceholderMedia";
import { PrintCVButton } from "../components/PrintCVButton";
import { InfoTooltip } from "../components/InfoTooltip";
import { ContentGate } from "../components/ContentGate";
import { ContactSection } from "../components/ContactSection";
import { EducationList } from "../components/EducationList";
import { TestScoreCards } from "../components/TestScoreCards";
import { AwardShowcase } from "../components/home/AwardShowcase";
import { ExperienceTimeline } from "../components/home/ExperienceTimeline";
import { HydraRail } from "../components/home/HydraRail";
import { SectionHeading } from "../components/home/SectionHeading";
import { TechPanels } from "../components/home/TechPanels";
import { useHomeMotion } from "../components/home/useHomeMotion";
import { WritingBook } from "../components/home/WritingBook";
import { useMotionMode } from "../components/showcase/hooks";
import { Showcase } from "../components/showcase/Showcase";
import { showcases } from "../data/showcases";
import { onHome, byPriority } from "../lib/homepage";
import { showcaseFor } from "../lib/showcase";
import { buildMeta, profilePageJsonLd } from "../lib/seo";
import "./home.css";

// No `title` override - Home uses buildMeta's own default. The description is
// deliberately not profile.homeSummary: that paragraph is ~300 characters and
// search results cut snippets off around 155-160.
export function meta() {
  return buildMeta({
    description:
      "A portfolio with projects, case studies, writing and a CV.",
    path: "/",
    jsonLd: [profilePageJsonLd("/")],
  });
}

// One section of the homepage. `band` gives it a solid full-width background
// (which also tells the Hydra rail what colour its labels sit on).
function Section({ id, title, band, more, children }) {
  return (
    <section id={id} className="home-section" data-band={band} data-reveal aria-labelledby={`${id}-heading`}>
      <div className="home-column">
        <SectionHeading id={`${id}-heading`}>{title}</SectionHeading>
        {children}
        {more && (
          <p className="mt-8">
            <Link to={more.to} className="home-more">
              {more.label} →
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}

export function Home() {
  const rootRef = useRef(null);
  useHomeMotion(rootRef);
  const projects = getOrderedFeaturedProjects();
  const hasShowcases = projects.some((p) => showcaseFor(p, showcases));
  const live = useMotionMode() === "live";

  return (
    <div ref={rootRef} className="home">
      <HydraRail />

      <div id="home" className="home-hero">
        {/* Hero */}
        <section className="relative z-[1] flex flex-1 items-center">
          <div className="relative mx-auto flex w-full max-w-5xl flex-col gap-10 px-5 py-12 md:flex-row md:items-center md:px-8">
            <div className="hero-in max-w-xl">
              {/* Both names live inside the one <h1>, so the legal name counts as
                  heading text for search. The legal name is styled to look exactly as
                  it did when it was a separate paragraph above the heading. */}
              <h1 className="font-display text-5xl font-medium leading-[1.05] text-ink md:text-6xl">
                <span className="block font-body text-sm font-normal leading-normal tracking-wide text-ink-soft">
                  <InfoTooltip content="My legal name, as it appears on official records.">{profile.nameLegal}</InfoTooltip>
                </span>
                <span className="mt-1 block">
                  <InfoTooltip content="My preferred name, which I use professionally and academically.">{profile.namePreferred}</InfoTooltip>
                </span>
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
            </div>

            <div className="hero-in hero-in-late w-full max-w-[280px] self-center md:ml-auto">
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
            </div>
          </div>
        </section>

        {/* Core domains strip */}
        <section className="relative z-[1] border-y border-blush/70 bg-surface/80 px-5 py-6 md:px-8">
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
      </div>

      <Section id="works" title="Works" band="light" more={{ to: "/work", label: "View all projects" }}>
        <div
          className="work-stack"
          style={{ "--count": projects.length }}
          data-showcases={hasShowcases || undefined}
          data-live={(hasShowcases && live) || undefined}
        >
          {projects.map((project, i) => {
            const showcase = showcaseFor(project, showcases);
            return (
              <Fragment key={project.slug}>
                <div className="work-slot" style={{ "--n": i }}>
                  <ProjectCard project={project} size="panel" media={showcase && <Showcase showcase={showcase} />} mediaLayout={showcase?.layout} />
                </div>
                {/* How long the card stays stuck while its showcase plays. */}
                {hasShowcases && <div className="work-dwell" data-kind={showcase?.type} aria-hidden="true" />}
              </Fragment>
            );
          })}
        </div>
      </Section>

      <Section id="awards" title="Awards" more={{ to: "/about#awards", label: "View all awards" }}>
        <AwardShowcase awards={onHome(awards)} />
      </Section>

      <Section id="writing" title="Writing" band="dark" more={{ to: "/writing", label: "View all writing" }}>
        <WritingBook entries={getOrderedFeaturedWriting()} />
      </Section>

      <Section id="stack" title="Tech stack" more={{ to: "/about#stack", label: "View the full stack" }}>
        <TechPanels />
      </Section>

      <Section id="experience" title="Experience" band="tint" more={{ to: "/about#experience", label: "View all experience" }}>
        <ExperienceTimeline roles={onHome(experience)} />
      </Section>

      <Section id="education" title="Education" more={{ to: "/about#education", label: "View education" }}>
        <EducationList entries={onHome(profile.education)} crestClassName="w-24" />
        <div className="mt-10">
          <TestScoreCards />
        </div>
      </Section>

      <Section id="certifications" title="Certifications" band="light" more={{ to: "/about#certifications", label: "View all certifications" }}>
        <ul className="cert-gallery">
          {byPriority(onHome(certifications)).map((cert) => {
            const card = (
              <figure data-tilt className="cert-card" data-priority={cert.priority || undefined}>
                <PlaceholderImage src={cert.image} alt="" aspect="4/3" className="!object-contain" />
                <figcaption>
                  {cert.priority && <em className="cert-flag">★ Highlight</em>}
                  <strong>{cert.title}</strong>
                  <span>
                    {cert.issuer} · {cert.date}
                  </span>
                </figcaption>
              </figure>
            );
            return (
              <li key={cert.title}>
                <ContentGate item={cert} title={cert.title}>
                  {cert.credentialUrl ? (
                    <a href={cert.credentialUrl} target="_blank" rel="noreferrer" className="block h-full">
                      {card}
                    </a>
                  ) : (
                    card
                  )}
                </ContentGate>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section id="contact" title="Contact" more={{ to: "/contact", label: "Open the contact page" }}>
        <ContactSection groupHeading="h3" />
      </Section>
    </div>
  );
}

export default Home;
