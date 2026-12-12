import { useEffect, useRef, useState } from "react";
import { isContentOpen } from "../lib/content-locks";
import { ContentGate } from "./ContentGate";
import { useGlobalLocks } from "./useGlobalLocks";

export function NoteItem({ note }) {
  const [expanded, setExpanded] = useState(false);
  const titleRef = useRef(null);
  const { progress, onRead } = useGlobalLocks();
  const contentId = `note-body-${note.id}`;
  const open = isContentOpen(note, progress);

  useEffect(() => {
    if (!open || !titleRef.current) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      onRead("writing", note.id);
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        onRead("writing", note.id);
        observer.disconnect();
      }
    }, { threshold: 0.1 });
    observer.observe(titleRef.current);
    return () => observer.disconnect();
  }, [note.id, onRead, open]);

  return (
    <ContentGate item={note} title={note.title} id={`note-${note.id}`}>
      <article id={`note-${note.id}`} className="border-b border-blush py-6">
        <time dateTime={note.date} className="text-xs text-ink-soft">{note.dateLabel}</time>
        <h3 ref={titleRef} className="mt-1 font-display text-xl font-medium text-ink">{note.title}</h3>
        <div id={contentId} className={`essay-prose mt-3 overflow-hidden ${note.long && !expanded ? "max-h-48 [mask-image:linear-gradient(to_bottom,black_65%,transparent)]" : ""}`} dangerouslySetInnerHTML={{ __html: note.html }} />
        {note.long && <button type="button" aria-expanded={expanded} aria-controls={contentId} onClick={() => { if (expanded && titleRef.current?.getBoundingClientRect().top < 0) titleRef.current.scrollIntoView({ block: "start" }); setExpanded((v) => !v); }} className="mt-2 text-sm text-accent-deep hover:underline">Read {expanded ? "less" : "more"}</button>}
      </article>
    </ContentGate>
  );
}
