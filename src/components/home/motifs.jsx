// The drawing a featured project can ask for with `homepageMotif` (see
// data/projects.js). All are decoration: hidden from assistive technology, and
// an unknown or missing name draws nothing, leaving a plain card.

// A flight from launch to landing. The path draws itself as the card scrolls up.
function Trajectory() {
  return (
    <svg className="motif motif-trajectory" viewBox="0 0 320 56" aria-hidden="true" focusable="false">
      <path className="motif-ground" d="M4 51H64M256 51H316" />
      <path className="motif-route" d="M34 51C52 14 100 5 156 7S264 26 286 50" />
      <path className="motif-flight" pathLength="1" d="M34 51C52 14 100 5 156 7S264 26 286 50" />
      <circle cx="34" cy="51" r="3.5" />
      <path className="motif-touchdown" d="M279 51h14l-7-9z" />
    </svg>
  );
}

// A particle track and the cone of light behind it, shown on hover or focus.
function LightCone() {
  return (
    <svg className="motif motif-cone" viewBox="0 0 400 300" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="cherenkov" x1="1" x2="0">
          <stop offset="0" stopColor="#5f7ac5" stopOpacity="0.28" />
          <stop offset="1" stopColor="#5f7ac5" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path fill="url(#cherenkov)" d="M384 150L40 -30V330Z" />
      <path className="motif-edge" d="M40 -30L384 150L40 330" />
      <path className="motif-track" d="M0 150H384" />
      <circle cx="384" cy="150" r="4" />
    </svg>
  );
}

// Points from two catalogues (dots and rings) joining in pairs.
const PAIRS = [
  [14, 14, 30, 36], [66, 40, 82, 20], [112, 12, 124, 38], [166, 34, 150, 12],
  [204, 14, 216, 40], [262, 42, 248, 18], [300, 16, 308, 40],
];
function CrossMatch() {
  return (
    <svg className="motif motif-match" viewBox="0 0 320 56" aria-hidden="true" focusable="false">
      {PAIRS.map(([x1, y1, x2, y2], i) => (
        <g key={x1} style={{ "--i": i }}>
          <path pathLength="1" d={`M${x1} ${y1}L${x2} ${y2}`} />
          <circle className="motif-first" cx={x1} cy={y1} r="4" />
          <circle className="motif-second" cx={x2} cy={y2} r="4.5" />
        </g>
      ))}
    </svg>
  );
}

const MOTIFS = { trajectory: Trajectory, "light-cone": LightCone, "cross-match": CrossMatch };

export function Motif({ name }) {
  const Drawing = Object.hasOwn(MOTIFS, name ?? "") ? MOTIFS[name] : null;
  return Drawing ? <Drawing /> : null;
}
