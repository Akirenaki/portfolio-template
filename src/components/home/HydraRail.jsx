// The constellation Hydra as the homepage's section navigation. At the top of
// the page it sits faintly behind the hero, north up; on scroll it gathers into
// a rail at the left, turned head-up. Phones keep the hero figure and get a
// progress bar. It is an enhancement: nothing on the page depends on it.
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { HYDRA_LINE, HYDRA_STARS } from "../../data/hydra";
import { bounds, headUpAngle, projectStars, rotate, spreadLabels, starColour } from "../../lib/hydra";

// Section id -> the star that links to it.
export const SECTIONS = [
  { id: "home", label: "Home", star: 0 },
  { id: "works", label: "Works", star: 6 },
  { id: "awards", label: "Awards", star: 8 },
  { id: "writing", label: "Writing", star: 9 },
  { id: "stack", label: "Tech stack", star: 10 },
  { id: "experience", label: "Experience", star: 12 },
  { id: "education", label: "Education", star: 13 },
  { id: "certifications", label: "Certifications", star: 15 },
  { id: "contact", label: "Contact", star: 16 },
];

const POINTS = projectStars(HYDRA_STARS);
const TURN = headUpAngle(POINTS[0], POINTS[POINTS.length - 1]);
const RAIL = rotate(POINTS, TURN);
const radius = (mag) => Math.max(2.5, (5.2 - mag) * 2.1);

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

      let t = Math.min(1, y / (height * 0.75));
      if (still.matches) t = t > 0.3 ? 1 : 0;
      if (!wide) t = 0;
      const e = t * t * (3 - 2 * t);

      // Both layouts use one scale for x and y, so the figure is never stretched.
      const flat = bounds(POINTS);
      const heroScale = Math.min(
        (width - (wide ? 140 : 32)) / (flat.maxX - flat.minX),
        (height * (wide ? 0.72 : 0.4)) / (flat.maxY - flat.minY)
      );
      const rail = bounds(RAIL);
      const railScale = Math.min((height - nav - 56) / (rail.maxY - rail.minY), 120 / (rail.maxX - rail.minX));
      const scale = heroScale + (railScale - heroScale) * e;
      const centreX = (width / 2) * (1 - e) + (30 - rail.minX * railScale) * e;
      const centreY =
        (hero.top + hero.height * (wide ? 0.46 : 0.3)) * (1 - e) + (nav + 28 - rail.minY * railScale) * e;
      const q = rotate(POINTS, TURN * e).map(([px, py]) => [centreX + px * scale, centreY + py * scale]);

      // Length along the figure line, up to the point the reader has reached.
      const along = [0];
      for (let i = 1; i < HYDRA_LINE.length; i++) {
        const a = q[HYDRA_LINE[i - 1]];
        const b = q[HYDRA_LINE[i]];
        along.push(along[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
      }
      const lengthAt = (star) => along[HYDRA_LINE.lastIndexOf(star)];

      const offset = nav + 16;
      const max = document.documentElement.scrollHeight - height;
      const stops = sections.map((s) => Math.min(max, Math.max(0, s.getBoundingClientRect().top + y - offset)));
      let n = 0;
      while (n < SECTIONS.length - 1 && y >= stops[n + 1] - 2) n++;
      if (y >= max - 2) n = SECTIONS.length - 1;
      const next = Math.min(n + 1, SECTIONS.length - 1);
      const f = next === n ? 0 : Math.min(1, Math.max(0, (y - stops[n]) / (stops[next] - stops[n] || 1)));
      const from = n === 0 ? 0 : lengthAt(SECTIONS[n].star);
      const reached = y >= max - 2 ? along.at(-1) : from + f * (lengthAt(SECTIONS[next].star) - from);

      const d = "M" + HYDRA_LINE.map((i) => q[i].join(",")).join("L");
      faint.setAttribute("d", d);
      lit.setAttribute("d", d);
      lit.style.strokeDasharray = `${reached * e} 99999`;

      // Labels only once the hero has left, so they never sit over its text.
      const docked = wide && e > 0.9 && hero.bottom <= nav + 24;
      svg.classList.toggle("is-docked", docked);
      svg.style.display = !wide && hero.bottom < nav ? "none" : "";
      svg.style.clipPath = `inset(${nav}px 0 0 0)`;

      document.body.toggleAttribute("data-hero-view", hero.bottom > height * 0.35);
      // The dark band fades in and out, so only its solid middle counts.
      const bands = [...document.querySelectorAll("[data-band]")].map((el) => {
        const { top, bottom } = el.getBoundingClientRect();
        const fade = el.dataset.band === "dark" ? 72 : 0;
        return { kind: el.dataset.band, rect: { top: top + fade, bottom: bottom - fade } };
      });
      const linked = stars.filter((el) => el.dataset.section !== undefined);
      const labelY = spreadLabels(linked.map((el) => q[+el.dataset.star][1]), 20, nav + 14, height - 14);

      for (const el of stars) {
        const [x, sy] = q[+el.dataset.star];
        for (const circle of el.querySelectorAll("circle")) {
          circle.setAttribute("cx", x);
          circle.setAttribute("cy", sy);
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
      if (barRef.current) barRef.current.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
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
      document.body.removeAttribute("data-hero-view");
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      still.removeEventListener("change", schedule);
    };
  }, [mounted]);

  if (!mounted) return null;

  return (
    <>
      <div ref={barRef} className="hydra-bar" aria-hidden="true" />
      <nav aria-label="Page sections, drawn as the constellation Hydra">
        <svg ref={svgRef} className="hydra">
          <path className="hydra-line" pathLength="1" />
          <path className="hydra-progress" />
          {HYDRA_STARS.map((star, i) => {
            const section = SECTIONS.findIndex((s) => s.star === i);
            const r = radius(star.mag);
            const colour = starColour(star.bv);
            const body = (
              <>
                <title>{`${star.name}, magnitude ${star.mag}`}</title>
                <circle className="hydra-hit" r={r + 7} />
                <circle r={r * 2.4} fill={colour} opacity="0.16" />
                <circle className="hydra-star" r={r} fill={colour} style={{ animationDelay: `${-i * 0.4}s` }} />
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
