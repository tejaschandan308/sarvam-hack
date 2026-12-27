// Keeps the learner's progress on their device, and notes what happens during a conversation.

import { useEffect, useSyncExternalStore } from "react";
import { untaught } from "./help.ts";
import { bestBefore, cluesOf, merged, parseBest, withGo, type Best, type How } from "./journey.ts";
import { add, dayOf, parse, parseFinished, type Event } from "./progress.ts";
import type { Scene } from "./scene.ts";
import { read, write } from "./store.ts";
import { idsHeard, idsIn } from "./words.ts";

/** Give this a new number if the events ever change shape. */
const KEY = "swalpa:learning:v1";
const LINES = "swalpa:lines:v1";
/** From before lines were saved. It's only ever read. */
const FINISHED = "swalpa:finished:v1";
const NOTHING: Event[] = [];
const NONE: Best = {};

let events: Event[] | null = null;
let best: Best | null = null;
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

/** The best way they've said each line. For earlier learners it starts from what they'd already done. */
export const bestSoFar = (): Best =>
  (best ??= parseBest(read(LINES)) ?? bestBefore(progress(), parseFinished(read(FINISHED)) ?? []));

function keepBest(next: Best) {
  best = next;
  write(LINES, JSON.stringify(best));
}

/**
 * They got a line's job done, in whatever words. Call it before say() or pass(), which start the next round. isShown:
 * the whole line was on the screen. isHelped: part of it was. A guess at what they said is never called remembered.
 * Returns how they said it.
 */
export function achieve(id: string, { isShown, isHelped = false, isGuess }: { isShown: boolean; isHelped?: boolean; isGuess: boolean }): How {
  const { scene, seen } = turn!;
  const how = isShown ? "read" : isHelped || isGuess || cluesOf(scene, id).some((word) => seen.has(word)) ? "hint" : "memory";
  // Read again first, in case another tab has saved something since.
  keepBest(withGo(merged(bestSoFar(), parseBest(read(LINES)) ?? {}), scene, id, how, Date.now()));
  tellAll();
  return how;
}

/** The round being played: where, which one, and every word that has been on screen in it. before is what they came with. */
let turn: { scene: Scene; visit: string; round: number; justRead: string[]; seen: Set<string>; before: Event[] } | null = null;

/**
 * Call when a conversation starts, and with null when it's over. Nothing is noted in between.
 * Words in justRead were on screen right before, so they can't be recalled in this visit.
 */
export function visit(scene: Scene | null, justRead: string[] = []) {
  // Settle what they'd done before lines were saved, so this visit isn't counted twice.
  if (scene && read(LINES) === null) keepBest(bestSoFar());
  turn = scene && { scene, visit: Date.now().toString(36), round: 1, justRead, seen: new Set(justRead), before: progress() };
}

/** The words of a line they're meeting for the first time in this visit. */
export const newWords = (roman: string): string[] => untaught(progress(), turn?.before ?? progress(), roman);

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

/**
 * They answered and were understood. Only words they really said count. isDone starts the next round, with
 * nothing on screen yet. If it didn't get them anywhere, the round goes on, and what they've seen still counts.
 */
export function say(transcript: string, { isGuess = false, isDone = true } = {}) {
  if (!turn) return;
  const { seen } = turn;
  save(idsHeard(transcript).map((word) =>
    // A guess at what they said is good enough to go on, but not to call it remembered.
    note(word, { kind: "said" as const, help: isGuess || seen.has(word) ? "shown" as const : "none" as const }),
  ));
  if (isDone) pass();
}

/** On to the next round, with nothing on screen yet. By itself, it's for an answer they didn't say out loud. */
export function pass() {
  if (turn) turn = { ...turn, round: turn.round + 1, seen: new Set(turn.justRead) };
}

/** For the words on the screen during a conversation. again: something that changes when they should count anew. */
export function useSeen(words: string[], again?: unknown) {
  useEffect(() => see(words), [words.join(), again]);
}

function subscribe(listener: () => void) {
  const refresh = () => {
    events = null;
    best = null;
    tellAll();
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === LINES || event.key === null) refresh();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const useProgress = (): Event[] => useSyncExternalStore(subscribe, progress, () => NOTHING);
export const useBest = (): Best => useSyncExternalStore(subscribe, bestSoFar, () => NONE);
