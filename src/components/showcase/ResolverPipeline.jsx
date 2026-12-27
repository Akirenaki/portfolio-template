// One name followed through two services: the card sparkles, the name is typed,
// sent to a name service, turned into its other names, bundled into batches and
// looked up in an archive. Scrolling drives the pipeline (scrolling back
// reverses it), and Play / Pause / Replay let the reader run or replay it in
// place without scrolling back up. Without motion it shows everything, finished.
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { pipelineSchedule, typedText } from "../../lib/showcase";
import { Overlay, Sparkles } from "./CardEffects";
import { useInView, useMotionMode, useScrollProgress } from "./hooks";

// An arrow from one box to the next, with any pulses travelling down it.
function Arrow({ on, children }) {
  return (
    <div className="pipe-arrow pipe-step" data-on={on}>
      <svg viewBox="0 0 12 40" aria-hidden="true">
        <path d="M6 0V36M1.500 31L6 37L10.500 31" />
      </svg>
      {children}
    </div>
  );
}

export function ResolverPipeline({ showcase }) {
  const { service, aliases, batches, result } = showcase;
  const times = pipelineSchedule(service.endpoints.length, batches.parts.length);
  const track = useRef(null);
  const stage = useRef(null);
  const clock = useRef(null);
  const chase = useRef(null);
  const scrollState = useRef({ p: 0 });
  const lastScrollP = useRef(null);
  const live = useMotionMode() === "live";
  const view = useInView(stage, 0.4);
  const [time, setTime] = useState(0);
  const [source, setSource] = useState("scroll"); // "scroll" | "clock"
  const [paused, setPaused] = useState(false);
  const [run, setRun] = useState(0);
  const [card, setCard] = useState(null);
  const t = live ? time : times.end;
  const done = t >= times.end;
  const held = live && ((source === "clock" && paused) || !view.now);

  useEffect(() => {
    setCard(stage.current.closest(".work-panel"));
  }, []);

  useEffect(() => {
    if (!live) return undefined;
    const state = scrollState.current;
    const sync = (p) => setTime(Math.round(p * times.end * 20) / 20);
    // Follows the scroll position closely, smoothing over wheel steps.
    const to = gsap.quickTo(state, "p", { duration: 0.25, ease: "power2.out", onUpdate: () => sync(state.p) });
    chase.current = (p) => {
      if (lastScrollP.current === null) {
        lastScrollP.current = p;
        state.p = p;
        sync(p);
        return;
      }
      if (Math.abs(p - lastScrollP.current) <= 0.002) return;
      lastScrollP.current = p;
      clock.current?.kill();
      clock.current = null;
      setSource("scroll");
      setPaused(false);
      to(p);
    };
    return () => {
      chase.current = null;
      gsap.killTweensOf(state);
    };
  }, [live, times.end]);

  useEffect(() => {
    if (source === "clock") {
      clock.current?.paused(paused || !view.now);
    }
  }, [source, paused, view.now]);

  useEffect(() => () => clock.current?.kill(), []);

  useScrollProgress(track, (p) => chase.current?.(p), live);

  const startClock = (from) => {
    gsap.killTweensOf(scrollState.current);
    clock.current?.kill();
    const at = { t: from };
    const remaining = Math.max(0.05, times.end - from);
    clock.current = gsap.to(at, {
      t: times.end,
      duration: remaining,
      ease: "none",
      paused: !view.now,
      onUpdate: () => {
        const next = Math.floor(at.t * 10) / 10;
        scrollState.current.p = next / times.end;
        setTime(next);
      },
      onComplete: () => {
        scrollState.current.p = 1;
        setTime(times.end);
      },
    });
    setSource("clock");
    setPaused(false);
  };

  const togglePlay = () => {
    if (done) return;
    if (source === "scroll") {
      startClock(t);
    } else {
      setPaused((p) => !p);
    }
  };

  const replay = () => {
    setTime(0);
    setRun((r) => r + 1);
    startClock(0);
  };

  const on = (from) => (t >= from ? "" : undefined);
  const answered = times.tries.at(-1).done;
  const bundled = t >= times.bundle;
  // The last pulse to set off; earlier ones have their own animation running.
  const sent = batches.parts.map((_, i) => t >= times.send + i * times.sendGap);

  return (
    <div ref={track} className="showcase-track" data-kind="pipeline">
      <section
        ref={stage}
        className="showcase-stage pipeline"
        aria-label={showcase.label}
        data-live={live || undefined}
        data-held={held || undefined}
        style={{ "--flight": `${times.flight}s` }}
      >
        <div className="pipe-flow" key={run}>
          <div className="pipe-box pipe-query pipe-step" data-on={on(times.box)}>
            <span>{showcase.inputLabel}</span>
            <p>
              {typedText(showcase.input, t, times.type)}
              {t < times.link && <i className="pipe-caret" aria-hidden="true" />}
              <span className="sr-only">{showcase.input}</span>
            </p>
          </div>

          <Arrow on={on(times.link)}>{live && t >= times.link && <b className="pipe-pulse" />}</Arrow>

          <div className="pipe-box pipe-node pipe-step" data-on={on(times.link)} data-result={t >= answered ? "ok" : undefined}>
            {service.name}
          </div>
          {/* The addresses appear one at a time. Each keeps its row from the start, so
              nothing below moves. */}
          <div className="pipe-urls pipe-step" data-on={on(times.service)}>
            <ul>
              {service.endpoints.map((endpoint, i) => (
                <li key={endpoint.url} data-tried={t >= times.tries[i].start ? "" : undefined} data-result={t >= times.tries[i].done ? (endpoint.ok ? "ok" : "failed") : undefined}>
                  <i aria-hidden="true">{t >= times.tries[i].done ? (endpoint.ok ? "✓" : "✗") : "…"}</i>
                  <code>{endpoint.url}</code>
                  <span className="sr-only">{endpoint.ok ? " answers" : " fails"}</span>
                </li>
              ))}
            </ul>
            <p className="pipe-caveat">{service.caveat}</p>
          </div>

          {/* The names spill out, then give way to their batches. */}
          <div className="pipe-names">
            <ul className="pipe-aliases" data-on={on(times.burst)} data-bundled={bundled ? "" : undefined}>
              {aliases.sample.map((alias, i) => (
                <li key={alias} style={{ "--i": i, "--dx": `${((i % 4) - 1.5) * -46}px` }}>
                  {alias}
                </li>
              ))}
              <li style={{ "--i": aliases.sample.length, "--dx": "0px" }} className="pipe-count">
                {aliases.count}
              </li>
            </ul>
            <ol className="pipe-batches pipe-step" data-on={on(times.bundle)}>
              {batches.parts.map((size, i) => (
                <li key={i} data-sent={live && sent[i] ? "" : undefined}>
                  <b>
                    {batches.name} {i + 1}
                  </b>
                  {size} {batches.unit}
                </li>
              ))}
            </ol>
          </div>
          <p className="pipe-caveat pipe-step" data-on={on(times.bundle)}>
            {batches.note}
          </p>

          <Arrow on={on(times.archive)}>
            {live && batches.parts.map((_, i) => sent[i] && !done && (
              <b key={i} className="pipe-pulse">
                {i + 1}
              </b>
            ))}
          </Arrow>

          <div className="pipe-archive pipe-step" data-on={on(times.archive)}>
            <p className="pipe-badge" data-on={on(times.badge)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M8 12.500l2.800 2.800L16 9.500" />
              </svg>
              {showcase.badge}
            </p>
            <p className="pipe-box pipe-node" data-result={t >= times.badge ? "ok" : undefined}>
              {showcase.archive}
            </p>
          </div>

          <p className="pipe-result pipe-step" data-on={on(times.result)}>
            <strong>{result.name}</strong>
            <span>{result.note}</span>
          </p>
        </div>
        {live && (
          <div className="pipe-controls">
            {/* aria-disabled, not disabled, so focus is not lost when it finishes. */}
            <button type="button" onClick={togglePlay} aria-disabled={done || undefined}>
              {source === "clock" && !paused && !done ? "Pause" : "Play"}
            </button>
            <button type="button" onClick={replay}>
              Replay
            </button>
          </div>
        )}
        {live && view.seen && (
          <Overlay target={card}>
            <div key={run} className="sparkles" data-held={held || undefined}>
              <Sparkles colours={showcase.sparkle} />
            </div>
          </Overlay>
        )}
      </section>
      <div className="showcase-runway" aria-hidden="true" />
    </div>
  );
}
