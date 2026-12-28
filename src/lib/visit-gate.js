// Waits for a sign that a person is looking at the page before a visit is
// counted: real input, or the page staying visible for a while. A scraper that
// loads, reads and leaves does neither.
//
// pointerdown covers taps and the start of a swipe on phones. "scroll" is left
// out on purpose, because a script can cause it.
export const HUMAN_SIGNALS = ["pointermove", "pointerdown", "keydown", "wheel"];
export const VISIBLE_DELAY_MS = 15_000;

// Calls onPass once. Returns a function that stops waiting.
export function startVisitGate(onPass, { win = window, doc = document, delay = VISIBLE_DELAY_MS } = {}) {
  let timer;
  let done = false;

  const stop = () => {
    done = true;
    clearTimeout(timer);
    HUMAN_SIGNALS.forEach((type) => win.removeEventListener(type, onInput));
    doc.removeEventListener("visibilitychange", onVisibility);
  };
  const pass = () => {
    if (done) return;
    stop();
    onPass();
  };
  // Events created by page scripts are not "trusted".
  const onInput = (event) => {
    if (event.isTrusted) pass();
  };
  // The delay only runs while the page is visible, and restarts if it is hidden.
  const onVisibility = () => {
    clearTimeout(timer);
    if (doc.visibilityState === "visible") timer = setTimeout(pass, delay);
  };

  HUMAN_SIGNALS.forEach((type) => win.addEventListener(type, onInput, { passive: true }));
  doc.addEventListener("visibilitychange", onVisibility);
  onVisibility();
  return stop;
}
