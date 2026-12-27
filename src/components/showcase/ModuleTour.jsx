// A tour of a site's sections, one at a time. When the card arrives, a particle
// crosses it and the first frame's cards appear behind it; scrolling moves
// through the frames, and at the end a second particle clears the card. With no
// script every frame is laid out, one under another.
import { useEffect, useId, useRef, useState } from "react";
import { gsap } from "gsap";
import { tourAt } from "../../lib/showcase";
import { CherenkovParticle, Overlay } from "./CardEffects";
import { useInView, useMotionMode, useScrollProgress } from "./hooks";

const CROSSING = 1.6; // seconds for the particle to cross

// When a part of the first frame appears: as the particle passes it.
const at = (x) => ({ "--x": x });

function Cards({ frame }) {
  return (
    <>
      <div className="tour-head tour-part" style={at(0)}>
        <h4>
          <span>{frame.number} //</span> {frame.heading}
        </h4>
        <p>{frame.count}</p>
      </div>
      <ul className="tour-cards">
        {frame.cards.map((card, i) => (
          <li key={card.code} className="tour-box tour-part" style={at(0.12 + i * 0.24)}>
            <p className="tour-bar">
              <b>{card.code}</b>
              <span>{card.tag}</span>
            </p>
            <h5>{card.title}</h5>
            <p className="tour-card-body">{card.body}</p>
            <p className="tour-card-foot">{card.foot}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

// A stretch of a written page, faded out at the top and bottom: the words, and
// beside them a figure where the page has one.
function Page({ frame }) {
  return (
    <div className="tour-page">
      <div className="tour-prose">
        <p className="tour-kicker">{frame.kicker}</p>
        <h4>{frame.title}</h4>
        <p className="tour-lede">{frame.lede}</p>
        {frame.sections.map((section) => (
          <div key={section.heading}>
            <h5>{section.heading}</h5>
            {section.text.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </div>
        ))}
      </div>
      {frame.figure && (
        <div className="tour-figure">
          <p>{frame.figure.label}</p>
          <svg viewBox={frame.figure.viewBox} role="img" aria-label={frame.figure.alt} dangerouslySetInnerHTML={{ __html: frame.figure.markup }} />
        </div>
      )}
    </div>
  );
}

// An answered question, to read. The marks are drawings, not checkboxes.
function Quiz({ frame }) {
  return (
    <div className="tour-box tour-quizbox">
      <p className="tour-bar">
        <b>{frame.counter}</b>
        <span>{frame.difficulty}</span>
      </p>
      <div className="tour-quiz">
        <p className="tour-prompt">{frame.prompt}</p>
        <p className="tour-instruction">{frame.instruction}</p>
        <ul>
          {frame.choices.map((choice) => (
            <li key={choice.text} className="tour-choice" data-correct={choice.correct}>
              <i aria-hidden="true">{choice.correct ? "✓" : ""}</i>
              <span>
                {choice.text}
                <span className="sr-only">{choice.correct ? " (correct)" : " (not correct)"}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="tour-explanation">{frame.explanation}</p>
      </div>
    </div>
  );
}

const KINDS = { cards: Cards, page: Page, quiz: Quiz };

// The card when it is pinned with its text; otherwise only the showcase.
const surfaceOf = (track) => {
  const slot = track.closest(".work-slot");
  return slot && getComputedStyle(slot).position === "sticky" ? track.closest(".work-panel") : track.querySelector(".showcase-stage");
};

// Sends the particle across `surface`, turning from one colour to the other by
// the time it reaches the far side. With `clear`, everything it passes goes.
function cross(particle, surface, colours, clear) {
  const state = { t: 0 };
  const parts = clear ? [...surface.children].filter((e) => !e.classList.contains("card-effects")) : [];
  const width = surface.offsetWidth;
  const box = surface.getBoundingClientRect();
  const offsets = parts.map((e) => e.getBoundingClientRect().left - box.left);
  return gsap.to(state, {
    t: 1,
    duration: CROSSING,
    ease: "none",
    onStart: () => gsap.set(particle, { autoAlpha: 1 }),
    onUpdate: () => {
      // It runs on past the far edge, so the light behind it leaves too.
      const x = state.t * (width + 300);
      gsap.set(particle, { x, color: gsap.utils.interpolate(colours.from, colours.to, gsap.utils.clamp(0, 1, (x / width - 0.3) / 0.6)) });
      parts.forEach((part, i) => (part.style.clipPath = `inset(0 0 0 ${Math.max(0, x - offsets[i])}px)`));
    },
    onComplete: () => gsap.set(particle, { autoAlpha: 0 }),
  });
}

export function ModuleTour({ showcase }) {
  const track = useRef(null);
  const stage = useRef(null);
  const particle = useRef(null);
  const mode = useMotionMode();
  const view = useInView(stage, 0.4);
  const count = showcase.frames.length;
  // The tabs and the scroll position both set the frame; the latest one wins.
  // `count` means the card has been cleared.
  const [frame, setFrame] = useState(0);
  const [surface, setSurface] = useState(null);
  const scrolled = useRef(0);
  const id = useId();
  const live = mode === "live";

  useScrollProgress(
    track,
    (p) => {
      const next = tourAt(p, count);
      if (next === scrolled.current) return;
      scrolled.current = next;
      setFrame(next);
    },
    live
  );

  useEffect(() => {
    if (!live) return undefined;
    const update = () => setSurface(surfaceOf(track.current));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [live]);

  // The arrival: once, when the card first comes into view.
  useEffect(() => {
    if (!view.seen || !surface || !particle.current) return undefined;
    const tween = cross(particle.current, surface, showcase.particle, false);
    return () => tween.progress(1).kill();
  }, [view.seen, surface, showcase.particle]);

  // The departure. Scrolling back, or reaching into the card with the keyboard,
  // brings everything back.
  const gone = live && frame === count;
  useEffect(() => {
    if (!gone || !surface || !particle.current) return undefined;
    // Pink all the way on the way out.
    const tween = cross(particle.current, surface, { from: showcase.particle.to, to: showcase.particle.to }, true);
    const restore = () => {
      tween.kill();
      gsap.set(particle.current, { autoAlpha: 0 });
      for (const part of surface.children) part.style.clipPath = "";
    };
    surface.addEventListener("focusin", restore);
    return () => {
      surface.removeEventListener("focusin", restore);
      restore();
    };
  }, [gone, surface, showcase.particle]);

  const theme = Object.fromEntries(Object.entries(showcase.theme ?? {}).map(([name, value]) => [`--fig-${name}`, value]));
  const shown = Math.min(frame, count - 1);

  return (
    <div ref={track} className="showcase-track" data-kind="tour">
      <section ref={stage} className="showcase-stage tour" aria-label={showcase.label} data-mode={mode} data-seen={view.seen || undefined} style={{ ...theme, "--crossing": `${CROSSING}s` }}>
        <div className="tour-frames">
          {showcase.frames.map((f, i) => {
            const Kind = KINDS[f.kind];
            return (
              <div key={f.tab} id={`${id}-${i}`} className="tour-frame" data-kind={f.kind} data-active={i === shown || undefined}>
                {Kind && <Kind frame={f} />}
              </div>
            );
          })}
        </div>
        {mode !== "static" && (
          <div className="tour-tabs">
            {showcase.frames.map((f, i) => (
              <button key={f.tab} type="button" aria-pressed={i === shown} aria-controls={`${id}-${i}`} onClick={() => setFrame(i)}>
                {f.tab}
              </button>
            ))}
          </div>
        )}
        {live && (
          <Overlay target={surface}>
            <div ref={particle} className="cherenkov-mover">
              <CherenkovParticle index={showcase.particle.index} />
            </div>
          </Overlay>
        )}
      </section>
      <div className="showcase-runway" aria-hidden="true" />
    </div>
  );
}
