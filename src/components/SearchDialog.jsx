import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useGlobalLocks } from "./useGlobalLocks";
import { KIND_LABELS, KIND_ORDER } from "../lib/search-kinds";

// Site search, opened from the navbar, by "/" or by Ctrl/Cmd+K.
//
// It uses the native <dialog> element: showModal() gives focus trapping, Esc to
// close and an inert page behind it, and puts the dialog in the browser's top
// layer. That last part matters because the header has backdrop-blur, which would
// otherwise make the header (not the viewport) the containing block of any
// fixed-position overlay inside it.
//
// The search library and the content are fetched the first time the dialog opens
// (a dynamic import), so they add nothing to the initial page load. The index is
// rebuilt from the visitor's current lock progress every time it opens; see
// lib/search-index.js for what is and is not indexed.

let modulesPromise;
function loadSearchModules() {
  modulesPromise ??= Promise.all([import("../lib/search-index"), import("../lib/search-sources")]);
  return modulesPromise;
}

const TYPING_TARGET = "input, textarea, select, [contenteditable=''], [contenteditable='true']";

function SearchIcon({ className = "h-5 w-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className} aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 018 0v3" />
    </svg>
  );
}

function Highlighted({ segments }) {
  return segments.map((part, i) =>
    part.hit ? (
      <mark key={i} className="rounded-sm bg-blush/60 px-0.5 text-ink">
        {part.text}
      </mark>
    ) : (
      <span key={i}>{part.text}</span>
    ),
  );
}

export function SearchButton({ onClick, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Search the site"
      aria-haspopup="dialog"
      aria-keyshortcuts="/ Control+K Meta+K"
      className={`inline-flex items-center gap-2 rounded-full text-ink-soft transition-colors hover:text-ink ${className}`}
    >
      <SearchIcon />
      <span className="hidden text-sm md:inline">Search</span>
    </button>
  );
}

export function SearchDialog({ open, onOpen, onClose }) {
  const dialogRef = useRef(null);
  const navigate = useNavigate();
  const { progress } = useGlobalLocks();
  const id = useId();
  const listId = `${id}-results`;
  const [query, setQuery] = useState("");
  const [engine, setEngine] = useState(null);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);

  // "/" and Ctrl/Cmd+K open search. "/" is ignored while typing in a field (the
  // passphrase box, a filter) so it can still be typed there.
  useEffect(() => {
    function onKeyDown(event) {
      if (event.defaultPrevented || event.isComposing || open) return;
      const key = event.key;
      if ((event.ctrlKey || event.metaKey) && !event.altKey && key.toLowerCase() === "k") {
        event.preventDefault();
        onOpen();
        return;
      }
      if (key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest(TYPING_TARGET)) return;
      event.preventDefault();
      onOpen();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpen]);

  // Keep the native dialog in step with `open`, and stop the page behind scrolling.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    if (!open) return undefined;
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = previous;
    };
  }, [open]);

  // Build the index when the dialog opens, from the current lock progress.
  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    loadSearchModules()
      .then(([{ createSearch }, { sources }]) => {
        if (cancelled) return;
        setFailed(false);
        setEngine(createSearch(sources, progress));
      })
      .catch(() => {
        modulesPromise = undefined;
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [open, progress]);

  const results = useMemo(() => (engine ? engine.search(query) : []), [engine, query]);
  // Results are grouped by kind. The group holding the best match comes first (an
  // exact title hit in About should not sit under a body-text hit in Work); ties
  // fall back to KIND_ORDER. `flat` is the listed order, and each result's position
  // in it is what the arrow keys and aria-activedescendant refer to.
  const groups = useMemo(
    () =>
      KIND_ORDER.map((kind) => {
        const items = results.filter((r) => r.kind === kind);
        return { kind, items, best: items[0]?.score ?? 0 };
      })
        .filter((g) => g.items.length > 0)
        .sort((a, b) => b.best - a.best),
    [results],
  );
  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const positionOf = useMemo(() => new Map(flat.map((result, position) => [result.id, position])), [flat]);
  const optionId = (index) => `${id}-option-${index}`;

  // Keep the highlighted result in view while arrowing through a long list.
  useEffect(() => {
    document.getElementById(`${id}-option-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [id, active, flat]);

  function handleClose() {
    setQuery("");
    setActive(0);
    onClose();
  }

  function go(result) {
    if (!result) return;
    dialogRef.current?.close();
    navigate(result.to);
  }

  function onInputKeyDown(event) {
    if (flat.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => (i + 1) % flat.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => (i - 1 + flat.length) % flat.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(flat[active]);
    }
  }

  const trimmed = query.trim();
  const searching = [...trimmed].length >= 2;

  return (
    <dialog
      ref={dialogRef}
      aria-label="Search the site"
      onClose={handleClose}
      onClick={(event) => {
        // A click on the backdrop lands on the dialog element itself.
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="fixed left-1/2 top-[10vh] bottom-auto m-0 w-[min(40rem,calc(100vw-1.5rem))] -translate-x-1/2 rounded-2xl border border-blush bg-surface p-0 text-ink shadow-2xl backdrop:bg-ink/40 open:flex open:max-h-[78vh] open:flex-col"
    >
      <div className="flex items-center gap-3 border-b border-blush/70 px-4">
        <SearchIcon className="h-5 w-5 shrink-0 text-ink-soft" />
        <input
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoFocus
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onInputKeyDown}
          role="combobox"
          aria-expanded={flat.length > 0}
          aria-controls={listId}
          aria-activedescendant={flat.length > 0 ? optionId(active) : undefined}
          aria-autocomplete="list"
          aria-label="Search the site"
          placeholder="Search work, writing, notes and About"
          autoComplete="off"
          spellCheck="false"
          className="min-h-14 w-full bg-transparent py-3 text-base text-ink outline-none placeholder:text-ink-soft/70"
        />
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close search"
          className="shrink-0 rounded-md border border-blush/70 px-2 py-1 text-xs text-ink-soft hover:border-accent-deep hover:text-accent-deep"
        >
          Esc
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
        <p role="status" className="sr-only">
          {searching && engine ? `${flat.length} ${flat.length === 1 ? "result" : "results"}` : ""}
        </p>

        {failed ? (
          <p className="p-3 text-sm text-ink-soft">Search could not be loaded. Reload the page and try again.</p>
        ) : !engine ? (
          <p className="p-3 text-sm text-ink-soft">Loading…</p>
        ) : !searching ? (
          <p className="p-3 text-sm text-ink-soft">Type at least two letters. Typos and accents are forgiven, and locked pieces appear by title only.</p>
        ) : flat.length === 0 ? (
          <div className="space-y-2 p-3 text-sm text-ink-soft">
            <p>No results for “{trimmed}”.</p>
            <p className="text-xs">Looking for the source code or the licence? The source code link is on the Home page, and the licence note is in the footer.</p>
          </div>
        ) : (
          <div id={listId} role="listbox" aria-label="Search results">
            {groups.map((group) => (
              <div key={group.kind} role="group" aria-label={KIND_LABELS[group.kind]} className="mb-2">
                <p aria-hidden="true" className="px-3 pb-1 pt-2 text-xs font-medium uppercase tracking-wide text-ink-soft">
                  {KIND_LABELS[group.kind]}
                </p>
                {group.items.map((result) => {
                  const position = positionOf.get(result.id);
                  const selected = position === active;
                  return (
                    <div
                      key={result.id}
                      id={optionId(position)}
                      role="option"
                      aria-selected={selected}
                      onMouseMove={() => setActive(position)}
                      onClick={() => go(result)}
                      className={`cursor-pointer rounded-xl px-3 py-2.5 ${selected ? "bg-blush/40" : ""}`}
                    >
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-medium text-ink">
                          <Highlighted segments={result.title} />
                        </span>
                        {result.sealed ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-blush px-2 py-0.5 text-xs text-ink-soft">
                            <LockIcon /> Sealed
                          </span>
                        ) : null}
                      </div>
                      {result.subtitle ? <p className="text-xs text-ink-soft">{result.subtitle}</p> : null}
                      {result.excerpt ? (
                        <p className="mt-1 line-clamp-2 text-sm leading-snug text-ink-soft">
                          <Highlighted segments={result.excerpt} />
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </dialog>
  );
}
