"use client";

import { useEffect, useRef, useState } from "react";
import { prefersStill } from "../lib/prefersStill.ts";
import { Icon } from "./Icon.tsx";
import { useText } from "./useExplain.ts";

const COUNT_MS = 450;
const GREEN_MS = 2_600;

/**
 * What he's asking for now, in the picture next to him. When you bring it down, you see it fall. On an errand it's your
 * own money, so when it falls you've paid, and that isn't a win. before is what something cost until you bargained.
 */
export function FareTag({ amount: fare, before: old = null, isAgreed, isYours }: { amount: number; before?: number | null; isAgreed: boolean; isYours: boolean }) {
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
      const done = prefersStill() ? 1 : Math.min(1, Math.max(0, now - start) / (isYours ? 300 : COUNT_MS));
      // Slows down as it gets there.
      setShown(Math.round(from - (from - fare) * (1 - (1 - done) ** 3)));
      if (done < 1) frame = requestAnimationFrame(count);
    };
    frame = requestAnimationFrame(count);
    return () => {
      clearTimeout(settle);
      cancelAnimationFrame(frame);
    };
  }, [fare, isYours]);

  const t = useText();
  const isWon = !isYours && (drop > 0 || isAgreed);
  return (
    <div className={isWon ? "fare-tag won" : "fare-tag"}>
      {isYours && <span className="sr-only">{t("money-left")} </span>}
      {isWon && <Icon name="check" />}
      {old && <s>₹{old}</s>}
      ₹{shown}
      {drop > 0 && !old && <i key={fare}>−₹{drop}</i>}
    </div>
  );
}
