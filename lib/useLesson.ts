"use client";

import { useEffect, useRef, useState } from "react";
import type { Meaning } from "./explain.ts";
import type { Voice } from "./sarvam.ts";
import type { Line } from "./scene.ts";
import { loadClip, type useVoice } from "./useVoice.ts";

/** One question, with your answer right under it. */
export type Round = {
  line: Line;
  /** Your line, said out loud once after theirs, because it's new to you. */
  demo?: Line;
  /** They're only saying goodbye, so there's nothing to answer. */
  isLast?: boolean;
};

/** How your last answer went. It sits above what they say back, so nothing stops the conversation. */
export type Result = {
  kind: "correct" | "better" | "wrong";
  text: Meaning;
  /** A shorter way to show it that needs no translating. */
  tag?: string;
  /** What you were heard to say, when it didn't work. */
  said?: Pick<Line, "roman" | "kannada">;
  /** A better way to say it. */
  line?: Line;
};

const DEMO_AFTER_MS = 400;
/** Long enough to take in his last line before the scene changes. */
const OVER_AFTER_MS = 1_200;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Takes you through a conversation. They speak, you answer, and their reply is the next round. */
export function useLesson(voice: ReturnType<typeof useVoice>, who: Voice, onOver?: () => void) {
  const [round, setRound] = useState<Round | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [failed, setFailed] = useState(false);
  // Goes up whenever something else takes over, so nothing planned before that still plays.
  const turn = useRef(0);
  const now = useRef(voice.now);
  now.current = voice.now;

  useEffect(() => () => void turn.current++, []);

  /** Before you speak or leave. */
  function hush() {
    turn.current++;
    voice.stop();
  }

  async function say(line: Line) {
    setFailed(false);
    const mine = ++turn.current;
    const ending = await voice.say(line.kannada, who);
    if (mine !== turn.current) return false;
    if (ending === "failed") setFailed(true);
    return ending === "ended";
  }

  /** True if nothing else has started in the meantime. */
  async function afterPause(ms: number) {
    const mine = turn.current;
    await wait(ms);
    return mine === turn.current && now.current === null;
  }

  async function begin(to: Round, how: Result | null = null) {
    setRound(to);
    setResult(how);
    if (to.demo) loadClip(to.demo.kannada, "tutor").catch(() => {});
    if (!(await say(to.line))) return;
    if (to.demo && (await afterPause(DEMO_AFTER_MS))) void voice.say(to.demo.kannada, "tutor");
    if (to.isLast && onOver && (await afterPause(OVER_AFTER_MS))) onOver();
  }

  return { round, result, failed, begin, hush, again: setResult, hear: () => void say(round!.line) };
}
