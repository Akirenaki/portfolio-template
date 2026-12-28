// The homepage's tech stack: the orbit, then the GitHub panels. In the orbit each
// item's distance from the centre comes from how much the projects use it
// (lib/orbit.js); nearer ones go round faster. There are no rings: a line joins
// each item to the centre, thinner when it is further out and dashed when it is
// far. Without JavaScript, with reduced motion, or when the visitor asks, it is a
// plain list, closest first.
// The GitHub figures are written at build time (scripts/fetch-github.mjs); with
// no file, there is no panel.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { DASH_BELOW, directions, period } from "../../lib/orbit";
import { orbitItems } from "../../lib/tools";

const snapshot = Object.values(
  import.meta.glob("../../data/generated/github.json", { eager: true, import: "default" })
)[0];

const ITEMS = orbitItems({ now: __BUILD_DATE__ });

const LANGUAGE_COLOURS = ["#b23e82", "#5f7ac5", "#8a5cc4", "#e08bb8", "#3b3f8c", "#4f9a94"];
const LEVEL_WORDS = ["No", "Few", "Some", "Many", "Most"];

// Below this width the chips are round, short-named and the orbit stands upright.
const NARROW_WIDTH = 720;

// Radii in px for a stage `width` wide. `stretch` turns the circle into an
// ellipse: tall on phones, wide elsewhere.
function geometry(width) {
  const narrow = width < NARROW_WIDTH;
  const inner = narrow ? 46 : 120;
  const outer = narrow ? Math.min(width / 2 - 23, 170) : Math.min(width / 2 - 60, 440);
  const stretch = narrow ? 1.7 : 0.48;
  const height = 2 * outer * stretch + (narrow ? 52 : 60);
  return { narrow, inner, outer, stretch, width, height };
}

// Whether to animate, and at what width: only with a script and motion welcome.
function useStageWidth(ref) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Held here: the observer can fire once more as the page is left.
    const element = ref.current;
    const update = () => setWidth(still.matches ? 0 : element.clientWidth);
    const resize = new ResizeObserver(update);
    resize.observe(element);
    still.addEventListener("change", update);
    return () => {
      resize.disconnect();
      still.removeEventListener("change", update);
    };
  }, [ref]);
  return width;
}

const KINDS = { language: "Languages", framework: "Frameworks", tool: "Tools" };

const describeItem = (item) =>
  `${item.label}${item.kind ? `, ${item.kind}` : ""}: ${item.count} ${item.count === 1 ? "project" : "projects"}`;

function Stage({ width, paused }) {
  const g = geometry(width);
  const stageRef = useRef(null);
  // Chosen once per visit. Angles start a golden angle apart, so neighbours in
  // distance start well apart.
  const [motion] = useState(() => ({ turn: directions(ITEMS.length), angle: ITEMS.map((_, i) => i * 2.39996) }));
  const [named, setNamed] = useState(null);
  const held = paused || named !== null;
  const heldRef = useRef(held);
  useEffect(() => {
    heldRef.current = held;
  }, [held]);

  useEffect(() => {
    const stage = stageRef.current;
    const chips = [...stage.querySelectorAll(".orbit-body")];
    const lines = [...stage.querySelectorAll("line")];
    let frame = 0;
    let last = 0;
    let hover = false;

    function place() {
      ITEMS.forEach((item, i) => {
        const radius = g.inner + (1 - item.closeness) * (g.outer - g.inner);
        const x = g.width / 2 + radius * Math.cos(motion.angle[i]);
        // Screen y grows downwards, so a growing angle runs counterclockwise.
        const y = g.height / 2 - radius * g.stretch * Math.sin(motion.angle[i]);
        chips[i].style.transform = `translate(${x}px, ${y}px)`;
        lines[i].setAttribute("x2", x);
        lines[i].setAttribute("y2", y);
      });
    }

    function step(time) {
      frame = requestAnimationFrame(step);
      const seconds = last ? Math.min(0.1, (time - last) / 1000) : 0;
      last = time;
      if (heldRef.current || hover || stage.contains(document.activeElement)) return;
      ITEMS.forEach((item, i) => {
        const radius = g.inner + (1 - item.closeness) * (g.outer - g.inner);
        motion.angle[i] += (motion.turn[i] * 2 * Math.PI * seconds) / period(radius, g.inner);
      });
      place();
    }

    place();
    // Only while it can be seen.
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entry.isIntersecting) frame = requestAnimationFrame(step);
    });
    seen.observe(stage);
    const enter = (event) => {
      if (event.pointerType === "mouse" && event.target.closest(".orbit-chip")) hover = true;
    };
    const leave = (event) => {
      if (event.pointerType === "mouse" && !event.relatedTarget?.closest?.(".orbit-chip")) hover = false;
    };
    const resetHover = () => {
      hover = false;
    };
    stage.addEventListener("pointerover", enter);
    stage.addEventListener("pointerout", leave);
    stage.addEventListener("pointerleave", resetHover);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      stage.removeEventListener("pointerover", enter);
      stage.removeEventListener("pointerout", leave);
      stage.removeEventListener("pointerleave", resetHover);
    };
  }, [motion, g.inner, g.outer, g.stretch, g.width, g.height]);

  // On a phone a short name is shown, so the first tap gives the full one and
  // the second follows the link. The keyboard (detail 0) goes straight there.
  const tap = (item) => (event) => {
    if (!g.narrow || event.detail === 0 || named === item.label) return;
    event.preventDefault();
    setNamed(item.label);
  };

  return (
    <div
      ref={stageRef}
      className="orbit-stage"
      data-narrow={g.narrow || undefined}
      style={{ height: g.height }}
      onPointerDown={(event) => !event.target.closest(".orbit-chip") && setNamed(null)}
    >
      <svg width={g.width} height={g.height} aria-hidden="true">
        {ITEMS.map((item) => (
          <line
            key={item.label}
            data-kind={item.kind}
            x1={g.width / 2}
            y1={g.height / 2}
            strokeWidth={0.8 + 2.4 * item.closeness}
            strokeDasharray={item.closeness < DASH_BELOW ? "3 5" : undefined}
          />
        ))}
      </svg>
      <ul>
        {ITEMS.map((item) => {
          const Chip = item.href ? Link : "button";
          return (
            <li key={item.label} className="orbit-body" style={{ zIndex: named === item.label ? 200 : Math.round(item.closeness * 100) + 1 }}>
              <Chip
                {...(item.href ? { to: item.href } : { type: "button" })}
                className="orbit-chip"
                data-kind={item.kind}
                data-linked={Boolean(item.href)}
                data-named={named === item.label || undefined}
                aria-label={describeItem(item)}
                onClick={tap(item)}
              >
                <span className="orbit-short">{g.narrow ? item.short : item.label}</span>
                {g.narrow && item.short !== item.label && <span className="orbit-name">{item.label}</span>}
              </Chip>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Orbit() {
  const [paused, setPaused] = useState(false);
  const [list, setList] = useState(false);
  const ref = useRef(null);
  const width = useStageWidth(ref);
  if (ITEMS.length === 0) return null;
  const moving = width > 0 && !list;

  return (
    <div ref={ref} className="orbit">
      {moving ? (
        <Stage width={width} paused={paused} />
      ) : (
        <ul className="orbit-list">
          {ITEMS.map((item) => (
            <li key={item.label}>
              {item.href ? (
                <Link to={item.href} className="orbit-chip" data-kind={item.kind} data-linked="true" aria-label={describeItem(item)}>
                  {item.label}
                </Link>
              ) : (
                <span className="orbit-chip">{item.label}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      <ul className="orbit-legend" aria-label="Colour key">
        {Object.entries(KINDS)
          .filter(([kind]) => ITEMS.some((item) => item.kind === kind))
          .map(([kind, label]) => (
            <li key={kind} data-kind={kind}>
              <i aria-hidden="true" />
              {label}
            </li>
          ))}
      </ul>
      <div className="orbit-footer">
        <p>Closer means used more in projects{moving ? ", and goes round faster" : "; listed closest first"}.</p>
        {width > 0 && (
          <div className="orbit-controls">
            {moving && (
              <button type="button" className="home-pill" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
                {paused ? "Resume orbit" : "Pause orbit"}
              </button>
            )}
            <button type="button" className="home-pill" onClick={() => setList((l) => !l)}>
              {list ? "Show as orbit" : "Show as list"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ContributionPanel({ data }) {
  return (
    <div className="border border-blush bg-surface p-5">
      <p className="font-medium text-ink">
        GitHub:{" "}
        <a className="text-accent-deep hover:underline" href={`https://github.com/${data.user}`} target="_blank" rel="noreferrer">
          {data.user}
        </a>
      </p>
      <p className="text-sm text-ink-soft">
        {data.total} contributions, {data.first} to {data.last}
      </p>
      <div className="contrib" role="img" aria-label={`Contribution graph: ${data.total} contributions in the past year`}>
        {data.weeks.map((week, w) => (
          <span key={w} style={{ "--c": w, justifyContent: w === 0 ? "flex-end" : undefined }}>
            {week.map((level, d) => (
              <i key={d} data-level={level} title={`${LEVEL_WORDS[level]} contributions`} />
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

// The bar repeats what the legend says in words, so it is hidden from readers.
function LanguageCard({ languages }) {
  const colour = (l, i) => (l.name === "Other" ? "#a79fb0" : LANGUAGE_COLOURS[i]);
  return (
    <div className="rounded-md border border-blush bg-paper p-5">
      <h3 className="font-display text-lg text-accent-deep">Most Used Languages</h3>
      <div className="lang-bar" aria-hidden="true">
        {languages.map((l, i) => (
          <span key={l.name} style={{ flexGrow: l.percent, background: colour(l, i) }} />
        ))}
      </div>
      <ul className="lang-legend">
        {languages.map((l, i) => (
          <li key={l.name}>
            <i style={{ background: colour(l, i) }} aria-hidden="true" />
            {l.name} {l.percent}%
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-ink-soft">Percentages measure code in GitHub repositories.</p>
    </div>
  );
}

export function TechPanels() {
  const graph = snapshot?.weeks;
  const languages = snapshot?.languages ?? [];
  return (
    <>
      <Orbit />
      {(Boolean(graph) || languages.length > 0) && (
        <div className="tech-github">
          <div className="tech-duo">
            {languages.length > 0 && <LanguageCard languages={languages} />}
            {graph && <ContributionPanel data={snapshot} />}
          </div>
        </div>
      )}
    </>
  );
}
