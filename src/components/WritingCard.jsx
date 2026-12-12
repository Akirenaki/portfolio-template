import { Link } from "react-router";
import { SECTIONS, entryMeta } from "../data/writing";
import { ContentGate } from "./ContentGate";
import { LinkedText } from "./LinkedText";

// Two shapes of the same entry.
//   variant="row"   the /writing index: flat, divided by rules, summary in full
//   variant="card"  Home's "Featured writing": the ProjectCard chrome (blush
//                   border, surface fill, accent border on hover) with type in
//                   place of an image, since essays have none. size="lg" spans
//                   both columns, as the big featured project does.
// No tags here on purpose: tags live on the entry page.
export function WritingCard({ entry, variant = "row", size = "md" }) {
  const to = `/writing/${entry.slug}`;
  const meta = entryMeta(entry);

  if (variant === "card") {
    const isLarge = size === "lg";
    return (
      <ContentGate item={entry} title={entry.title} className={isLarge ? "md:col-span-2" : ""}>
        <article
          className={`group flex flex-col border border-blush bg-surface p-6 transition-colors hover:border-accent-deep ${
            isLarge ? "md:col-span-2" : ""
          }`}
        >
          <p className="text-xs text-ink-soft">{[SECTIONS[entry.section].label, ...meta].join(" · ")}</p>
          <h3 className={`mt-3 font-display font-medium text-ink ${isLarge ? "text-2xl" : "text-xl"}`}>
            <Link to={to} className="hover:text-accent-deep">
              {entry.title}
            </Link>
          </h3>
          {entry.highlight && <p className="text-sm font-medium text-accent-deep">{entry.highlight}</p>}
          <p className={`mt-3 text-sm leading-relaxed text-ink-soft ${isLarge ? "md:max-w-3xl" : "line-clamp-5"}`}>
            <LinkedText text={entry.summary} />
          </p>
          <Link to={to} className="mt-auto pt-4 text-sm text-accent-deep hover:underline">
            Read the piece →
          </Link>
        </article>
      </ContentGate>
    );
  }

  return (
    <ContentGate item={entry} title={entry.title}>
      <article className="border-t border-blush py-6">
        <p className="text-[13px] text-ink-soft">{[SECTIONS[entry.section].label, ...meta].join(" · ")}</p>
        <h3 className="mt-2 font-display text-xl font-medium text-ink">
          <Link to={to} className="hover:text-accent-deep">
            {entry.title}
          </Link>
        </h3>
        {entry.highlight && <p className="mt-2 text-sm font-medium text-accent-deep">{entry.highlight}</p>}
        <p className="mt-2 max-w-[680px] leading-relaxed text-ink-soft"><LinkedText text={entry.summary} /></p>
        <Link to={to} className="mt-3 inline-block text-accent-deep hover:underline">
          Read the piece →
        </Link>
      </article>
    </ContentGate>
  );
}
