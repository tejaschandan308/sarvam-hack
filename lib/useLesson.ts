"use client";

import { useEffect, useRef, useState } from "react";
import type { Voice } from "./sarvam.ts";
import type { Line } from "./scene.ts";
import type { Result, Round } from "./talk.ts";
import { loadClip, type VoicePlayer } from "./useVoice.ts";

/** Long enough to take in his last line before the scene changes. */
const OVER_AFTER_MS = 1_200;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Takes you through a conversation. They speak, you answer, and their reply is the next round. */
export function useLesson(voice: VoicePlayer, who: Voice, onOver: () => void) {
  const [round, setRound] = useState<Round | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [failed, setFailed] = useState(false);
  /** Something got in the way of their last line, so it has to be left by hand. */
  const [isStuck, setIsStuck] = useState(false);
  // Goes up whenever something else takes over, so nothing planned before that still plays.
  const turn = useRef(0);
  const goodbye = useRef(0);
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

  /** Their last line, and then on by itself once there's been time to take it in. */
  async function sayGoodbye(line: Line, pauseMs = 0) {
    const mine = ++goodbye.current;
    setIsStuck(false);
    const isOver = (pauseMs === 0 || (await afterPause(pauseMs))) && (await say(line)) && (await afterPause(OVER_AFTER_MS));
    if (isOver) onOver();
    // Unless they're already saying it again.
    else if (mine === goodbye.current) setIsStuck(true);
  }

  /** pauseMs: time to see how they took your answer. They speak, and then nobody does until you tap something. */
  async function begin(to: Round, how: Result | null = null, pauseMs = 0) {
    setRound(to);
    setResult(how);
    setFailed(false);
    setIsStuck(false);
    if (pauseMs > 0) loadClip(to.line.kannada, who).catch(() => {});
    if (to.isLast) await sayGoodbye(to.line, pauseMs);
    else if (pauseMs === 0 || (await afterPause(pauseMs))) await say(to.line);
  }

  function end() {
    hush();
    setRound(null);
    setResult(null);
    setFailed(false);
    goodbye.current++;
  }

  const hear = () => void (round && (round.isLast ? sayGoodbye(round.line) : say(round.line)));
  return { round, result, failed, isStuck, begin, end, hush, again: setResult, hear };
}
