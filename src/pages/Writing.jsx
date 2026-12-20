import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { SECTIONS, NOTES_SECTION, writing } from "../data/writing";
import { WritingCard } from "../components/WritingCard";
import { NoteItem } from "../components/NoteItem";
import { TagLabel } from "../components/TagLabel";
import { CATEGORIES, EMPTY_SELECTION, countFor, matches, paramsFromSelection, selectionCount, selectionFromParams, categoriesFromParams, usedFilterTree } from "../lib/writing-filter";
import { FACETS, TAGS_BY_ID } from "../data/writing-taxonomy";
import { InfoTooltip } from "../components/InfoTooltip";
import { WritingEmblem } from "../components/WritingEmblem";
import { notes } from "../lib/notes";
import { buildMeta } from "../lib/seo";

// One heading block per section: a heavy rule, then the plain name, its emblem, the
// decorative name and a one-line explainer. The plain name stays the primary label.
function SectionHeader({ id, section }) {
  return <div className="border-t-2 border-ink pt-6">
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <h2 id={`${id}-heading`} className="font-display text-3xl font-medium text-ink">{section.label}</h2>
      <WritingEmblem id={section.emblem} className="text-ink-soft" />
      <span className="font-display text-lg italic text-ink-soft/70">{section.decorativeName}</span>
    </div>
    <p className="mt-2 mb-5 max-w-xl text-sm leading-relaxed text-ink-soft">{section.description}</p>
  </div>;
}

const CATEGORY_INFO = {
  academic: { label: "Academic Writing", id: "academic-writing" },
  creative: { label: "Creative Writing", id: "creative-writing" },
  notes: { label: "Personal Notes", id: "personal-notes" },
};

// Newest first for both dates; ties fall back to the title. `firstWritten` may be
// YYYY-MM, which Date.parse reads as the first of that month.
const byTitle = (a, b) => a.title.localeCompare(b.title);
const ORDER_OPTIONS = [
  { id: "last-edited", label: "Content last edited", compare: (a, b) => Date.parse(a.pdf.lastEdited) - Date.parse(b.pdf.lastEdited) },
  { id: "first-created", label: "First created", compare: (a, b) => Date.parse(a.firstWritten) - Date.parse(b.firstWritten) },
  { id: "title", label: "Title", compare: byTitle },
];
const ORDERINGS = Object.fromEntries(ORDER_OPTIONS.map((option) => [option.id, option]));
const DEFAULT_DIRECTIONS = { "last-edited": "desc", "first-created": "desc", title: "asc" };

export function meta() {
  return buildMeta({ title: "Writing", description: "Academic writing, creative writing and personal notes.", path: "/writing" });
}

function FilterIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>;
}

export function Writing() {
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [panelOpen, setPanelOpen] = useState(false);
  const [orderBy, setOrderBy] = useState("last-edited");
  const [sortDirection, setSortDirection] = useState("desc");
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => { setHydrated(true); }, []);
  const categories = hydrated ? categoriesFromParams(params) : [];
  const selected = hydrated ? selectionFromParams(params, categories) : EMPTY_SELECTION;
  const activeCategories = categories.length ? categories : CATEGORIES;
  const filterCategories = categories.filter((c) => c !== "notes");
  const facets = usedFilterTree(filterCategories);
  const noteOnly = categories.length === 1 && categories[0] === "notes";
  const visible = writing.filter((entry) => activeCategories.includes(entry.section) && matches(entry, selected)).sort((a, b) =>
    ORDERINGS[orderBy].compare(a, b) * (sortDirection === "desc" ? -1 : 1) ||
      (orderBy === "title" ? 0 : byTitle(a, b)),
  );
  const notesMatch = selectionCount(selected) === 0 ? notes : [];
  const countCategory = (category) => (category === "notes" ? notesMatch.length : writing.filter((entry) => entry.section === category && matches(entry, selected)).length);
  const categoryCount = (category) => categories.includes(category) ? categories.filter((x) => x !== category) : [...categories, category];
  const commit = (next, nextCategories = categories) => {
    const enabled = new Set(nextCategories.length ? nextCategories : ["academic", "creative"]);
    const visibleSelection = Object.fromEntries(FACETS.map((facet) => [facet.key, facet.categories.some((category) => enabled.has(category)) ? next[facet.key] ?? [] : []]));
    const nextParams = paramsFromSelection(visibleSelection, nextCategories);
    const query = nextParams.toString();
    navigate({ pathname: location.pathname, search: query ? `?${query}` : "", hash: location.hash }, { replace: true, preventScrollReset: true });
  };
  const toggleFacet = (key, id) => {
    const current = selected[key] ?? [];
    commit({ ...selected, [key]: current.includes(id) ? current.filter((x) => x !== id) : [...current, id] });
  };
  // One filter chip per tag. A tag with children (a main genre and its subgenres) is
  // drawn as its own line: the parent chip, a ›, then the children. Choosing a parent
  // matches everything under it; choosing a child narrows to that child.
  const renderTagNode = (facet, { tag, children }) => {
    const on = selected[facet.key]?.includes(tag.id) ?? false;
    const chip = <button key={tag.id} type="button" onClick={() => toggleFacet(facet.key, tag.id)} aria-pressed={on} className={`rounded-full border px-2.5 py-1 text-xs ${on ? "border-accent-deep bg-accent-deep text-paper" : "border-blush/70 bg-white/70 text-ink-soft"}`}><TagLabel tag={tag} /> <span className="ml-1 opacity-60">{countFor(facet, tag.id, selected)}</span></button>;
    if (!children.length) return chip;
    return <div key={tag.id} className="flex basis-full flex-wrap items-center gap-1.5">{chip}<span aria-hidden="true" className="text-xs text-ink-soft">›</span>{children.map((child) => renderTagNode(facet, child))}</div>;
  };
  const activeItems = FACETS.flatMap((facet) => (selected[facet.key] ?? []).map((id) => ({ facet, id, tag: TAGS_BY_ID.get(id) })));
  const jump = (category) => {
    if (categories.length && !categories.includes(category)) {
      const nextParams = paramsFromSelection(selected, [...categories, category]);
      const query = nextParams.toString();
      navigate({ pathname: location.pathname, search: query ? `?${query}` : "", hash: `#${CATEGORY_INFO[category].id}` }, { replace: true, preventScrollReset: true });
    }
  };

  return <section className="px-5 py-16 md:px-8 md:py-24"><div className="mx-auto max-w-5xl">
    <h1 className="font-display text-4xl font-medium text-ink">Writing</h1>
    <p className="mt-3 max-w-xl text-ink-soft">Essays, stories and personal notes: a record of ideas, imagination, and reflection.</p>

    <nav aria-label="Jump to a writing section" className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3 border-y border-blush/70 py-3.5 text-[15px]">
      <span className="text-xs font-medium uppercase tracking-wide text-ink-soft">Jump to section</span>
      {CATEGORIES.map((category) => <a key={category} href={`#${CATEGORY_INFO[category].id}`} onClick={() => jump(category)} className="inline-flex items-center gap-2.5 font-medium text-ink-soft transition-colors hover:text-accent-deep"><WritingEmblem id={(category === "notes" ? NOTES_SECTION : SECTIONS[category]).emblem} size="nav" /><span className="underline decoration-blush underline-offset-4 hover:decoration-accent-deep">{CATEGORY_INFO[category].label}</span></a>)}
    </nav>

    {!noteOnly && <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Order writing"><span className="mr-1 text-xs font-medium uppercase tracking-wide text-ink-soft">Order by:</span>{ORDER_OPTIONS.map((option) => <button key={option.id} type="button" onClick={() => { setOrderBy(option.id); setSortDirection(DEFAULT_DIRECTIONS[option.id]); }} aria-pressed={orderBy === option.id} className={`rounded-full px-3 py-1 text-xs font-medium ${orderBy === option.id ? "bg-accent-deep text-paper" : "border border-blush/70 bg-surface/80 text-ink-soft"}`}>{option.label}</button>)}<button type="button" onClick={() => setSortDirection((direction) => direction === "desc" ? "asc" : "desc")} aria-label={`Sort direction: ${sortDirection === "desc" ? "descending" : "ascending"}`} aria-pressed={sortDirection === "desc"} className="rounded-full border border-blush/70 bg-surface/80 px-3 py-1 text-xs font-medium text-ink-soft">{sortDirection === "desc" ? "Descending ↓" : "Ascending ↑"}</button><InfoTooltip content="“Content last edited” is the date the file was last committed to the site’s repository, not necessarily the date the content itself was last changed."><span className="text-xs text-ink-soft underline decoration-dotted underline-offset-4">About this date</span></InfoTooltip></div>}

    <div className="mt-6 border-y border-blush/70 py-4" role="group" aria-label="Filter writing">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by category"><span className="mr-1 text-xs font-medium uppercase tracking-wide text-ink-soft">Filter by category:</span>
        <button type="button" onClick={() => commit(EMPTY_SELECTION, [])} aria-pressed={categories.length === 0} className={`rounded-full px-3 py-1 text-xs ${categories.length === 0 ? "bg-accent-deep text-paper" : "border border-blush/70 text-ink-soft"}`}>All <span className="ml-1 opacity-70">{writing.filter((x) => matches(x, selected)).length + notesMatch.length}</span></button>
        {CATEGORIES.map((category) => <button key={category} type="button" onClick={() => commit(selected, categoryCount(category))} aria-pressed={categories.includes(category)} className={`rounded-full px-3 py-1 text-xs ${categories.includes(category) ? "bg-accent-deep text-paper" : "border border-blush/70 text-ink-soft"}`}>{CATEGORY_INFO[category].label} <span className="ml-1 opacity-70">{countCategory(category)}</span></button>)}
      </div>
      {!noteOnly && facets.length > 0 && <>
        <div className="mt-3"><button type="button" onClick={() => setPanelOpen((v) => !v)} aria-expanded={panelOpen} aria-controls="writing-filter-drawer" className="inline-flex items-center gap-1.5 rounded-full border border-blush/70 px-3 py-1 text-xs text-ink-soft"><FilterIcon /> Filters <span>{selectionCount(selected) ? `(${selectionCount(selected)})` : ""}</span><span aria-hidden="true">{panelOpen ? "▲" : "▼"}</span></button></div>
        {panelOpen && <div id="writing-filter-drawer" className="mt-4 flex flex-col gap-3 rounded-2xl border border-blush/60 bg-surface/80 p-4">{facets.map((facet) => <fieldset key={facet.key} className="grid gap-2 sm:grid-cols-[6rem_1fr] sm:items-baseline"><legend className="contents"><span className="text-xs font-medium uppercase tracking-wide text-ink-soft">{facet.label}</span></legend><div className="flex flex-wrap gap-1.5">{facet.groups.flatMap((group) => group.tree.map((node) => renderTagNode(facet, node)))}</div></fieldset>)}</div>}
        {activeItems.length > 0 && <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs"><span className="text-ink-soft">Applied:</span>{activeItems.map(({ facet, id, tag }) => <button key={id} type="button" onClick={() => toggleFacet(facet.key, id)} className="rounded-full border border-blush px-2.5 py-0.5"><span className="text-ink-soft">{facet.label}:</span> {tag.label} ×</button>)}<button type="button" onClick={() => commit(EMPTY_SELECTION)} className="text-accent-deep underline">Clear filters</button></div>}
        <p className="mt-2 text-xs text-ink-soft" role="status">Showing {visible.length + (activeCategories.includes("notes") ? notesMatch.length : 0)} of {writing.length + (activeCategories.includes("notes") ? notes.length : 0)} entries</p>
      </>}
    </div>

    <div className="mt-12 flex flex-col gap-16">
      {["academic", "creative"].map((category) => {
        if (!activeCategories.includes(category)) return null;
        const entries = visible.filter((entry) => entry.section === category);
        const section = SECTIONS[category];
        return <section id={CATEGORY_INFO[category].id} key={category} aria-labelledby={`${CATEGORY_INFO[category].id}-heading`}>
          <SectionHeader id={CATEGORY_INFO[category].id} section={section} />
          {entries.length ? <div>{entries.map((entry) => <WritingCard key={entry.slug} entry={entry} />)}</div> : <p className="border-t border-blush py-5 text-sm text-ink-soft">Nothing is here yet.</p>}
        </section>;
      })}
      {activeCategories.includes("notes") && <section id={CATEGORY_INFO.notes.id} aria-labelledby="personal-notes-heading">
        <SectionHeader id={CATEGORY_INFO.notes.id} section={NOTES_SECTION} />
        {notesMatch.length ? <div className="border-t border-blush">{notesMatch.map((note) => <NoteItem key={note.id} note={note} />)}</div> : <p className="border-t border-blush py-5 text-sm text-ink-soft">Nothing is here yet.</p>}
      </section>}
    </div>
  </div></section>;
}

export default Writing;
