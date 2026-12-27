"use client";

import { useEffect, useMemo, useState } from "react";
import { answerOf, backAfter, cardsFor, closest, hintOn, isFull, isRight, nothingIn, place, slotsOf, without, type Placed } from "./build.ts";
import type { Line } from "./scene.ts";
import type { Task } from "./talk.ts";

/** Long enough to read that it's not right yet, before the cards go back. The animation in globals.css takes as long. */
const WRONG_MS = 1_500;
/** By then they've had a go at it themselves, so the hint comes by itself. */
const TRIES_ALONE = 2;

type State = {
  task: string;
  placed: Placed;
  isHinted: boolean;
  /** How many times they've checked it and it was wrong. */
  tries: number;
  /** It was just checked and it's wrong, and the cards are about to go back. */
  isWrong: boolean;
};

/** Your line as cards. It starts empty for every task, and nothing is right or wrong until you check it. */
export function useBuild({ id: task, line, hint, answer: main = "", ways = [], others }: Task, theirs: Line | undefined) {
  const [state, setState] = useState<State | null>(null);
  const slots = useMemo(() => slotsOf(line, hint), [line.kannada]);
  // The same cards for as long as the task lasts, whatever they say in between.
  const isOn = theirs !== undefined;
  const cards = useMemo(() => (theirs ? cardsFor(slots, theirs, others) : []), [slots, task, isOn]);
  const answer = answerOf(slots);
  const isNow = state?.task === task && state.placed.length === answer.length;
  const now: State = isNow ? state : { task, placed: nothingIn(answer), isHinted: false, tries: 0, isWrong: false };
  const { placed, isHinted, tries, isWrong } = now;
  const best = closest(placed, [{ words: answer, reply: main }, ...ways.filter(({ words }) => words.length === answer.length)]);
  const { clues, gone } = useMemo(() => (isHinted ? hintOn(slots, cards) : { clues: null, gone: null }), [isHinted, slots, cards]);
  const wrong = isWrong ? backAfter(tries, placed, best.words) : [];

  useEffect(() => {
    if (!isWrong) return;
    const timer = setTimeout(() => {
      setState({ ...now, placed: without(placed, wrong), isHinted: isHinted || tries >= TRIES_ALONE, isWrong: false });
    }, WRONG_MS);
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
    isWrong,
    isFull: isFull(placed) && !isWrong,
    place: (id: string) => setState({ ...now, placed: place(placed, id) }),
    takeBack(blank: number) {
      if (!isWrong) setState({ ...now, placed: without(placed, [blank]) });
    },
    /** Which good answer it is, if it's one. If not, that's null, it says so and the cards go back. */
    check(): string | null {
      const isDone = isRight(placed, best.words);
      if (!isDone) setState({ ...now, tries: tries + 1, isWrong: true });
      return isDone ? best.reply : null;
    },
    showHint: () => setState({ ...now, isHinted: true }),
    reset: () => setState(null),
  };
}
