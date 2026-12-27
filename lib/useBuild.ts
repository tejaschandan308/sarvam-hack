"use client";

import { useEffect, useMemo, useState } from "react";
import { answerOf, cardsFor, helped, isFull, isRight, nothingIn, place, rightOnes, slotsOf, type Placed } from "./build.ts";
import type { Line } from "./scene.ts";
import type { Task } from "./talk.ts";

/** Long enough to see which ones were wrong before they go back. */
const WRONG_MS = 700;

/** Your line as cards. It starts empty for every task. */
export function useBuild({ id: task, line, hint }: Task, theirs: Line | undefined) {
  const [state, setState] = useState<{ task: string; placed: Placed } | null>(null);
  const slots = useMemo(() => slotsOf(line, hint), [line.kannada]);
  // The same cards for as long as the task lasts, whatever they say in between.
  const isOn = theirs !== undefined;
  const cards = useMemo(() => (theirs ? cardsFor(slots, theirs) : []), [slots, task, isOn]);
  const answer = answerOf(slots);
  const placed = state?.task === task && state.placed.length === answer.length ? state.placed : nothingIn(answer);
  const isDone = isRight(placed, answer);
  const isWrong = !isDone && isFull(placed);
  const put = (placed: Placed) => setState({ task, placed });

  useEffect(() => {
    if (!isWrong) return;
    const timer = setTimeout(() => put(rightOnes(placed, answer)), WRONG_MS);
    return () => clearTimeout(timer);
  }, [isWrong, task]);

  return {
    slots,
    cards,
    placed,
    answer,
    isDone,
    isWrong,
    place(id: string) {
      if (!isWrong) put(place(placed, id));
    },
    takeBack(blank: number) {
      if (!isWrong) put(placed.with(blank, null));
    },
    /** Puts the next right word in, and says which it was. */
    help(): string | null {
      const next = helped(placed, answer);
      if (next) put(next.placed);
      return next && next.id;
    },
    reset: () => setState(null),
  };
}
