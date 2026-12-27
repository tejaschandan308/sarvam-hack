"use client";

import { useEffect, useMemo, useState } from "react";
import { answerOf, cardsFor, hintOn, isFull, isRight, nothingIn, place, rightOnes, slotsOf, wrongIn, type Placed } from "./build.ts";
import type { Line } from "./scene.ts";
import type { Task } from "./talk.ts";

/** Long enough to see which ones were wrong before they go back. */
const WRONG_MS = 700;

/** Your line as cards. It starts empty for every task. */
export function useBuild({ id: task, line, hint }: Task, theirs: Line | undefined) {
  const [state, setState] = useState<{ task: string; placed: Placed; isHinted: boolean; isChecked?: boolean } | null>(null);
  const slots = useMemo(() => slotsOf(line, hint), [line.kannada]);
  // The same cards for as long as the task lasts, whatever they say in between.
  const isOn = theirs !== undefined;
  const cards = useMemo(() => (theirs ? cardsFor(slots, theirs) : []), [slots, task, isOn]);
  const answer = answerOf(slots);
  const isNow = state?.task === task && state.placed.length === answer.length;
  const placed = isNow ? state.placed : nothingIn(answer);
  const isHinted = isNow && state.isHinted;
  const { clues, gone } = useMemo(() => (isHinted ? hintOn(slots, cards) : { clues: null, gone: null }), [isHinted, slots, cards]);
  // With the clues out it's one word at a time, so a wrong one goes back at once. Otherwise only when they check it.
  const wrong = (isNow && state.isChecked) || clues ? wrongIn(placed, answer) : [];
  const isWrong = wrong.length > 0;
  const put = (placed: Placed) => setState({ task, placed, isHinted });

  useEffect(() => {
    if (!isWrong) return;
    const timer = setTimeout(() => put(rightOnes(placed, answer)), WRONG_MS);
    return () => clearTimeout(timer);
  }, [isWrong, task]);

  return {
    slots,
    cards,
    placed,
    wrong,
    clues,
    gone,
    isHinted,
    isFull: isFull(placed) && !isWrong,
    place(id: string) {
      if (!isWrong) put(place(placed, id));
    },
    takeBack(blank: number) {
      if (!isWrong) put(placed.with(blank, null));
    },
    /** Whether it's right. If not, the wrong ones go back. */
    check() {
      const isDone = isRight(placed, answer);
      if (!isDone) setState({ task, placed, isHinted, isChecked: true });
      return isDone;
    },
    showHint: () => setState({ task, placed, isHinted: true }),
    reset: () => setState(null),
  };
}
