// The featured writing as a book: two facing pages where there is room, one
// where there is not. The server renders a plain list; the script turns it into
// the book. A turn moves the real pages, so nothing is ever duplicated.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { SECTIONS } from "../../data/writing";
import { paginate } from "../../lib/book";
import { ContentGate } from "../ContentGate";
import { LinkedText } from "../LinkedText";
import { WritingEmblem } from "../WritingEmblem";

gsap.registerPlugin(useGSAP);

const TWO_PAGE_WIDTH = 640;
const SWIPE_PX = 45;

function Entry({ entry }) {
  return (
    <div className="book-entry" data-section={entry.section}>
      <span className="entry-mark">
        <WritingEmblem id={SECTIONS[entry.section]?.emblem} />
      </span>
      <div className="min-w-0">
        <p className="entry-label">{entry.section === "creative" ? "Creative writing" : "Academic writing"}</p>
        <ContentGate item={entry} title={entry.title}>
          <div>
            <h3 className="entry-title">
              <Link to={`/writing/${entry.slug}`}>{entry.title}</Link>
            </h3>
            <p className="entry-meta">
              {entry.type} · In {entry.language}
            </p>
            {entry.summary && (
              <p className="entry-summary">
                <LinkedText text={entry.summary} />
              </p>
            )}
          </div>
        </ContentGate>
      </div>
    </div>
  );
}

// Turns from the pages in `from` to those in `to`. With two pages, the outer
// page lifts to the spine and its reverse falls on the other side.
function turn(from, to, forward) {
  const show = (page, zIndex) => page && gsap.set(page, { visibility: "visible", zIndex });
  const timeline = gsap.timeline({ onComplete: () => gsap.set([...from, ...to].filter(Boolean), { clearProps: "all" }) });
  const lift = (page, origin, angle, duration) =>
    timeline.to(page, { rotationY: angle, transformOrigin: origin, filter: "brightness(0.9)", duration, ease: "power1.in" });
  const fall = (page, origin, angle, duration) =>
    page &&
    timeline.fromTo(
      page,
      { rotationY: angle, transformOrigin: origin, filter: "brightness(0.9)" },
      { rotationY: 0, filter: "brightness(1)", duration, ease: "power1.out" }
    );

  if (to.length === 1) {
    if (forward) {
      show(to[0], 1);
      show(from[0], 2);
      lift(from[0], "left center", -90, 0.55);
    } else {
      show(from[0], 1);
      show(to[0], 2);
      fall(to[0], "left center", -90, 0.55);
    }
    return;
  }
  const [under, over] = forward ? [0, 1] : [1, 0];
  show(from[under], 1);
  show(to[over], 1);
  show(from[over], 2);
  show(to[under], 3);
  if (to[under]) gsap.set(to[under], { rotationY: forward ? 90 : -90, transformOrigin: forward ? "right center" : "left center" });
  if (from[over]) lift(from[over], forward ? "left center" : "right center", forward ? -90 : 90, 0.35);
  fall(to[under], forward ? "right center" : "left center", forward ? 90 : -90, 0.35);
}

export function WritingBook({ entries }) {
  const pages = paginate(entries);
  const [perView, setPerView] = useState(0); // 0: not yet a book
  const [first, setFirst] = useState(0);
  const rootRef = useRef(null);
  const pagesRef = useRef(null);
  const previous = useRef(null);
  const swipe = useRef(null);

  useEffect(() => {
    const observer = new ResizeObserver(([box]) => setPerView(box.contentRect.width >= TWO_PAGE_WIDTH ? 2 : 1));
    observer.observe(rootRef.current);
    return () => observer.disconnect();
  }, []);

  const per = perView || 1;
  const spreads = Math.ceil(pages.length / per);
  const spread = Math.min(Math.floor(first / per), Math.max(0, spreads - 1));
  const start = spread * per;

  useGSAP(
    () => {
      const before = previous.current;
      previous.current = { spread, per };
      if (!perView || !before || before.per !== per || before.spread === spread) return;
      const all = [...pagesRef.current.children];
      const at = (s) => Array.from({ length: per }, (_, i) => all[s * per + i]);
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => turn(at(before.spread), at(spread), spread > before.spread));
    },
    { dependencies: [spread, per, perView], scope: rootRef, revertOnUpdate: true }
  );

  function go(target) {
    const next = Math.min(spreads - 1, Math.max(0, target));
    if (next === spread) return;
    // Do not leave focus on a page that is about to be hidden.
    if (pagesRef.current.contains(document.activeElement)) pagesRef.current.focus({ preventScroll: true });
    setFirst(next * per);
  }

  function onKeyDown(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = { ArrowLeft: spread - 1, ArrowRight: spread + 1, Home: 0, End: spreads - 1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    go(target);
  }

  function onPointerUp(event) {
    const from = swipe.current;
    swipe.current = null;
    if (!from) return;
    const dx = event.clientX - from.x;
    if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(event.clientY - from.y)) go(spread + (dx < 0 ? 1 : -1));
  }

  const last = Math.min(pages.length, start + per);
  const label = last - start > 1 ? `Pages ${start + 1}–${last} of ${pages.length}` : `Page ${start + 1} of ${pages.length}`;
  const button = (text, target, disabled) => (
    <button type="button" className="book-button" aria-disabled={disabled} onClick={() => go(target)}>
      {text}
    </button>
  );

  return (
    <div ref={rootRef} className="book" data-per-view={perView || undefined} onKeyDown={perView ? onKeyDown : undefined}>
      <ol
        ref={pagesRef}
        className="book-pages"
        tabIndex={perView && spreads > 1 ? 0 : undefined}
        aria-label={perView && spreads > 1 ? "Featured writing. Use the left and right arrow keys to turn pages." : "Featured writing"}
        onPointerDown={(e) => {
          swipe.current = e.pointerType === "mouse" ? null : { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipe.current = null)}
      >
        {pages.map((page, i) => {
          const current = i >= start && i < start + per;
          return (
            <li
              key={page[0].slug}
              className="book-page"
              data-side={i % per === 0 ? "left" : "right"}
              data-current={(perView && current) || undefined}
              inert={Boolean(perView) && !current}
            >
              {page.map((entry) => (
                <Entry key={entry.slug} entry={entry} />
              ))}
            </li>
          );
        })}
      </ol>
      {perView > 0 && spreads > 1 && (
        <div className="book-controls">
          {button("Previous", spread - 1, spread === 0)}
          <p aria-live="polite">{label}</p>
          {button("Next", spread + 1, spread === spreads - 1)}
        </div>
      )}
    </div>
  );
}
