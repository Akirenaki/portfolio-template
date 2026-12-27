import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { scrollProgress } from "../../lib/showcase";

const QUERY = "(prefers-reduced-motion: reduce)";
const subscribe = (onChange) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

// "static": prerendered, or no script: everything laid out, finished.
// "still":  reduced motion: finished, with any controls, nothing moving.
// "live":   animated.
export const useMotionMode = () =>
  useSyncExternalStore(subscribe, () => (window.matchMedia(QUERY).matches ? "still" : "live"), () => "static");

// True once, or while, enough of the element is on screen.
export function useInView(ref, threshold) {
  const [state, setState] = useState({ now: false, seen: false });
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        // A tall element may never reach the ratio, so filling half the screen also counts.
        const now = entry.intersectionRatio >= threshold || entry.intersectionRect.height >= window.innerHeight * 0.5;
        setState((s) => ({ now, seen: s.seen || now }));
      },
      { threshold: [0, threshold / 2, threshold, 1] }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, threshold]);
  return state;
}

// Calls onProgress with 0..1 as the reader scrolls past `track`. See
// lib/showcase.js for what is measured, and showcase.css for what sticks.
export function useScrollProgress(track, onProgress, active) {
  const callback = useRef(onProgress);
  useEffect(() => {
    callback.current = onProgress;
  });
  useEffect(() => {
    if (!active) return undefined;
    const element = track.current;
    const stage = element.querySelector(".showcase-stage");
    let frame = 0;
    const measure = () => {
      frame = 0;
      const viewport = window.innerHeight;
      const navTop = (document.querySelector("header")?.offsetHeight ?? 76) + 8;
      const slot = element.closest(".work-slot");
      const spacer = slot?.nextElementSibling;
      const sticky = Boolean(slot) && getComputedStyle(slot).position === "sticky" && spacer?.matches(".work-dwell");
      if (sticky) {
        const gap = parseFloat(getComputedStyle(slot.parentElement).rowGap) || 0;
        const spacerBox = spacer.getBoundingClientRect();
        callback.current(
          scrollProgress({
            sticky,
            viewport,
            // The spacer's negative margin takes back the stack's gap.
            naturalTop: spacerBox.top - gap - parseFloat(getComputedStyle(spacer).marginTop) - slot.offsetHeight,
            stickTop: parseFloat(getComputedStyle(slot).top),
            dwell: spacerBox.height,
          })
        );
        return;
      }
      const box = element.getBoundingClientRect();
      callback.current(
        scrollProgress({ sticky, viewport, navTop, trackTop: box.top, trackHeight: box.height, stageHeight: stage.offsetHeight })
      );
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(measure);
    };
    measure();
    const resize = new ResizeObserver(schedule);
    resize.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [track, active]);
}
