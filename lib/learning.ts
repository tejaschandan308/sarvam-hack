// Keeps the learner's progress on their device, and notes what happens during a conversation.

import { useEffect, useSyncExternalStore } from "react";
import { bestBefore, HOWS, merged, parseBest, withGo, type Best, type How, type Level } from "./journey.ts";
import { add, dayOf, parse, parseFinished, type Event } from "./progress.ts";
import type { Spot } from "./neighbourhoods.ts";
import type { Scene } from "./scene.ts";
import { read, write } from "./store.ts";
import { idsHeard, idsIn } from "./words.ts";

/** Give this a new number if the events ever change shape. */
const KEY = "swalpa:learning:v1";
const LINES = "swalpa:lines:v1";
/** How many conversations they've got to the end of, by place. Newer than the others, so it can be missing. */
const VISITS = "swalpa:visits:v1";
/** From before lines were saved. It's only ever read. */
const FINISHED = "swalpa:finished:v1";
const NOTHING: Event[] = [];
const NONE: Best = {};
export type Visits = Partial<Record<Spot, number>>;
const NEVER: Visits = {};

let events: Event[] | null = null;
let best: Best | null = null;
let visits: Visits | null = null;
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

/** How far they've got with each line. For earlier learners it starts from what they'd already done. */
export const bestSoFar = (): Best =>
  (best ??= parseBest(read(LINES)) ?? bestBefore(progress(), parseFinished(read(FINISHED)) ?? []));

function keepBest(next: Best) {
  best = next;
  write(LINES, JSON.stringify(best));
}

/**
 * How many times they've finished each conversation. For anywhere they'd been before this was counted, that's once, so
 * they get something new and not the introduction again.
 */
export function visitsSoFar(): Visits {
  if (visits) return visits;
  const been = Object.fromEntries(Object.keys(bestSoFar()).map((key) => [key.split("/")[0], 1]));
  return (visits = { ...been, ...parseVisits(read(VISITS)) });
}

/** Anything damaged is left out. */
export function parseVisits(saved: string | null): Visits {
  try {
    const all: unknown = JSON.parse(saved ?? "{}");
    if (typeof all !== "object" || all === null || Array.isArray(all)) return {};
    return Object.fromEntries(Object.entries(all).filter(([, count]) => Number.isInteger(count) && count > 0));
  } catch {
    return {};
  }
}

/** They got to the end of one. */
export function finishVisit(spot: Spot) {
  // Not worked out again from their lines, because this conversation has just added some. Another tab may have saved more.
  const known = { ...visitsSoFar(), ...parseVisits(read(VISITS)) };
  visits = { ...known, [spot]: (known[spot] ?? 0) + 1 };
  write(VISITS, JSON.stringify(visits));
  tellAll();
}

/** Every word they've heard or said, anywhere. */
export const wordsMet = (): Set<string> => new Set(progress().map(({ word }) => word));

/**
 * They got a line's job done, in whatever words. Call it before say() or pass(), which start the next round. isOwn: they
 * said it, without being shown the whole line. The last level needs that, and cards are fine there. The others only
 * need the line to be done. clues are the words that give away the line they said. Returns how that counts.
 */
export function achieve(id: string, { level, isOwn, clues }: { level: Level; isOwn: boolean; clues: string[] }): How {
  const { scene, read: shown } = turn!;
  const isAlone = isOwn && !clues.every((word) => shown.has(word));
  const how = HOWS[(level === 3 && !isAlone ? 2 : level) - 1];
  // Read again first, in case another tab has saved something since.
  keepBest(withGo(merged(bestSoFar(), parseBest(read(LINES)) ?? {}), scene, id, how, Date.now()));
  tellAll();
  return how;
}

/** The round being played: where, which one, and every word that has been on screen in it. read is those that weren't on a card. */
let turn: { scene: Scene; visit: string; round: number; justRead: string[]; seen: Set<string>; read: Set<string> } | null = null;

/**
 * Call when a conversation starts, and with null when it's over. Nothing is noted in between.
 * Words in justRead were on screen right before, so they can't be recalled in this visit.
 */
export function visit(scene: Scene | null, justRead: string[] = []) {
  // Settle what they'd done before lines were saved, so this visit isn't counted twice.
  if (scene && read(LINES) === null) keepBest(bestSoFar());
  turn = scene && { scene, visit: Date.now().toString(36), round: 1, justRead, seen: new Set(justRead), read: new Set() };
}

const note = <T extends object>(word: string, about: T) => {
  const time = Date.now();
  return { word, scene: turn!.scene, turn: `${turn!.visit}-${turn!.round}`, date: dayOf(time), time, ...about };
};

/** These words are on screen, so saying them now isn't remembering them. On cards, they still have to be put in order. */
export function see(words: string[], isOnCards = false) {
  for (const word of words) {
    turn?.seen.add(word);
    if (!isOnCards) turn?.read.add(word);
  }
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
  if (turn) turn = { ...turn, round: turn.round + 1, seen: new Set(turn.justRead), read: new Set() };
}

/** The next round is somewhere else, as on an errand. What they say from now on belongs there. */
export function moveTo(scene: Scene) {
  if (turn) turn = { ...turn, scene };
}

/** For the words on the screen during a conversation. again: something that changes when they should count anew. */
export function useSeen(words: string[], again?: unknown, isOnCards = false) {
  useEffect(() => see(words, isOnCards), [words.join(), again]);
}

function subscribe(listener: () => void) {
  const refresh = () => {
    events = null;
    best = null;
    visits = null;
    tellAll();
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === LINES || event.key === VISITS || event.key === null) refresh();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const useProgress = (): Event[] => useSyncExternalStore(subscribe, progress, () => NOTHING);
export const useVisits = (): Visits => useSyncExternalStore(subscribe, visitsSoFar, () => NEVER);
export const useBest = (): Best => useSyncExternalStore(subscribe, bestSoFar, () => NONE);
