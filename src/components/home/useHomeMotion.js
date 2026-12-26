// Marks sections as seen (which starts their entrance animations) and tilts
// [data-tilt] cards towards the pointer. Both do nothing under reduced motion,
// and nothing is hidden beforehand, so a failed script costs only the motion.
import { useEffect } from "react";

export function useHomeMotion(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-seen", "");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -20% 0px" }
    );
    root.querySelectorAll("[data-reveal]").forEach((el) => observer.observe(el));

    let card = null;
    const reset = () => {
      card?.removeAttribute("data-tilting");
      for (const name of ["--mx", "--my", "--rx", "--ry"]) card?.style.removeProperty(name);
      card = null;
    };
    const move = (event) => {
      if (event.pointerType !== "mouse") return;
      const target = event.target.closest?.("[data-tilt]");
      if (target !== card) reset();
      if (!target) return;
      card = target;
      const box = card.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      // Big cards turn less, so their edges move about as far as small ones.
      const degrees = Math.min(6, 1600 / box.width);
      card.setAttribute("data-tilting", "");
      card.style.setProperty("--mx", `${x}px`);
      card.style.setProperty("--my", `${y}px`);
      card.style.setProperty("--ry", `${(x / box.width - 0.5) * degrees}deg`);
      card.style.setProperty("--rx", `${(0.5 - y / box.height) * degrees}deg`);
    };
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerleave", reset);

    return () => {
      observer.disconnect();
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", reset);
    };
  }, [rootRef]);
}
