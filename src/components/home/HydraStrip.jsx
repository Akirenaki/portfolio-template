// The Hydra inside the top bar on phones: a small window on the figure, lying on
// its side, that follows the reader from the head to the tail. At the top of the
// page it shows all the stars, scattered and unconnected; scrolling assembles
// them and moves in to the head. Prerendered, so without JavaScript it is a row
// of section links that can be swiped.
import { HYDRA_STARS } from "../../data/hydra";
import { starColour } from "../../lib/hydra";
import { SECTIONS, starRadius } from "../../lib/hydra-sections";
import { HEIGHT, heightAt, LAYOUT, path } from "./hydra-strip";

export function HydraStrip() {
  // Head first, for a window about 180px wide.
  const lift = HEIGHT / 2 - 4 - heightAt(90, 180);
  const q = LAYOUT.points.map(([x, y]) => [x, y + lift]);
  return (
    <nav className="hydra-strip" aria-label="Page sections, drawn as the constellation Hydra">
      <noscript>
        <style>{".hydra-strip path { stroke-dasharray: none; }"}</style>
      </noscript>
      <div className="hydra-strip-window" data-more-after>
        <svg width={LAYOUT.width} height={HEIGHT}>
          <path className="hydra-strip-line" d={path(q)} />
          <path className="hydra-strip-progress" />
          {HYDRA_STARS.map((star, i) => {
            const section = SECTIONS.findIndex((s) => s.star === i);
            const [x, y] = q[i];
            const r = Math.max(2, starRadius(star.mag) * 0.6);
            const colour = starColour(star.bv);
            const body = (
              <>
                {section >= 0 && <circle className="hydra-strip-hit" cx={x} cy={y} r="22" />}
                <circle cx={x} cy={y} r={r * 2.4} data-r={r * 2.4} fill={colour} opacity="0.24" />
                <circle cx={x} cy={y} r={r} data-r={r} fill={colour} />
                {section >= 0 && (
                  <text x={x} y={y + (SECTIONS[section].above ? -10 : 19)}>
                    {SECTIONS[section].label}
                  </text>
                )}
              </>
            );
            return section >= 0 ? (
              <a key={star.hip} href={`#${SECTIONS[section].id}`} data-star={i} data-section={section}>
                {body}
              </a>
            ) : (
              <g key={star.hip} data-star={i}>
                {body}
              </g>
            );
          })}
        </svg>
      </div>
    </nav>
  );
}
