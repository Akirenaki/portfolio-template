// One certificate in front, two behind, moving on every four seconds. Rotation
// stops on hover, on keyboard focus, with the button, and under reduced motion.
// Swiping (touch), dragging (mouse) or a sideways trackpad scroll turns it.
import { useEffect, useRef, useState } from "react";
import { PlaceholderImage } from "../PlaceholderMedia";
import { ContentGate } from "../ContentGate";

const INTERVAL_MS = 4000;
const SWIPE_PX = 45;
const WHEEL_PX = 60;
const fullSize = (src) => src?.replace(/(\.\w+)$/, "-full$1");

export function AwardShowcase({ awards }) {
  const [front, setFront] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState({ hover: false, focus: false });
  const [motionOk, setMotionOk] = useState(false);
  const [dragging, setDragging] = useState(false);
  const running = motionOk && !paused && !held.hover && !held.focus && !dragging && awards.length > 1;
  const stageRef = useRef(null);
  const gesture = useRef(null);
  const swallowClick = useRef(false);
  const count = awards.length;
  // +1 brings the card on the right forward, -1 the card on the left.
  const step = (by) => setFront((f) => (f + by + count) % count);

  // A sideways trackpad scroll counts as one swipe per gesture. The listener
  // is added by hand because React's wheel listener cannot cancel the scroll.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || count < 2) return undefined;
    let total = 0;
    let turned = false;
    let quiet;
    const onWheel = (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      clearTimeout(quiet);
      quiet = setTimeout(() => {
        total = 0;
        turned = false;
      }, 200);
      total += e.deltaX;
      if (turned || Math.abs(total) < WHEEL_PX) return;
      turned = true;
      setFront((f) => (f + Math.sign(total) + count) % count);
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      clearTimeout(quiet);
      stage.removeEventListener("wheel", onWheel);
    };
  }, [count]);

  function onPointerDown(e) {
    swallowClick.current = false;
    if (count < 2 || e.button !== 0 || !e.isPrimary) return;
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dragging: false };
  }

  function onPointerMove(e) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x;
    if (!g.dragging) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - g.y)) return;
      g.dragging = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragging(true);
    }
    // The front card follows the finger or mouse.
    e.currentTarget.style.setProperty("--drag", `${dx}px`);
  }

  function endGesture(e) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    if (!g.dragging) return;
    setDragging(false);
    e.currentTarget.style.removeProperty("--drag");
    // A drag must not also count as a click on the card under the pointer.
    swallowClick.current = true;
    const dx = e.clientX - g.x;
    if (e.type === "pointerup" && Math.abs(dx) >= SWIPE_PX) step(dx < 0 ? 1 : -1);
  }


  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMotionOk(!query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => setFront((f) => (f + 1) % awards.length), INTERVAL_MS);
    return () => clearInterval(timer);
  }, [running, awards.length, front]);

  const hold = (key, value) => setHeld((h) => ({ ...h, [key]: value }));

  return (
    <div>
      {motionOk && awards.length > 1 && (
        <p className="mb-4 flex justify-center">
          <button type="button" className="home-pill" onClick={() => setPaused((p) => !p)}>
            {paused ? "Play rotation" : "Pause rotation"}
          </button>
        </p>
      )}
      <ul
        ref={stageRef}
        className="award-stage"
        data-dragging={dragging || undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endGesture}
        onPointerCancel={endGesture}
        onClickCapture={(e) => {
          if (!swallowClick.current) return;
          swallowClick.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
        onDragStart={(e) => e.preventDefault()}
        onPointerEnter={(e) => e.pointerType === "mouse" && hold("hover", true)}
        onPointerLeave={() => hold("hover", false)}
        onFocus={(e) => e.target.matches(":focus-visible") && hold("focus", true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && hold("focus", false)}
      >
        {awards.map((award, i) => {
          // 0 front, 1 right (next), 2 left (previous), 3 hidden.
          const offset = (i - front + count) % count;
          const place = offset < 2 ? offset : offset === count - 1 ? 2 : 3;
          return (
            <li key={award.title} className="award-slot" data-place={place}>
              <ContentGate item={award} title={award.title}>
                <button
                  type="button"
                  className="award-card"
                  aria-current={place === 0 || undefined}
                  onClick={() => setFront(i)}
                >
                  <PlaceholderImage
                    src={fullSize(award.image)}
                    alt={`${award.title} certificate`}
                    aspect="auto"
                    className="award-image"
                  />
                  <span className="award-caption">
                    <strong>{award.title}</strong>
                    <span>{award.date}</span>
                  </span>
                </button>
              </ContentGate>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
