// Technologies orbiting a core, with the GitHub panel beside them. The GitHub
// figures are written at build time (scripts/fetch-github.mjs); with no file,
// there is no panel.
import { technicalStack } from "../../data/awards";

const snapshot = Object.values(
  import.meta.glob("../../data/generated/github.json", { eager: true, import: "default" })
)[0];

const LANGUAGE_COLOURS = ["#b23e82", "#5f7ac5", "#8a5cc4", "#e08bb8", "#3b3f8c", "#4f9a94"];
const LEVEL_WORDS = ["No", "Few", "Some", "Many", "Most"];

function Orbit() {
  const items = technicalStack.daily.flatMap((name) => name.split(" / "));
  return (
    // Focusable so keyboard users can stop the movement too.
    <ul className="orbit" tabIndex={0} aria-label="Most used technologies">
      {items.map((name, i) => (
        <li key={name} style={{ "--a": `${(i * 360) / items.length}deg` }}>
          {name}
        </li>
      ))}
    </ul>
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
    </div>
  );
}

export function TechPanels() {
  const graph = snapshot?.weeks;
  const languages = snapshot?.languages ?? [];
  const hasData = Boolean(graph) || languages.length > 0;
  return (
    <div className={hasData ? "tech-duo" : ""}>
      <Orbit />
      {hasData && (
        <div className="flex flex-col gap-4">
          {graph && <ContributionPanel data={snapshot} />}
          {languages.length > 0 && <LanguageCard languages={languages} />}
        </div>
      )}
    </div>
  );
}
