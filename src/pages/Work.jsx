import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { projects } from "../data/projects";
import { Chip, FilterChips } from "../components/FilterChips";
import { useHydrated } from "../lib/useHydrated";
import { DEFAULT_STATE, EMPTY_SELECTION, GROUPS, SORTS, countFor, defaultDirection, matches, optionsFor, paramsFromState, stateFromParams, visibleProjects } from "../lib/work-filter";
import { ProjectCard } from "../components/ProjectCard";
import { buildMeta } from "../lib/seo";
import { useGlobalLocks } from "../components/useGlobalLocks";

export function meta() {
  return buildMeta({
    title: "Work",
    description:
      "Selected projects, with case studies and technical write-ups.",
    path: "/work",
  });
}

function FilterIcon({ className = "h-3.5 w-3.5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M4 6h16M7 12h10M10 18h4" />
    </svg>
  );
}

function CloseIcon({ className = "h-3 w-3" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

const scaleChip = (active) =>
  `inline-flex items-center rounded-full px-3 py-1 text-xs font-medium transition-colors ${
    active
      ? "bg-accent-deep text-paper shadow-xs"
      : "border border-blush/70 bg-surface/80 text-ink-soft hover:border-accent-deep hover:text-accent-deep"
  }`;

export function Work() {
  const { onRead } = useGlobalLocks();
  const [panelOpen, setPanelOpen] = useState(false);
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const hydrated = useHydrated();

  useEffect(() => {
    onRead("work", "work");
  }, [onRead]);

  const options = useMemo(() => optionsFor(projects), []);
  // The address bar is the only source of truth for filters and order.
  const state = hydrated ? stateFromParams(params, options) : DEFAULT_STATE;
  const { selected, orderBy, direction: sortDirection } = state;
  const commit = (change) => {
    const query = paramsFromState({ ...state, ...change }).toString();
    navigate({ pathname: location.pathname, search: query ? `?${query}` : "", hash: location.hash }, { replace: true, preventScrollReset: true });
  };

  const visible = visibleProjects(projects, state);
  const activeCount = GROUPS.reduce((n, g) => n + selected[g.key].length, 0);
  const secondaryActiveCount = activeCount - selected.scale.length;

  const toggle = (key, option) =>
    commit({
      selected: {
        ...selected,
        [key]: selected[key].includes(option) ? selected[key].filter((o) => o !== option) : [...selected[key], option],
      },
    });

  const allScaleCount = projects.filter((p) => matches(p, selected, "scale")).length;

  const activeFilters = Object.entries(selected).flatMap(([groupKey, values]) => {
    const group = GROUPS.find((g) => g.key === groupKey);
    return values.map((val) => ({
      groupKey,
      groupLabel: group?.label || groupKey,
      value: val,
    }));
  });

  // On a 2-column grid, an odd total leaves the last card alone with empty
  // space beside it - give it the wide "lg" treatment instead so every row
  // stays full, regardless of how the filtered count comes out.
  const isLastOdd = (i) => visible.length % 2 === 1 && i === visible.length - 1;

  const secondaryGroups = GROUPS.filter((g) => g.key !== "scale");

  return (
    <section className="px-5 py-16 md:px-8 md:py-24">
      <div className="mx-auto max-w-5xl">
        <h1 className="font-display text-4xl font-medium text-ink">Work</h1>
        <p className="mt-3 max-w-xl text-ink-soft">
          Selected projects, from large flagship builds to quick experiments. Browse by scale or filter by field, format
          and tools.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Order projects">
          <span className="mr-1 text-xs font-medium uppercase tracking-wide text-ink-soft">Order by:</span>
          {SORTS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => commit({ orderBy: option.id, direction: defaultDirection(option.id) })}
              aria-pressed={orderBy === option.id}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                orderBy === option.id
                  ? "bg-accent-deep text-paper shadow-xs"
                  : "border border-blush/70 bg-surface/80 text-ink-soft hover:border-accent-deep hover:text-accent-deep"
              }`}
            >
              {option.label}
            </button>
          ))}
          <button
              type="button"
              onClick={() => commit({ direction: sortDirection === "desc" ? "asc" : "desc" })}
              aria-label={`Sort direction: ${sortDirection === "desc" ? "descending" : "ascending"}`}
              aria-pressed={sortDirection === "desc"}
              className="rounded-full border border-blush/70 bg-surface/80 px-3 py-1 text-xs font-medium text-ink-soft transition-colors hover:border-accent-deep hover:text-accent-deep"
            >
              {sortDirection === "desc" ? "Descending ↓" : "Ascending ↑"}
          </button>
        </div>

        {/* Clean, streamlined filter toolbar */}
        <div className="mt-8 border-y border-blush/70 py-4" role="group" aria-label="Filter projects">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Primary Scale Filter */}
            <div className="min-w-0 basis-full sm:basis-0 sm:grow">
              <FilterChips label="Scale" revision={location.search}>
                <Chip value="all" selected>
                  <button
                    type="button"
                    onClick={() => commit({ selected: { ...selected, scale: [] } })}
                    aria-pressed={selected.scale.length === 0}
                    className={scaleChip(selected.scale.length === 0)}
                  >
                    <span>All</span>
                    <span className="ml-1 text-[11px] opacity-70">{allScaleCount}</span>
                  </button>
                </Chip>
                {options.scale.map((scaleLabel) => {
                  const active = selected.scale.includes(scaleLabel);
                  return (
                    <Chip key={scaleLabel} value={scaleLabel} selected={active}>
                      <button type="button" onClick={() => toggle("scale", scaleLabel)} aria-pressed={active} className={scaleChip(active)}>
                        <span>{scaleLabel}</span>
                        <span className="ml-1 text-[11px] opacity-70">{countFor(projects, "scale", scaleLabel, selected)}</span>
                      </button>
                    </Chip>
                  );
                })}
              </FilterChips>
            </div>

            {/* Toggle More Filters */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPanelOpen((prev) => !prev)}
                aria-expanded={panelOpen}
                aria-controls="work-secondary-filters"
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  panelOpen || secondaryActiveCount > 0
                    ? "border-accent-deep bg-surface text-accent-deep"
                    : "border-blush/70 bg-surface/60 text-ink-soft hover:border-accent-deep hover:text-accent-deep"
                }`}
              >
                <FilterIcon />
                <span>Filters</span>
                {secondaryActiveCount > 0 && (
                  <span className="rounded-full bg-accent-deep px-1.5 py-0.2 text-[10px] text-paper">
                    {secondaryActiveCount}
                  </span>
                )}
                <span className={`text-[10px] transition-transform ${panelOpen ? "rotate-180" : ""}`}>▼</span>
              </button>
            </div>
          </div>

          {/* Secondary filters. Always in the page; shown without JavaScript. */}
          <noscript>
            <style>{"#work-secondary-filters{display:flex!important}"}</style>
          </noscript>
          <div
            id="work-secondary-filters"
            className={`${panelOpen ? "flex" : "hidden"} mt-4 flex-col gap-3.5 rounded-2xl border border-blush/60 bg-surface/80 p-4 shadow-xs md:p-5`}
          >
            {secondaryGroups.map((group) => {
              const groupOptions = options[group.key]
                .map((option) => ({ option, count: countFor(projects, group.key, option, selected), active: selected[group.key].includes(option) }))
                .filter(({ count, active }) => count > 0 || active);
              return (
                <FilterChips key={group.key} label={group.label} revision={location.search}>
                  {groupOptions.map(({ option, count, active }) => (
                    <Chip key={option} value={option} selected={active}>
                      <button
                        type="button"
                        onClick={() => toggle(group.key, option)}
                        aria-pressed={active}
                        className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs transition-colors ${
                          active
                            ? "border-accent-deep bg-accent-deep font-medium text-paper shadow-xs"
                            : "border-blush/70 bg-white/70 text-ink-soft hover:border-accent-deep hover:text-accent-deep"
                        }`}
                      >
                        <span>{option}</span>
                        <span className="ml-1 text-[11px] opacity-60">{count}</span>
                      </button>
                    </Chip>
                  ))}
                </FilterChips>
              );
            })}
          </div>

          {/* Active filter chips */}
          {activeFilters.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 pt-1 text-xs">
              <span className="text-ink-soft">Applied:</span>
              {activeFilters.map((item) => (
                <button
                  key={`${item.groupKey}-${item.value}`}
                  type="button"
                  onClick={() => toggle(item.groupKey, item.value)}
                  className="inline-flex items-center gap-1 rounded-full border border-blush/80 bg-white px-2.5 py-0.5 text-xs text-ink transition-colors hover:border-accent-deep hover:text-accent-deep"
                  title={`Remove ${item.groupLabel}: ${item.value}`}
                >
                  <span>
                    <span className="text-ink-soft/75">{item.groupLabel}:</span> {item.value}
                  </span>
                  <CloseIcon />
                </button>
              ))}
              <button
                type="button"
                onClick={() => commit({ selected: EMPTY_SELECTION })}
                className="ml-1 text-xs text-accent-deep underline-offset-2 hover:underline"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Status summary */}
          <div className="mt-2.5 flex items-center justify-between text-xs text-ink-soft">
            <p role="status" aria-live="polite">
              Showing {visible.length} of {projects.length} projects
            </p>
            {activeCount > 0 && activeFilters.length === 0 && (
              <button
                type="button"
                onClick={() => commit({ selected: EMPTY_SELECTION })}
                className="text-accent-deep underline-offset-2 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {visible.map((project, i) => (
            <ProjectCard key={project.slug} project={project} size={isLastOdd(i) ? "lg" : "md"} />
          ))}
        </div>

        {visible.length === 0 && (
          <p className="mt-10 text-ink-soft">No project matches that combination. Clear a filter to see more.</p>
        )}
      </div>
    </section>
  );
}

export default Work;
