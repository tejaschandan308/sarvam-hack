"use client";

import { useEffect, useRef, useState } from "react";
import { LOCAL_FARE, OPENING_FARE } from "../lib/scene.ts";

/** The price, and how far it is from what he asked to what locals pay. */
export function FareBoard({ fare, repliesLeft }: { fare: number | null; repliesLeft: number }) {
  const shown = useCountTo(fare);
  const progress = fare === null ? 0 : (OPENING_FARE - fare) / (OPENING_FARE - LOCAL_FARE);

  return (
    <section className="fare" aria-label="Fare">
      <div className="fare-row">
        <p className={shown === null ? "fare-now empty" : "fare-now"}>
          {shown === null ? "Ask his price" : `₹${shown}`}
        </p>
        <p className="replies">
          <b>{repliesLeft}</b> {repliesLeft === 1 ? "reply" : "replies"} left
        </p>
      </div>
      <div className="track" aria-hidden="true">
        <span className="track-fill" style={{ width: `${progress * 100}%` }} />
        {fare !== null && <span className="track-mark" style={{ left: `${progress * 100}%` }} />}
      </div>
      <div className="track-ends">
        <span>He starts at ₹{OPENING_FARE}</span>
        <span>Locals pay ₹{LOCAL_FARE}</span>
      </div>
    </section>
  );
}

/** Counts down to a new fare instead of jumping, so the drop is felt. */
function useCountTo(target: number | null) {
  const [shown, setShown] = useState(target);
  const from = useRef(target);

  useEffect(() => {
    const start = from.current;
    from.current = target;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (start === null || target === null || start === target || still) {
      setShown(target);
      return;
    }
    const startedAt = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, now - startedAt) / 700);
      setShown(Math.round(start + (target - start) * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return shown;
}
