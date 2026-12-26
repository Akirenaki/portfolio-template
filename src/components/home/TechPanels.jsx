// The homepage's tech stack: three orbits (languages, frameworks, tools), then
// the GitHub panels. The orbit is one list per ring; home.css lays the lists
// out as orbits where there is room and as rows of chips where there is not.
// The GitHub figures are written at build time (scripts/fetch-github.mjs); with
// no file, there is no panel.
import { useState } from "react";
import { Link } from "react-router";
import { orbitRings } from "../../lib/tools";

const snapshot = Object.values(
  import.meta.glob("../../data/generated/github.json", { eager: true, import: "default" })
)[0];

const LANGUAGE_COLOURS = ["#b23e82", "#5f7ac5", "#8a5cc4", "#e08bb8", "#3b3f8c", "#4f9a94"];
const LEVEL_WORDS = ["No", "Few", "Some", "Many", "Most"];

// Orbit radii in px, inner to outer. Kepler's third law gives the periods:
// T is proportional to r^1.5, so 12s at 90px is about 31s and 56s further out.
const RINGS = {
  languages: { label: "Languages", radius: 90, start: -90 },
  frameworks: { label: "Frameworks", radius: 170, start: -68 },
  tools: { label: "Tools", radius: 250, start: -76 },
};
const period = (radius) => 12 * (radius / RINGS.languages.radius) ** 1.5;

// x and y are separate elements, each swinging as a sine wave, so the path is
// an ellipse (a circle seen at an angle) animated with transforms only. A
// negative delay puts each body at its phase; with motion off, the same phase
// places it through cos() and sin().
function Body({ item, phase, seconds }) {
  const delay = (degrees) => `${-(((degrees % 360) + 360) % 360 / 360) * seconds}s`;
  return (
    <li
      className="orbit-body"
      style={{ "--phase": `${phase}deg`, "--period": `${seconds}s`, "--dx": delay(phase), "--dy": delay(phase - 90) }}
    >
      <span className="orbit-y">
        {item.href ? (
          <Link to={item.href} className="orbit-chip" aria-label={`${item.label}: ${item.count} ${item.count === 1 ? "project" : "projects"}`}>
            {item.label}
          </Link>
        ) : (
          <span className="orbit-chip">{item.label}</span>
        )}
      </span>
    </li>
  );
}

function Orbit() {
  const [paused, setPaused] = useState(false);
  const rings = orbitRings().filter((r) => r.items.length > 0);
  return (
    <div className="orbit" data-paused={paused || undefined}>
      <div className="orbit-stage">
        {rings.map(({ ring, items }) => {
          const { label, radius, start } = RINGS[ring];
          return (
            <div key={ring} className="orbit-ring" data-ring={ring} style={{ "--ry": `${radius}px` }}>
              <h3 className="orbit-label">{label}</h3>
              <ul>
                {items.map((item, i) => (
                  <Body key={item.label} item={item} phase={start + (i * 360) / items.length} seconds={period(radius)} />
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <div className="orbit-footer">
        <p className="orbit-legend" aria-hidden="true">
          {rings.map(({ ring }, i) => (
            <span key={ring} data-ring={ring}>
              <i />
              {["Inner", "Middle", "Outer"][i]} ring: {RINGS[ring].label.toLowerCase()}
            </span>
          ))}
        </p>
        <button type="button" className="home-pill orbit-pause" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
          {paused ? "Resume orbit" : "Pause orbit"}
        </button>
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
            {graph && <ContributionPanel data={snapshot} />}
            {languages.length > 0 && <LanguageCard languages={languages} />}
          </div>
        </div>
      )}
    </>
  );
}
