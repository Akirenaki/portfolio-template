import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { startVisitGate } from "./visit-gate.js";

// Just enough of window and document for the gate.
function setup(visibilityState = "visible") {
  const target = () => {
    const listeners = new Map();
    return {
      addEventListener: (type, fn) => listeners.set(type, fn),
      removeEventListener: (type) => listeners.delete(type),
      emit: (type, event = {}) => listeners.get(type)?.(event),
    };
  };
  const win = target();
  const doc = Object.assign(target(), { visibilityState });
  let passes = 0;
  const stop = startVisitGate(() => passes++, { win, doc, delay: 1000 });
  return { win, doc, stop, passes: () => passes };
}

test("real input passes once; script-made events don't", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const gate = setup();
  gate.win.emit("pointerdown", { isTrusted: false });
  assert.equal(gate.passes(), 0);
  gate.win.emit("pointerdown", { isTrusted: true });
  gate.win.emit("keydown", { isTrusted: true });
  mock.timers.tick(5000);
  assert.equal(gate.passes(), 1);
  mock.timers.reset();
});

test("the delay runs only while the page is visible", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const gate = setup("hidden");
  mock.timers.tick(5000);
  assert.equal(gate.passes(), 0);
  gate.doc.visibilityState = "visible";
  gate.doc.emit("visibilitychange");
  mock.timers.tick(999);
  assert.equal(gate.passes(), 0);
  mock.timers.tick(1);
  assert.equal(gate.passes(), 1);
  mock.timers.reset();
});
