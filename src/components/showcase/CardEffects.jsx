// Effects drawn over a whole project card: the Cherenkov particle and the
// sparkle. They are only decoration, so they are hidden from assistive
// technology and never take a click.
import { useId } from "react";
import { createPortal } from "react-dom";
import { cherenkovCone } from "../../lib/showcase";

export const Overlay = ({ target, children }) =>
  target ? createPortal(<div className="card-effects" aria-hidden="true">{children}</div>, target) : null;

const LENGTH = 260;

// Drawn with the particle at (0, 0). The colour is `currentColor`, so whoever
// moves it can also turn it from one colour to another.
export function CherenkovParticle({ index }) {
  const id = useId();
  const cone = cherenkovCone({ index, length: LENGTH });
  if (!cone) return null;
  const [x, y] = cone.edge;
  return (
    <svg className="cherenkov" viewBox="-300 -210 320 420" width="320" height="420">
      <defs>
        {/* Fades the light out behind the particle. */}
        <linearGradient id={`${id}fade`} gradientUnits="userSpaceOnUse" x1="-290" x2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <mask id={`${id}mask`} maskUnits="userSpaceOnUse" x="-300" y="-210" width="320" height="420">
          <rect x="-300" y="-210" width="320" height="420" fill={`url(#${id}fade)`} />
        </mask>
      </defs>
      <g mask={`url(#${id}mask)`} fill="none" stroke="currentColor">
        <path d={`M${x} ${-y}L0 0L${x} ${y}Z`} fill="currentColor" fillOpacity="0.14" stroke="none" />
        {cone.circles.map((c) => (
          <circle key={c.x} cx={c.x} cy="0" r={c.r} strokeWidth="1" opacity="0.45" />
        ))}
        <path d={`M${x} ${-y}L0 0L${x} ${y}`} strokeWidth="2.5" />
        <path d="M-290 0H0" strokeWidth="1.5" />
      </g>
      <circle r="11" fill="currentColor" opacity="0.3" />
      <circle r="5" fill="currentColor" />
    </svg>
  );
}

// Four-pointed stars scattered over the card, each twinkling once.
const STARS = Array.from({ length: 48 }, (_, i) => ({
  left: `${(i * 61 + 7) % 97}%`,
  top: `${(i * 43 + 5) % 93}%`,
  "--size": `${10 + ((i * 7) % 18)}px`,
  "--late": `${((i * 11) % 19) * 55}ms`,
  "--tone": i % 5,
}));

// The wrapper carries the colour and the glow; the star inside is cut to shape.
export const Sparkles = ({ colours }) =>
  STARS.map((style, i) => (
    <i key={i} className="sparkle" style={{ ...style, color: colours[style["--tone"] % colours.length] }}>
      <i />
    </i>
  ));
