"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { prefersStill } from "../lib/prefersStill.ts";
import { REACT_MS } from "../lib/reactions.ts";
import type { Stage, Talk } from "../lib/talk.ts";
import { mistakes, receipt } from "./turnMotion.ts";

/** Keep the outgoing actor mounted until the new one has dissolved in.
 * A new action immediately takes priority, even midway through the dissolve. */
function useHandoff(stage: Stage, interrupted: boolean) {
  // Update before commit so React keeps the keyed actor, ticket and fruit
  // in place. Remounting them would replay their entrance during payment.
  const [frame, setFrame] = useState<{ at: Stage; paid: Stage | null }>({ at: stage, paid: null });
  const { at, paid } = frame;
  if (at.session !== stage.session || at.turn !== stage.turn) {
    setFrame({ at: stage, paid: receipt(at, stage) });
  }

  const [finished, setFinished] = useState<Stage | null>(null);
  const cancel = interrupted || stage.phase !== "accepted";
  useLayoutEffect(() => {
    if (!paid) return;
    if (cancel || prefersStill()) {
      setFinished(paid);
      return;
    }
    const timer = setTimeout(() => setFinished(paid), REACT_MS * 0.8);
    return () => clearTimeout(timer);
  }, [paid, cancel]);
  return { outgoing: paid !== finished && !cancel ? paid : null, isPayment: !!paid };
}

/** If a tutor clip occupies the auto-play slot, resume the same question
 * once the learner is done listening. Never restart a prompt they stopped. */
function useMissedPrompt(talk: Talk, menu: boolean) {
  const pending = useRef<{ round: Talk["round"]; start: number; busy: boolean } | null>(null);
  const last = useRef(talk.round);
  useLayoutEffect(() => {
    const { round, speaking, stage, mic } = talk;
    if (last.current !== round) {
      last.current = round;
      pending.current = round && !round.isLast && stage.turn > 0
        ? { round, start: performance.now(), busy: false } : null;
    }
    const next = pending.current;
    if (!next) return;
    // The mic can finish uploading in the same commit as the next round.
    if (mic.state === "thinking" && !next.busy) return;
    if (menu || document.hidden || mic.state !== "idle" || stage.phase !== "accepted" ||
        talk.isSilent || talk.isTalking || speaking === next.round?.line.kannada) {
      pending.current = null;
      return;
    }
    if (speaking !== null) {
      next.busy = true;
      return;
    }
    if (performance.now() - next.start < REACT_MS) {
      next.busy = false;
      return;
    }
    pending.current = null;
    if (next.busy) talk.hearThem();
  });
}

export function useTurnMotion(talk: Talk, paused: boolean) {
  const handoff = useHandoff(talk.stage, paused || talk.speaking !== null || talk.mic.state !== "idle");
  useMissedPrompt(talk, paused);
  return {
    ...handoff,
    responseMs: REACT_MS,
    errors: talk.task.cards ? mistakes(talk.task.cards, talk.stage) : [],
  };
}

export type TurnMotion = ReturnType<typeof useTurnMotion>;
