import { useEffect } from "react";
import { Link, useParams } from "react-router";
import { getProjectBySlug, getProjectSourceCodes, SCALES } from "../data/projects";
import { ProjectMedia } from "../components/ProjectMedia";
import { TechStack } from "../components/TechStack";
import { ScaleBadge } from "../components/ScaleBadge";
import { ContentGate } from "../components/ContentGate";
import { LinkedText } from "../components/LinkedText";
import { stripLinks } from "../lib/linked-text";
import { useGlobalLocks } from "../components/useGlobalLocks";
import { isContentOpen } from "../lib/content-locks";
import { buildMeta, breadcrumbJsonLd, pageUrl, SITE_URL } from "../lib/seo";

// meta() gets `params` directly - the same :slug the component reads via
// useParams() - rather than needing to be a hook, since this now runs
// once at prerender time per URL in react-router.config.js's prerender()
// list, not client-side per navigation. Falls back to the site default
// title/description when the slug doesn't match anything, so a mistyped link
// doesn't keep whatever the previous page's tags were.
export function meta({ params }) {
  const project = getProjectBySlug(params.slug);
  return project
    ? buildMeta({
        title: project.title,
        description: stripLinks(project.summary),
        path: `/work/${project.slug}`,
        jsonLd: [
          breadcrumbJsonLd([
            { name: "Home", item: SITE_URL },
            { name: "Work", item: pageUrl("/work") },
            { name: project.title, item: pageUrl(`/work/${project.slug}`) },
          ]),
        ],
      })
    : buildMeta({ path: `/work/${params.slug ?? ""}` });
}

export function ProjectCaseStudy() {
  const { slug } = useParams();
  const project = getProjectBySlug(slug);
  const { progress, onRead } = useGlobalLocks();

  useEffect(() => {
    if (project && isContentOpen(project, progress)) onRead("work", project.slug);
  }, [project, progress, onRead]);

  if (!project) {
    return (
      <section className="px-5 py-24 text-center md:px-8">
        <h1 className="font-display text-3xl text-ink">Project not found</h1>
        <Link to="/work" className="mt-4 inline-block text-accent-deep hover:underline">
          ← Back to work
        </Link>
      </section>
    );
  }

  return (
    <ContentGate item={project} title={project.title}>
    <article className="px-5 py-16 md:px-8 md:py-24">
      <div className="mx-auto max-w-3xl">
        <Link to="/work" className="text-sm text-ink-soft hover:text-accent-deep">
          ← Back to work
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-ink-soft">
          <ScaleBadge scale={project.scale} />
          <span>{project.dateRange}</span>
          <span aria-hidden="true">·</span>
          <span>{project.role}</span>
        </div>

        <h1 className="mt-2 font-display text-4xl font-medium leading-tight text-ink md:text-5xl">
          {project.title}
        </h1>

        {project.highlight && <p className="mt-4 font-medium text-accent-deep">{project.highlight}</p>}

        <p className="mt-5 text-lg leading-relaxed text-ink-soft"><LinkedText text={project.summary} /></p>

        <p className="mt-3 text-sm italic text-ink-soft">
          {project.scaleNote ?? SCALES[project.scale]?.description}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <TechStack visible={project.stack.visible} hidden={project.stack.hidden} />
        </div>

        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          {project.links.demo && (
            <a
              href={project.links.demo}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-accent-deep px-5 py-2 font-medium text-paper transition hover:brightness-90"
            >
              Live demo
            </a>
          )}
          {getProjectSourceCodes(project).map(({ label, url }) => (
            <a
              key={url}
              href={url}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-ink/20 px-5 py-2 font-medium text-ink transition-colors hover:border-accent-deep hover:text-accent-deep"
            >
              {label === "Source Code" ? label : `${label} source code`}
            </a>
          ))}
          {project.links.presentation && (
            <a
              href={project.links.presentation}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-ink/20 px-5 py-2 font-medium text-ink transition-colors hover:border-accent-deep hover:text-accent-deep"
            >
              Presentation
            </a>
          )}
          {project.links.document && (
            <a
              href={project.links.document}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-ink/20 px-5 py-2 font-medium text-ink transition-colors hover:border-accent-deep hover:text-accent-deep"
            >
              Document
            </a>
          )}
          {project.links.video && (
            <a
              href={project.links.video}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-ink/20 px-5 py-2 font-medium text-ink transition-colors hover:border-accent-deep hover:text-accent-deep"
            >
              Video
            </a>
          )}
        </div>

        <ProjectMedia
          project={project}
          variant="hero"
          aspect="16/9"
          className="mt-10 rounded-sm"
        />

        <div className="mt-12 flex flex-col gap-10">
          {project.caseStudy.map((block) => (
            <div key={block.heading}>
              <h2 className="font-display text-xl font-medium text-ink">{block.heading}</h2>
              <p className="mt-2 leading-relaxed text-ink-soft"><LinkedText text={block.text} /></p>
            </div>
          ))}
        </div>
      </div>
    </article>
    </ContentGate>
  );
}

export default ProjectCaseStudy;
