// What a learner has met, as a list of small events. No recordings, no transcripts, and no meanings,
// so it doesn't matter which language they learn through. Levels are worked out from the events.

import type { Scene } from "./scene.ts";

/**
 * heard: the word was played out loud. said: they said it and were understood.
 * A word they said is "shown" if it was on screen before they spoke, and "none" if it came from memory.
 */
export type Event = { word: string; scene: Scene; turn: string; date: string; time: number } & (
  | { kind: "heard" }
  | { kind: "said"; help: "none" | "shown" }
);

export const LEVELS = ["heard", "practised", "recalled"] as const;
export type Level = (typeof LEVELS)[number];

export type Learned = {
  word: string;
  level: Level;
  /** Where they've met it, and where they've said it. */
  scenes: Scene[];
  said: Scene[];
  /** The last day they met it, on this device's calendar. */
  date: string;
  time: number;
};

/** The conversations on the street, in the order to do them. */
export const SCENES: readonly Scene[] = ["auto", "coffee"];

/** The first one they haven't finished. After that, the one they finished longest ago. */
export const nextScene = (finished: readonly Scene[]): Scene =>
  SCENES.find((scene) => !finished.includes(scene)) ?? finished[0];

/** Finishing one again moves it to the end, so the list is always oldest first. */
export const finishing = (finished: readonly Scene[], scene: Scene): Scene[] =>
  [...finished.filter((each) => each !== scene), scene];

/** Null when nothing was ever saved. Anything damaged is left out. */
export function parseFinished(saved: string | null): Scene[] | null {
  if (saved === null) return null;
  try {
    const scenes: unknown = JSON.parse(saved);
    return Array.isArray(scenes) ? SCENES.filter((scene) => scenes.includes(scene)).sort((a, b) => scenes.indexOf(a) - scenes.indexOf(b)) : [];
  } catch {
    return [];
  }
}

/**
 * For anyone who played before finished conversations were saved. Accepting the fare ends a ride, and
 * the last order ends the stall, so what they said there shows they got to the end.
 */
export function finishedBefore(events: Event[], orders: number): Scene[] {
  const said = new Map<string, string[]>();
  for (const { kind, scene, turn, word } of events) {
    if (kind === "said") said.set(`${scene} ${turn}`, [...(said.get(`${scene} ${turn}`) ?? []), word]);
  }
  const turns = [...said];
  return SCENES.filter((scene) => turns.some(([turn, words]) => turn.startsWith(scene) &&
    (scene === "auto" ? words.includes("sari") && words.includes("hogona") : turn.endsWith(`-${orders}`))));
}

/** This device's own date, so a word stays in Today until midnight here. */
export function dayOf(time: number): string {
  const day = new Date(time);
  return [day.getFullYear(), day.getMonth() + 1, day.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
}

/** Hearing a word again on the same day in the same place only moves its time. Saying it counts once a turn. */
const keyOf = (event: Event) =>
  [event.kind, event.word, event.scene, event.kind === "heard" ? event.date : event.turn].join(" ");

export function add(events: Event[], more: Event[]): Event[] {
  const all = new Map(events.map((event) => [keyOf(event), event]));
  for (const event of more) {
    const key = keyOf(event);
    if (event.kind === "heard" || !all.has(key)) all.set(key, event);
  }
  return [...all.values()];
}

/** Every word met so far, latest first. A level never goes down, even if they need help later. */
export function learned(events: Event[]): Learned[] {
  const words = new Map<string, Learned>();
  for (const event of events) {
    const { word, scene, date, time } = event;
    const level = event.kind === "heard" ? "heard" : event.help === "none" ? "recalled" : "practised";
    const was = words.get(word) ?? { word, level, scenes: [], said: [], date, time };
    words.set(word, {
      word,
      level: LEVELS[Math.max(LEVELS.indexOf(was.level), LEVELS.indexOf(level))],
      scenes: [...new Set([...was.scenes, scene])],
      said: event.kind === "said" ? [...new Set([...was.said, scene])] : was.said,
      ...(time > was.time ? { date, time } : { date: was.date, time: was.time }),
    });
  }
  return [...words.values()].sort((a, b) => b.time - a.time);
}

/** Reads what was saved. Anything damaged is left out instead of losing the rest. */
export function parse(saved: string | null): Event[] {
  try {
    const events: unknown = JSON.parse(saved ?? "[]");
    return Array.isArray(events) ? events.filter(isEvent) : [];
  } catch {
    return [];
  }
}

function isEvent(value: any): value is Event {
  return (
    [value?.word, value?.turn, value?.date].every((each) => typeof each === "string") &&
    (value.scene === "auto" || value.scene === "coffee") &&
    Number.isFinite(value.time) &&
    (value.kind === "heard" || (value.kind === "said" && (value.help === "none" || value.help === "shown")))
  );
}
