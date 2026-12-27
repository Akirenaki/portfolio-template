// The constellation Hydra as the homepage's section navigation. At the top of
// the page its stars hang behind the hero, unconnected, as they would look from
// a random point in space. Scrolling moves the viewpoint back to the Sun, draws
// the figure from head to tail and gathers it into a rail at the left, turned
// head-up. Phones get the same inside the top bar (HydraStrip), with a progress
// bar. It is an enhancement: nothing on the page depends on it.
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { HYDRA_LINE, HYDRA_STARS } from "../../data/hydra";
import parallaxes from "../../data/hydra-parallaxes.json";
import { bounds, headUpAngle, projectStars, rotate, spreadLabels, starColour } from "../../lib/hydra";
import { SECTIONS, starRadius as radius } from "../../lib/hydra-sections";
import { createScene, placeStars, randomView, viewChart } from "../../lib/hydra3d";
import { alongLine } from "./hydra-line";
import { createStripPainter } from "./hydra-strip";
import { HydraStrip } from "./HydraStrip";

const POINTS = projectStars(HYDRA_STARS);
const TURN = headUpAngle(POINTS[0], POINTS[POINTS.length - 1]);
const RAIL = rotate(POINTS, TURN);
const SCENE = createScene(placeStars(HYDRA_STARS, parallaxes.stars));
// One viewpoint per page load, so it changes on each visit but not on the way
// back from another page.
let startView;

export function HydraRail() {
  const [mounted, setMounted] = useState(false);
  const svgRef = useRef(null);
  const barRef = useRef(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const svg = svgRef.current;
    if (!mounted || !svg) return undefined;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stars = [...svg.querySelectorAll("[data-star]")];
    const faint = svg.querySelector(".hydra-line");
    const lit = svg.querySelector(".hydra-progress");
    let frame = 0;
    const paintStrip = createStripPainter(document.querySelector(".hydra-strip"), () => schedule());
    startView ||= randomView(SCENE, POINTS);

    function draw() {
      frame = 0;
      const width = document.documentElement.clientWidth;
      const height = window.innerHeight;
      const wide = width > 850;
      const nav = document.querySelector("header")?.offsetHeight ?? 76;
      const y = window.scrollY;
      const sections = SECTIONS.map((s) => document.getElementById(s.id));
      if (sections.some((s) => !s)) return;
      const hero = sections[0].getBoundingClientRect();

      const offset = nav + 16;
      const max = document.documentElement.scrollHeight - height;
      const stops = sections.map((s) => Math.min(max, Math.max(0, s.getBoundingClientRect().top + y - offset)));
      let n = 0;
      while (n < SECTIONS.length - 1 && y >= stops[n + 1] - 2) n++;
      if (y >= max - 2) n = SECTIONS.length - 1;

      if (barRef.current) barRef.current.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

      // 0 at the top, 1 once assembled. With reduced motion it is one or the
      // other, and the stars start where the chart has them.
      let t = Math.min(1, y / (height * 0.75));
      if (still.matches) t = t > 0.3 ? 1 : 0;
      const e = t * t * (3 - 2 * t);
      const points = still.matches
        ? POINTS
        : viewChart(SCENE, { yaw: startView.yaw * (1 - e), pitch: startView.pitch * (1 - e) }, POINTS);

      // How far the reader is from the current section's star to the next.
      const next = Math.min(n + 1, SECTIONS.length - 1);
      const f = next === n ? 0 : Math.min(1, Math.max(0, (y - stops[n]) / (stops[next] - stops[n] || 1)));
      const reading = { n, next, f, end: y >= max - 2 };
      if (!wide) return paintStrip({ points, e, reading, y });

      // Both layouts use one scale for x and y, so the figure is never stretched.
      const flat = bounds(POINTS);
      const heroScale = Math.min(
        (width - 140) / (flat.maxX - flat.minX),
        (height * 0.72) / (flat.maxY - flat.minY)
      );
      const rail = bounds(RAIL);
      const railScale = Math.min((height - nav - 56) / (rail.maxY - rail.minY), 120 / (rail.maxX - rail.minX));
      const scale = heroScale + (railScale - heroScale) * e;
      const centreX = (width / 2) * (1 - e) + (30 - rail.minX * railScale) * e;
      const centreY =
        (hero.top + hero.height * 0.46) * (1 - e) + (nav + 28 - rail.minY * railScale) * e;
      const q = rotate(points, TURN * e).map(([px, py]) => [centreX + px * scale, centreY + py * scale]);
      const { total, reached } = alongLine(q, reading);

      // The line is drawn from the head as the stars come together: nothing
      // joins them until the reader scrolls.
      const line = "M" + HYDRA_LINE.map((i) => q[i].join(",")).join("L");
      faint.setAttribute("d", line);
      lit.setAttribute("d", line);
      faint.style.strokeDasharray = `${total * e} 99999`;
      lit.style.strokeDasharray = `${reached * e} 99999`;

      // Labels only once the hero has left, so they never sit over its text.
      const docked = e > 0.9 && hero.bottom <= nav + 24;
      svg.classList.toggle("is-docked", docked);
      svg.style.clipPath = `inset(${nav}px 0 0 0)`;

      // The dark band fades in and out, so only its solid middle counts.
      const bands = [...document.querySelectorAll("[data-band]")].map((el) => {
        const { top, bottom } = el.getBoundingClientRect();
        const fade = el.dataset.band === "dark" ? 72 : 0;
        return { kind: el.dataset.band, rect: { top: top + fade, bottom: bottom - fade } };
      });
      // In the background they are only a little stronger than the drifting
      // field; they reach full strength as the figure comes together.
      svg.style.opacity = 0.4 + 0.6 * e;
      const linked = stars.filter((el) => el.dataset.section !== undefined);
      const labelY = spreadLabels(linked.map((el) => q[+el.dataset.star][1]), 20, nav + 14, height - 14);

      for (const el of stars) {
        const [x, sy] = q[+el.dataset.star];
        for (const circle of el.querySelectorAll("circle")) {
          circle.setAttribute("cx", x);
          circle.setAttribute("cy", sy);
          circle.setAttribute("r", circle.dataset.r * (circle.classList.contains("hydra-hit") ? 1 : 0.7 + 0.3 * e));
        }
      }
      linked.forEach((el, k) => {
        const i = +el.dataset.section;
        const text = el.querySelector("text");
        // Clear of any neighbouring star on the same line (the head is crowded).
        const own = q[+el.dataset.star][0];
        const clear = q.filter(([px, py]) => px > own && px - own < 50 && Math.abs(py - labelY[k]) < 12);
        text.setAttribute("x", Math.max(own + 18, ...clear.map(([px]) => px + 14)));
        text.setAttribute("y", labelY[k] + 4);
        el.dataset.band = bands.find((b) => labelY[k] >= b.rect.top && labelY[k] < b.rect.bottom)?.kind ?? "";
        el.setAttribute("tabindex", docked ? "0" : "-1");
        if (i === n) el.setAttribute("aria-current", "location");
        else el.removeAttribute("aria-current");
      });
    }

    // The contact form says a message went: send a light along the line. Not on
    // phones (no rail) or with reduced motion; the form's own reply is enough.
    const pulse = svg.querySelector(".hydra-pulse");
    const flash = svg.querySelector(".hydra-flash");
    const media = gsap.matchMedia();
    media.add("(min-width: 851px) and (prefers-reduced-motion: no-preference)", (context) => {
      // context.add runs at once and records the tweens, so they revert with it.
      const send = () => context.add(() => {
        if (!svg.classList.contains("is-docked")) return;
        const travel = { t: 0 };
        const place = () => {
          const point = faint.getPointAtLength(travel.t * faint.getTotalLength());
          gsap.set(pulse, { attr: { cx: point.x, cy: point.y } });
        };
        gsap
          .timeline()
          .set(pulse, { opacity: 1 })
          .to(travel, { t: 1, duration: 1.6, ease: "power2.inOut", onUpdate: place })
          .set(pulse, { opacity: 0 })
          .add(() => {
            const end = faint.getPointAtLength(faint.getTotalLength());
            gsap.set(flash, { attr: { cx: end.x, cy: end.y } });
          })
          .fromTo(flash, { opacity: 1, scale: 1 }, { opacity: 0, scale: 4, duration: 0.8, ease: "power1.out" });
      });
      window.addEventListener("contact:sent", send);
      return () => window.removeEventListener("contact:sent", send);
    });

    const schedule = () => {
      frame ||= requestAnimationFrame(draw);
    };
    draw();
    const resize = new ResizeObserver(schedule);
    resize.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    still.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      media.revert();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      still.removeEventListener("change", schedule);
      paintStrip.stop();
    };
  }, [mounted]);

  // The top bar figure is prerendered; the rest needs the window.
  const strip = <HydraStrip />;
  if (!mounted) return strip;

  return (
    <>
      {strip}
      <div ref={barRef} className="hydra-bar" aria-hidden="true" />
      <nav className="hydra-nav" aria-label="Page sections, drawn as the constellation Hydra">
        <svg ref={svgRef} className="hydra">
          <path className="hydra-line" />
          <path className="hydra-progress" />
          {HYDRA_STARS.map((star, i) => {
            const section = SECTIONS.findIndex((s) => s.star === i);
            const r = radius(star.mag);
            const colour = starColour(star.bv);
            const body = (
              <>
                <title>{`${star.name}, magnitude ${star.mag}`}</title>
                <circle className="hydra-hit" r={r + 7} data-r={r + 7} />
                <circle r={r * 2.4} data-r={r * 2.4} fill={colour} opacity="0.16" />
                <circle className="hydra-star" r={r} data-r={r} fill={colour} style={{ animationDelay: `${-i * 0.4}s` }} />
                {section >= 0 && <text>{SECTIONS[section].label}</text>}
              </>
            );
            return section >= 0 ? (
              <a key={star.hip} href={`#${SECTIONS[section].id}`} data-star={i} data-section={section} tabIndex={-1}>
                {body}
              </a>
            ) : (
              <g key={star.hip} data-star={i}>
                {body}
              </g>
            );
          })}
          <circle className="hydra-pulse" r="5" aria-hidden="true" />
          <circle className="hydra-flash" r="6" aria-hidden="true" />
        </svg>
      </nav>
    </>
  );
}
