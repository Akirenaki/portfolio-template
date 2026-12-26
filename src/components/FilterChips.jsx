import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { fitChips } from "../lib/chip-fit";

const MAX_LINES = 2;

// Wraps one chip. `value` identifies it; `selected` keeps it on screen.
export function Chip({ value, selected, children }) {
  return (
    <span data-chip={value} data-keep={selected || undefined} className="inline-flex items-center gap-1.5">
      {children}
    </span>
  );
}

// A parent chip and its children, on a line of their own.
export function ChipFamily({ children }) {
  return <div data-family className="flex basis-full flex-wrap items-center gap-1.5">{children}</div>;
}

// Shows as many chips as fit in two lines and hides the rest behind "+N more".
// Everything is rendered and visible until this runs in the browser, so the
// prerendered page lists every option.
function collapse(row, expanded, pinned) {
  const elements = [...row.querySelectorAll("[data-chip]")];
  const families = [...row.querySelectorAll("[data-family]")];
  for (const element of [...elements, ...families]) element.hidden = false;
  if (!row.clientWidth) return 0; // inside a closed panel: measured when it opens

  const chips = elements.map((element) => {
    let top = element;
    while (top.parentElement !== row) top = top.parentElement;
    return {
      width: element.getBoundingClientRect().width,
      family: top,
      ownLine: top.hasAttribute("data-family"),
      keep: element.hasAttribute("data-keep") || element.dataset.chip === pinned,
    };
  });
  const visible = fitChips(chips, row.clientWidth, parseFloat(getComputedStyle(row).columnGap) || 0, MAX_LINES);
  const hiddenCount = visible.filter((v) => !v).length;
  if (!expanded) {
    elements.forEach((element, i) => { element.hidden = !visible[i]; });
    // Inner families come after outer ones, so work from the end.
    for (const family of families.reverse()) family.hidden = !family.querySelector("[data-chip]:not([hidden])");
  }
  return hiddenCount;
}

// One filter field: label, chips, then "+N more" / "Show less" in a column of its
// own at the top right, so it stays where it is when the row opens. `revision`
// is the query string that holds the filters.
export function FilterChips({ label, revision, children }) {
  const fieldRef = useRef(null);
  const rowRef = useRef(null);
  const [expanded, setExpanded] = useState(false);
  // The last chip pressed stays on screen, so deselecting never removes it from under the pointer.
  const [pinned, setPinned] = useState(null);
  const [hiddenCount, setHiddenCount] = useState(0);
  const [, setResized] = useState(0);
  const id = useId();

  // Runs after every render: chips and counts change with the filters. Setting an
  // unchanged count does not render again, so this cannot loop.
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const field = fieldRef.current;
    // With no filters in the address there is nothing left to hold in place.
    if (!revision) field.style.minHeight = "";
    setHiddenCount(collapse(rowRef.current, expanded, pinned));
    // A field with no options left is dropped, unless its height is being held.
    field.hidden = !rowRef.current.querySelector("[data-chip]") && !field.style.minHeight;
  });

  useEffect(() => {
    const remeasure = () => setResized((n) => n + 1);
    let width = rowRef.current.clientWidth;
    const observer = new ResizeObserver(() => {
      const next = rowRef.current?.clientWidth;
      if (next !== width) {
        width = next;
        fieldRef.current.style.minHeight = "";
        remeasure();
      }
    });
    observer.observe(rowRef.current);
    document.fonts?.ready.then(remeasure);
    return () => observer.disconnect();
  }, []);

  // Choosing a filter can leave fields above with fewer options. Before that
  // happens, hold the height of this field and those above it, so the pressed
  // chip stays where it is.
  const hold = (event) => {
    const chip = event.target.closest("[data-chip]");
    if (!chip) return;
    setPinned(chip.dataset.chip);
    for (let field = fieldRef.current; field; field = field.previousElementSibling) {
      if (field.hasAttribute("data-filter-field") && !field.hidden) field.style.minHeight = `${field.getBoundingClientRect().height}px`;
    }
  };

  return (
    <div ref={fieldRef} data-filter-field role="group" aria-label={label} className="grid content-start grid-cols-[1fr_auto] items-start gap-2 sm:grid-cols-[5.5rem_minmax(0,1fr)_5.5rem]">
      <span className="py-1 text-xs font-medium uppercase tracking-wide text-ink-soft" aria-hidden="true">{label}</span>
      <div ref={rowRef} id={id} onClickCapture={hold} className="col-span-2 row-start-2 flex min-w-0 flex-wrap items-center gap-1.5 sm:col-span-1 sm:col-start-2 sm:row-start-1">
        {children}
      </div>
      <div className="col-start-2 row-start-1 justify-self-end sm:col-start-3">
        {hiddenCount > 0 && (
          <button
            type="button"
            onClick={() => { fieldRef.current.style.minHeight = ""; setPinned(null); setExpanded((open) => !open); }}
            aria-expanded={expanded}
            aria-controls={id}
            className="w-[5.5rem] whitespace-nowrap rounded-full border border-dashed border-blush px-2.5 py-1 text-xs text-ink-soft transition-colors hover:border-accent-deep hover:text-accent-deep"
          >
            {expanded ? "Show less" : `+${hiddenCount} more`}
          </button>
        )}
      </div>
    </div>
  );
}
