// A two-stage flight: lift-off, separation, two descents and two landings.
// Scrolling sets how far it has got, so scrolling back reverses it. The server
// renders the end of the flight; the script moves the same elements.
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { FLIGHT_LAYOUTS } from "../../data/showcases";
import { flightPaths, flightState } from "../../lib/showcase";
import { useMotionMode, useScrollProgress } from "./hooks";

const PATHS = Object.fromEntries(Object.entries(FLIGHT_LAYOUTS).map(([name, layout]) => [name, flightPaths(layout)]));
// How much bigger than drawn the stages appear. lib/showcase.js's stacked
// offsets and the landing heights in the data allow for it.
const SIZE = 1.25;
const n = (value) => Math.round(value * 100) / 100;

// Every changing attribute, keyed by the element's data-part. Used both to
// render and to animate, so the two cannot disagree.
function attributes(p, name) {
  const s = flightState(p, PATHS[name]);
  const trail = (flown) => ({ strokeDasharray: `${n(flown)} 2`, opacity: flown > 0 ? 1 : 0 });
  const out = {
    "trail-ascent": trail(s.climbed),
    "trail-upper": trail(s.stages.upper.flown),
    "trail-booster": trail(s.stages.booster.flown),
    spark: { opacity: n(s.spark), transform: `scale(${n(1 + (1 - s.spark) * 2.2)})` },
    smoke: { opacity: n(s.smoke), transform: `scale(${n(0.5 + s.smoke * 0.5)})` },
    "label-liftoff": { opacity: s.climbed > 0 ? 1 : 0 },
    "label-separation": { opacity: s.separated ? 1 : 0 },
    "label-upper": { opacity: n(s.stages.upper.legs) },
    "label-booster": { opacity: n(s.stages.booster.legs) },
    "label-burn": { opacity: !s.stages.booster.landed && s.stages.booster.burn && s.separated ? 1 : 0 },
  };
  for (const [key, stage] of Object.entries(s.stages)) {
    out[key] = { transform: `translate(${n(stage.x)} ${n(stage.y)}) rotate(${n(stage.angle)}) scale(${SIZE})` };
    out[`flame-${key}`] = { opacity: stage.burn ? 1 : 0, transform: `scale(1 ${n(s.flicker)})` };
    out[`legs-${key}`] = { opacity: n(stage.legs) };
    out[`dust-${key}`] = { opacity: stage.landed ? 1 : 0 };
  }
  return out;
}

const DOM_NAMES = { strokeDasharray: "stroke-dasharray" };

function draw(root, p) {
  for (const svg of root.querySelectorAll("svg[data-layout]")) {
    for (const [part, values] of Object.entries(attributes(p, svg.dataset.layout))) {
      const element = svg.querySelector(`[data-part="${part}"]`);
      for (const [key, value] of Object.entries(values)) element.setAttribute(DOM_NAMES[key] ?? key, value);
    }
  }
}

// Drawn around its own centre, nose up.
function Flame({ part, y, attrs }) {
  return (
    <g transform={`translate(0 ${y})`}>
      <g data-part={part} {...attrs}>
        <path className="flight-flame" d="M-4.5 0Q-6 9 0 24Q6 9 4.5 0Z" />
        <path className="flight-flame-core" d="M-2 0Q-2.5 5 0 12Q2.5 5 2 0Z" />
      </g>
    </g>
  );
}

function Drawing({ name, labels }) {
  const layout = FLIGHT_LAYOUTS[name];
  const paths = PATHS[name];
  const a = attributes(1, name);
  const [sx, sy] = layout.ascent[3];
  const ux = layout.upper[3][0];
  const bx = layout.booster[3][0];
  const ground = layout.ground;
  const text = (part, x, y, anchor = "middle") => ({ "data-part": `label-${part}`, x, y, textAnchor: anchor, ...a[`label-${part}`] });
  return (
    <svg className={`flight-svg flight-${name}`} data-layout={name} viewBox={`0 0 ${layout.width} ${layout.height}`} aria-hidden="true">
      <path className="flight-ground" d={`M0 ${ground}H${layout.width}`} />
      <path className="flight-pad" d={`M${layout.pad - 22} ${ground}h44M${layout.pad - 14} ${ground}v-38`} />
      {[ux, bx].map((x) => (
        <path key={x} className="flight-pad" d={`M${x - 24} ${ground}h48`} />
      ))}
      {["ascent", "upper", "booster"].map((key) => (
        <path key={key} className={`flight-trail flight-trail-${key}`} d={paths[key].d} pathLength="1" data-part={`trail-${key}`} {...a[`trail-${key}`]} />
      ))}
      <g transform={`translate(${layout.pad} ${ground})`}>
        <g data-part="smoke" className="flight-smoke" {...a.smoke}>
          <circle cx="-16" cy="-7" r="13" />
          <circle cx="2" cy="-9" r="16" />
          <circle cx="20" cy="-6" r="11" />
          <circle cx="-32" cy="-4" r="8" />
        </g>
      </g>
      {[["upper", ux], ["booster", bx]].map(([key, x]) => (
        <g key={key} data-part={`dust-${key}`} className="flight-smoke" {...a[`dust-${key}`]}>
          <ellipse cx={x - 17} cy={ground - 3} rx="10" ry="3.5" />
          <ellipse cx={x + 17} cy={ground - 3} rx="10" ry="3.5" />
        </g>
      ))}
      <g transform={`translate(${sx} ${sy})`}>
        <g data-part="spark" {...a.spark}>
          <circle className="flight-spark" r="14" />
        </g>
      </g>

      <g data-part="booster" {...a.booster}>
        <Flame part="flame-booster" y={26} attrs={a["flame-booster"]} />
        <g data-part="legs-booster" className="flight-legs" {...a["legs-booster"]}>
          <path d="M-6 17L-14 30M6 17L14 30" />
        </g>
        <rect className="flight-booster" x="-6.5" y="-26" width="13" height="52" rx="1.5" />
        <path className="flight-fins" d="M-6.5 -22h-5M6.5 -22h5" />
        <path className="flight-band" d="M-6.5 -18H6.5" />
      </g>
      <g data-part="upper" {...a.upper}>
        <Flame part="flame-upper" y={17} attrs={a["flame-upper"]} />
        <g data-part="legs-upper" className="flight-legs" {...a["legs-upper"]}>
          <path d="M-6 10L-12 21M6 10L12 21" />
        </g>
        <path className="flight-upper" d="M-6.5 17V-5Q-6 -13 0 -18Q6 -13 6.5 -5V17Z" />
      </g>

      <text {...text("liftoff", layout.pad - 22, ground + 24, "start")}>{labels.liftoff}</text>
      <text {...text("separation", sx - 12, sy - 26, "end")} dx={name === "narrow" ? 18 : 0}>{labels.separation}</text>
      <text {...text("upper", ux, ground + 24)}>{labels.upper}</text>
      <text {...text("booster", bx, ground + 24)}>{labels.booster}</text>
      <text {...text("burn", bx - 20, ground - 70, "end")} className="flight-burn-label">{labels.burn}</text>
    </svg>
  );
}

export function FlightProfile({ showcase }) {
  const track = useRef(null);
  const chase = useRef(null);
  const live = useMotionMode() === "live";

  useEffect(() => {
    if (!live) return undefined;
    const root = track.current;
    const flight = { p: 0 };
    // Follows the scroll position closely, smoothing over wheel steps.
    const to = gsap.quickTo(flight, "p", { duration: 0.3, ease: "power2.out", onUpdate: () => draw(root, flight.p) });
    let first = true;
    chase.current = (p) => {
      if (first) {
        first = false;
        flight.p = p;
        draw(root, p);
      }
      to(p);
    };
    return () => {
      chase.current = null;
      gsap.killTweensOf(flight);
      draw(root, 1);
    };
  }, [live]);

  useScrollProgress(track, (p) => chase.current?.(p), live);

  return (
    <div ref={track} className="showcase-track" data-kind="flight">
      <figure className="showcase-stage flight" aria-label={showcase.label}>
        <div className="flight-view">
          {Object.keys(FLIGHT_LAYOUTS).map((name) => (
            <Drawing key={name} name={name} labels={showcase.labels} />
          ))}
        </div>
        <figcaption className="showcase-caption">{showcase.note}</figcaption>
      </figure>
      <div className="showcase-runway" aria-hidden="true" />
    </div>
  );
}
