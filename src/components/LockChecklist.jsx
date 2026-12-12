import { Link } from "react-router";
import { QUESTIONS_BY_ID } from "../data/companion";
import { projects } from "../data/projects";
import { RIPPLES_BY_ID } from "../data/past-reverie";
import { LOCK_SITES } from "../data/lock-sites";
import { writing } from "../data/writing";
import { isContentOpen, isRequirementDone, requirementsOf } from "../lib/content-locks";

const requirementLink =
  "font-medium text-accent-deep underline hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-deep";

function RequirementItem({ requirement, progress, onRead, onNavigate }) {
  const { kind, id } = requirement;
  const done = isRequirementDone(progress, requirement);
  let content;

  if (kind === "writing") {
    const entry = writing.find((item) => item.slug === id);
    content = (
      <>
        Writing:{" "}
        <Link
          to={entry ? `/writing/${id}` : `/writing#note-${id}`}
          onClick={onNavigate}
          className={requirementLink}
        >
          {entry?.title ?? `Personal note (${id})`}
        </Link>
      </>
    );
  } else if (kind === "work") {
    const project = projects.find((item) => item.slug === id);
    content = (
      <>
        Work:{" "}
        <Link to={project ? `/work/${id}` : "/work"} onClick={onNavigate} className={requirementLink}>
          {project?.title ?? "Work"}
        </Link>
      </>
    );
  } else if (kind === "about") {
    content = (
      <>
        About:{" "}
        <Link to="/about" onClick={onNavigate} className={requirementLink}>
          About &amp; Credentials
        </Link>
      </>
    );
  } else if (kind === "site") {
    const site = LOCK_SITES[id];
    content = site ? (
      <>
        Website:{" "}
        <a
          href={site.href}
          target="_blank"
          rel="noreferrer"
          onClick={() => onRead("site", id)}
          onAuxClick={(event) => {
            if (event.button === 1) onRead("site", id);
          }}
          className={requirementLink}
        >
          {site.label}
        </a>
      </>
    ) : "A website";
  } else {
    const ripple = RIPPLES_BY_ID.get(id);
    const question = ripple
      ? isRequirementDone(progress, requirement) || isContentOpen(ripple, progress)
        ? ripple.question
        : null
      : QUESTIONS_BY_ID.get(id)?.question;
    content = question ? <>Question: “{question}”</> : "Question: a sealed ripple";
  }

  return (
    <li className="flex gap-2">
      <span aria-hidden="true">{done ? "✓" : "○"}</span>
      <span>
        {content}
        <span className="sr-only">{done ? " (done)" : " (not yet)"}</span>
      </span>
    </li>
  );
}

export function LockChecklist({ item, progress, onRead, onNavigate }) {
  return (
    <ul className="mt-1 space-y-1">
      {requirementsOf(item).map((requirement) => (
        <RequirementItem
          key={`${requirement.kind}:${requirement.id}`}
          requirement={requirement}
          progress={progress}
          onRead={onRead}
          onNavigate={onNavigate}
        />
      ))}
    </ul>
  );
}

export function LockedContent({ item, title, progress, onRead, onNavigate, className = "", id }) {
  return (
    <div id={id} className={`rounded-xl border border-dashed border-ink/40 px-3 py-2 text-sm text-ink-soft ${className}`}>
      <p className="font-medium text-ink">{title ? `Locked: ${title}` : "Locked content"}</p>
      <p className="mt-1">Read or visit these first:</p>
      <LockChecklist item={item} progress={progress} onRead={onRead} onNavigate={onNavigate} />
    </div>
  );
}
