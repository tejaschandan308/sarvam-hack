// Keeps the learner's progress on their device, and notes what happens during a conversation.

import { useEffect, useSyncExternalStore } from "react";
import { ORDER_IDS } from "./coffee.ts";
import { toTeach, type Yours } from "./help.ts";
import { add, dayOf, finishedBefore, finishing, parse, parseFinished, type Event } from "./progress.ts";
import type { Scene } from "./scene.ts";
import { idsHeard, idsIn, word, type Word } from "./words.ts";

/** Give this a new number if the events ever change shape. */
const KEY = "swalpa:learning:v1";
const FINISHED = "swalpa:finished:v1";
const NOTHING: Event[] = [];
const NONE: Scene[] = [];

let events: Event[] | null = null;
let finished: Scene[] | null = null;
const listeners = new Set<() => void>();
const tellAll = () => listeners.forEach((listener) => listener());

/** Null when the browser won't let us save, as in some private windows. Then progress lasts until they leave. */
function saved(): Event[] | null {
  try {
    return parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export const progress = (): Event[] => (events ??= saved() ?? NOTHING);

function save(more: Event[]) {
  if (more.length === 0) return;
  // Read again first, in case another tab has saved something since.
  events = add(saved() ?? progress(), more);
  try {
    localStorage.setItem(KEY, JSON.stringify(events));
  } catch {
    // Full or blocked. What we have in memory still works for now.
  }
  tellAll();
}

function savedFinished(): Scene[] | null {
  try {
    return parseFinished(localStorage.getItem(FINISHED));
  } catch {
    return null;
  }
}

/** The conversations they've got to the end of, the one finished longest ago first. */
export const finishedScenes = (): Scene[] =>
  (finished ??= savedFinished() ?? finishedBefore(progress(), ORDER_IDS.length));

/** They got what they came for. Leaving early, or a ride that drove off, never gets here. */
export function finish(scene: Scene) {
  finished = finishing(savedFinished() ?? finishedScenes(), scene);
  try {
    localStorage.setItem(FINISHED, JSON.stringify(finished));
  } catch {
    // As above.
  }
  tellAll();
}

/** The round being played: where, which one, and every word that has been on screen in it. before is what they came with. */
let turn: { scene: Scene; visit: string; round: number; justRead: string[]; seen: Set<string>; before: Event[] } | null = null;

/**
 * Call when a conversation starts, and with null when it's over. Nothing is noted in between.
 * Words in justRead were on screen right before, so they can't be recalled in this visit.
 */
export function visit(scene: Scene | null, justRead: string[] = []) {
  turn = scene && { scene, visit: Date.now().toString(36), round: 1, justRead, seen: new Set(justRead), before: progress() };
}

/** What to teach before they need it, now that they know what they know. */
export const newWords = (yours: Yours): Word[] => toTeach(progress(), turn?.before ?? progress(), yours).map(word);

const note = <T extends object>(word: string, about: T) => {
  const time = Date.now();
  return { word, scene: turn!.scene, turn: `${turn!.visit}-${turn!.round}`, date: dayOf(time), time, ...about };
};

/** These words are on screen, so saying them now isn't remembering them. */
export function see(words: string[]) {
  for (const word of words) turn?.seen.add(word);
}

/** A line started playing. Loading one ahead of time doesn't count. */
export function hear(line: string) {
  if (turn) save(idsIn(line).map((word) => note(word, { kind: "heard" as const })));
}

/** They answered and were understood, so this round is over. Only words they really said count. */
export function say(transcript: string, isGuess = false) {
  if (!turn) return;
  const { seen } = turn;
  save(idsHeard(transcript).map((word) =>
    // A guess at what they said is good enough to go on, but not to call it remembered.
    note(word, { kind: "said" as const, help: isGuess || seen.has(word) ? "shown" as const : "none" as const }),
  ));
  turn = { ...turn, round: turn.round + 1, seen: new Set(turn.justRead) };
}

/** For anything that shows Kannada during a conversation. */
export function useSeen(words: string[]) {
  useEffect(() => see(words), [words.join()]);
}

function subscribe(listener: () => void) {
  const refresh = () => {
    events = null;
    finished = null;
    tellAll();
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === FINISHED || event.key === null) refresh();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const useProgress = (): Event[] => useSyncExternalStore(subscribe, progress, () => NOTHING);
export const useFinished = (): Scene[] => useSyncExternalStore(subscribe, finishedScenes, () => NONE);
