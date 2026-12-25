"use client";

import { useEffect, useRef, useState } from "react";

export const prefersStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Counts to a new amount instead of jumping, so the change is felt. */
export function useCountTo(target: number | null) {
  const [shown, setShown] = useState(target);
  const from = useRef(target);

  useEffect(() => {
    const start = from.current;
    from.current = target;
    if (start === null || target === null || start === target || prefersStill()) {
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
