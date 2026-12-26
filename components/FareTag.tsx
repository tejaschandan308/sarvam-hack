"use client";

import { useEffect, useRef, useState } from "react";
import { prefersStill } from "../lib/prefersStill.ts";
import { CHECK, Icon } from "./Play.tsx";

const COUNT_MS = 900;
const GREEN_MS = 2_600;

/** What he's asking for now, in the picture next to him. When you bring it down, you see it fall. */
export function FareTag({ fare, isAgreed }: { fare: number; isAgreed: boolean }) {
  const [shown, setShown] = useState(fare);
  const [drop, setDrop] = useState(0);
  const before = useRef(fare);

  useEffect(() => {
    const from = before.current;
    before.current = fare;
    if (fare === from) return;
    setDrop(from - fare);
    const settle = setTimeout(() => setDrop(0), GREEN_MS);
    let frame = 0;
    const start = performance.now();
    const count = (now: number) => {
      const done = prefersStill() ? 1 : Math.min(1, Math.max(0, now - start) / COUNT_MS);
      // Slows down as it gets there.
      setShown(Math.round(from - (from - fare) * (1 - (1 - done) ** 3)));
      if (done < 1) frame = requestAnimationFrame(count);
    };
    frame = requestAnimationFrame(count);
    return () => {
      clearTimeout(settle);
      cancelAnimationFrame(frame);
    };
  }, [fare]);

  const isWon = drop > 0 || isAgreed;
  return (
    <div className="fare-slot">
      <div className={isWon ? "clay fare-tag won" : "clay fare-tag"}>
        {isWon && <Icon path={CHECK} />}
        ₹{shown}
        {drop > 0 && <i key={fare}>−₹{drop}</i>}
      </div>
    </div>
  );
}
