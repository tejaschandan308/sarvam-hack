"use client";

import { useEffect, useRef, useState } from "react";
import type { Voice } from "./sarvam.ts";
import type { Line } from "./scene.ts";
import type { useVoice } from "./useVoice.ts";

/** Long enough to read the line, even if the clip is short. */
const readingMs = (text: string) => 1000 + 45 * text.length;
const BREATH_MS = 400;

/** What they are saying to you. It becomes your turn when the clip ends or you skip it. */
export function useTheirTurn(voice: ReturnType<typeof useVoice>) {
  const [line, setLine] = useState<Line | null>(null);
  const [failed, setFailed] = useState(false);
  // Goes up when a line starts or is over, so an old clip can't end a newer turn.
  const turn = useRef(0);
  const again = useRef(() => {});
  const next = useRef(() => {});

  useEffect(() => () => void turn.current++, []);

  function over() {
    turn.current++;
    setLine(null);
    next.current();
  }

  /** then runs once the line is over, instead of just handing you the turn. */
  async function speak(said: Line, who: Voice, then: () => void = () => {}) {
    const mine = ++turn.current;
    again.current = () => void speak(said, who, then);
    next.current = then;
    setFailed(false);
    setLine(said);
    const shownAt = performance.now();
    const ending = await voice.say(said.kannada, who);
    if (mine !== turn.current) return;
    if (ending === "failed") return setFailed(true);
    if (ending === "ended") {
      const left = readingMs(said.english) - (performance.now() - shownAt);
      await new Promise((resolve) => setTimeout(resolve, Math.max(BREATH_MS, left)));
      if (mine !== turn.current) return;
    }
    over();
  }

  function skip() {
    over();
    voice.stop();
  }

  function reset() {
    turn.current++;
    next.current = () => {};
    voice.stop();
    setLine(null);
  }

  return { line, failed, speak, skip, again: () => again.current(), reset };
}
