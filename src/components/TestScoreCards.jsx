// Test score cards, shared by /about and the homepage. Each score sits beside a
// bar sized to score / maximum; the numbers carry the meaning, so the bar is
// hidden from assistive technology.
import { testScores } from "../data/awards";

export function TestScoreCards() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {testScores.map((test) => (
        <li key={test.name} data-tilt className="flex flex-col border border-blush/70 bg-surface p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-medium text-ink">{test.name}</h3>
            <span className="text-sm text-ink-soft">{test.date}</span>
          </div>
          <p className="text-xs text-ink-soft">{test.fullName}</p>

          <p className="mt-4 font-display text-4xl font-medium leading-none text-accent-deep">
            {test.value.toFixed(test.decimals)}
            <span className="ml-2 text-base font-normal text-ink-soft">
              / {test.max.toFixed(test.decimals)}
            </span>
          </p>

          <dl className="mt-5 flex flex-col gap-3 border-t border-blush/70 pt-4 text-sm">
            {test.sections.map((section) => (
              <div key={section.label} className="flex flex-wrap items-baseline justify-between gap-x-3">
                <dt className="text-ink-soft">{section.label}</dt>
                <dd className="font-medium text-ink">
                  {section.value.toFixed(section.decimals)}
                  <span className="font-normal text-ink-soft"> / {section.max.toFixed(section.decimals)}</span>
                </dd>
                <dd className="score-track mt-1.5 h-1 w-full bg-blush/40" aria-hidden="true">
                  <div
                    className="score-fill h-full bg-accent-deep"
                    style={{ width: `${(section.value / section.max) * 100}%`, "--ticks": Math.ceil((section.value / section.max) * 20) }}
                  />
                </dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
  );
}
