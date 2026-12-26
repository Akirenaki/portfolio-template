// Each role as a bar on a shared year axis. Dates come from `dateRange`. The
// page is prerendered with the build date and updated to today's in the browser.
import { useEffect, useId, useState } from "react";
import { PlaceholderImage } from "../PlaceholderMedia";
import { ContentGate } from "../ContentGate";
import { axisPosition, overlaps, timeline } from "../../lib/homepage";

const QUARTERS = ["Jan", "Apr", "Jul", "Oct"];
const buildDate = new Date(typeof __BUILD_DATE__ !== "undefined" ? __BUILD_DATE__ : Date.now());

export function ExperienceTimeline({ roles }) {
  const [now, setNow] = useState(buildDate);
  useEffect(() => setNow(new Date()), []);
  const { years, bars } = timeline(roles, now);
  // The role under the pointer or keyboard focus; its contemporaries light up.
  const [active, setActive] = useState(null);
  const id = useId();
  const together = active === null || !bars[active] ? [] : overlaps(bars, active);
  const name = (role) => role.CVTitle ?? role.title;
  const state = (i) => {
    if (active === null) return undefined;
    if (i === active) return "active";
    return together.includes(i) ? "overlap" : "apart";
  };

  return (
    <div style={{ "--years": years.length, "--today": axisPosition(now, years[0], years.length) }}>
      <div className="time-axis" aria-hidden="true">
        {years.map((year) => (
          <div key={year}>
            <p>{year}</p>
            <div className="time-months">
              {QUARTERS.map((month) => (
                <span key={month}>{month}</span>
              ))}
            </div>
          </div>
        ))}
        <span className="time-today-label">Today</span>
      </div>
      <ol className="flex flex-col gap-7">
        {roles.map((role, i) => (
          <li
            key={role.title}
            className="time-role"
            tabIndex={0}
            data-state={state(i)}
            aria-describedby={`${id}-${i}`}
            onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
            onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
            onFocus={() => setActive(i)}
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setActive(null)}
          >
            <p id={`${id}-${i}`} className="sr-only">
              {overlaps(bars, i).length
                ? `Overlaps in time with ${overlaps(bars, i).map((j) => name(roles[j])).join(", ")}.`
                : "Does not overlap with the other roles shown."}
            </p>
            <ContentGate item={role} title={role.title}>
              <div className="flex items-center gap-4">
                {role.image && (
                  <PlaceholderImage
                    src={role.image}
                    alt=""
                    aspect="1/1"
                    className="!w-13 shrink-0 border border-blush bg-surface !object-contain"
                  />
                )}
                <div className="min-w-0">
                  <h3 className="font-medium text-ink">{role.CVTitle ?? role.title}</h3>
                  <p className="text-sm text-ink-soft">{role.CVGroupTitle ?? role.org}</p>
                </div>
              </div>
            </ContentGate>
            <div className="time-track" aria-hidden="true">
              <span style={{ left: `${bars[i].left * 100}%`, width: `${bars[i].width * 100}%` }} />
            </div>
            {/* The dates sit at the bar: from its start, or back from its end
                when it begins in the right half, so they never run off. */}
            <p
              className="time-dates"
              style={
                bars[i].left > 0.5
                  ? { textAlign: "right", paddingRight: `${Math.max(0, 1 - bars[i].left - bars[i].width) * 100}%` }
                  : { paddingLeft: `${bars[i].left * 100}%` }
              }
            >
              {role.dateRange}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}
