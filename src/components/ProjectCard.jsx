import { Link } from "react-router";
import { ProjectMedia } from "./ProjectMedia";
import { TechStack } from "./TechStack";
import { ScaleBadge } from "./ScaleBadge";
import { ContentGate } from "./ContentGate";
import { LinkedText } from "./LinkedText";
import { getProjectSourceCodes } from "../data/projects";

// size="lg" is used for exactly one featured slot per row so the grid reads
// as curated rather than a uniform card kit - see Home.jsx / Work.jsx.
// `media` replaces the cover image (the homepage puts a showcase there).
export function ProjectCard({ project, size = "md", media, mediaLayout }) {
  const isLarge = size === "lg";
  // "panel": the homepage's full-width stacked card, image beside the text.
  const isPanel = size === "panel";
  // Minis get a shorter banner and a slightly smaller title so they read as
  // lighter than the flagship and standard cards beside them.
  const isMini = project.scale === "mini";

  return (
    <ContentGate item={project} title={project.title} className={isLarge ? "md:col-span-2" : ""}>
    <article
      // A tilting card would be hard to read while its showcase plays.
      data-tilt={(isPanel && !media) || undefined}
      data-showcase={media ? (mediaLayout ?? "") : undefined}
      className={`${isPanel ? "work-panel relative " : ""}group flex flex-col overflow-hidden border border-blush bg-surface transition-colors hover:border-accent-deep ${
        isLarge ? "md:col-span-2" : ""
      }`}
    >
      {media ? (
        <div className="work-panel-media">{media}</div>
      ) : (
        <Link to={`/work/${project.slug}`} className={isPanel ? "work-panel-media block" : "block"}>
          <ProjectMedia
            project={project}
            aspect={isLarge || isMini || isPanel ? "21/9" : "16/9"}
          />
        </Link>
      )}

      <div className="work-panel-body relative isolate flex flex-1 flex-col gap-3 p-6">
        <div className="work-panel-meta flex items-baseline justify-between gap-3">
          <span className="flex items-center gap-2 text-xs text-ink-soft">
            <ScaleBadge scale={project.scale} />
            {project.dateRange}
          </span>
          <span className="text-right text-xs text-ink-soft">{project.role}</span>
        </div>

        <h3 className={`work-panel-title font-display font-medium text-ink ${isLarge || isPanel ? "text-2xl" : isMini ? "text-lg" : "text-xl"}`}>
          <Link to={`/work/${project.slug}`} className="hover:text-accent-deep">
            {project.title}
          </Link>
        </h3>

        {project.highlight && <p className="work-panel-highlight text-sm font-medium text-accent-deep">{project.highlight}</p>}

        <p className={`text-sm leading-relaxed text-ink-soft ${isPanel ? "work-panel-summary" : ""}`}><LinkedText text={project.summary} /></p>

        <div className="work-panel-chips mt-1">
          <TechStack visible={project.stack.visible} hidden={project.stack.hidden} />
        </div>

        <div className="work-panel-links mt-auto flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-3 text-sm">
          <Link to={`/work/${project.slug}`} className="text-accent-deep hover:underline">
            Read the case study
          </Link>
          {project.links.demo && (
            <a href={project.links.demo} target="_blank" rel="noreferrer" className="text-ink-soft hover:text-ink">
              Live demo
            </a>
          )}
          {getProjectSourceCodes(project).map(({ label, url }) => (
            <a key={url} href={url} target="_blank" rel="noreferrer" className="text-ink-soft hover:text-ink">
              {label === "Source Code" ? label : `${label} source code`}
            </a>
          ))}
          {project.links.presentation && (
            <a href={project.links.presentation} target="_blank" rel="noreferrer" className="text-ink-soft hover:text-ink">
              Presentation
            </a>
          )}
          {project.links.document && (
            <a href={project.links.document} target="_blank" rel="noreferrer" className="text-ink-soft hover:text-ink">
              Document
            </a>
          )}
          {project.links.video && (
            <a href={project.links.video} target="_blank" rel="noreferrer" className="text-ink-soft hover:text-ink">
              Video
            </a>
          )}
        </div>
      </div>
    </article>
    </ContentGate>
  );
}
