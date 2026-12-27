// How far they've got with each place on the street. Each one has three levels, and a level is done once every line in
// it has been said that way. Nothing here touches the browser.

import { meaningOf, type Meaning } from "./explain.ts";
import { hintFor, LESSON } from "./negotiate.ts";
import { openHoods, type NeighbourhoodId, type Spot } from "./neighbourhoods.ts";
import { PATTERNS } from "./patterns.ts";
import { SCENES, type Event } from "./progress.ts";
import { orderOf, ROUNDS, stopOf, type OrderId } from "./rounds.ts";
import { PHRASES, type Intent, type Line, type Scene } from "./scene.ts";
import { ERRAND_STEPS } from "./trip.ts";
import { word } from "./words.ts";

/** 1: read the line and say it. 2: put it together from cards. 3: say it on your own. */
export const LEVELS = [1, 2, 3] as const;
export type Level = (typeof LEVELS)[number];

/** How a line was got through at each level, in the same order. Progress is saved under these names, so don't change them. */
export const HOWS = ["read", "hint", "memory"] as const;
export type How = (typeof HOWS)[number];

/** By lineKey: the furthest level they've got a line through, and when they last said it. It only ever goes up. */
export type Best = Record<string, { how: How; time: number }>;

const LINES: Record<Scene, readonly string[]> = { auto: LESSON, ...ROUNDS };
const lineKey = (scene: Scene, id: string) => `${scene}/${id}`;

const phraseOf = (id: string) => PHRASES.find(({ intent }) => intent === (id as Intent))!;
const lineOf = (scene: Scene, id: string): Line => (scene === "auto" ? phraseOf(id) : orderOf(id as OrderId).reply);

/** The words that give a line away. */
export const cluesOf = (scene: Scene, id: string): string[] => (scene === "auto" ? hintFor(phraseOf(id)) : orderOf(id as OrderId).hint);

/** The furthest level a line is through. 0 is never said. */
const stepOf = (best: Best, scene: Scene, id: string): number => HOWS.indexOf(best[lineKey(scene, id)]?.how) + 1;

/** One more go at a line. A worse one never takes a better one away. */
export function withGo(best: Best, scene: Scene, id: string, how: How, time: number): Best {
  const was = best[lineKey(scene, id)];
  const isBetter = !was || HOWS.indexOf(how) > HOWS.indexOf(was.how);
  return { ...best, [lineKey(scene, id)]: { how: isBetter ? how : was.how, time: Math.max(time, was?.time ?? 0) } };
}

/** From two tabs at once, whichever is further. */
export const merged = (a: Best, b: Best): Best =>
  Object.entries(b).reduce((best, [key, { how, time }]) => {
    const [scene, id] = key.split("/");
    return withGo(best, scene as Scene, id, how, time);
  }, a);

/** Which level a line is played at. One they've never said here is always shown first, even in a later level. */
export const levelFor = (best: Best, scene: Scene, id: string, level: Level): Level =>
  Math.min(level, stepOf(best, scene, id) + 1) as Level;

/** The lines that aren't through a level yet, by id. */
export const leftIn = (best: Best, scene: Scene, level: Level): string[] => LINES[scene].filter((id) => stepOf(best, scene, id) < level);

export type Place = {
  /** The level to play now, which is the last one once they're all done. */
  number: Level;
  /** Lines that are through it, out of how many. */
  count: number;
  total: number;
  /** All three levels. They can still play any of them. */
  isDone: boolean;
  /** Each one opens once the one before it is done, and stays open. */
  levels: { number: Level; state: "done" | "now" | "locked" }[];
};

/** How many levels are done. */
const passed = (best: Best, scene: Scene): number => Math.min(...LINES[scene].map((id) => stepOf(best, scene, id)));

export function placeOf(best: Best, scene: Scene): Place {
  const done = passed(best, scene);
  const number = Math.min(done + 1, LEVELS.length) as Level;
  return {
    number,
    count: LINES[scene].length - leftIn(best, scene, number).length,
    total: LINES[scene].length,
    isDone: done === LEVELS.length,
    levels: LEVELS.map((level) => ({ number: level, state: level <= done ? "done" : level === number ? "now" : "locked" })),
  };
}

/** What a conversation did for its level. An errand has none. */
export type LevelEnd = {
  number: Level;
  /** Done just now, for the first time. */
  isNew: boolean;
  /** What the lines still to say mean. Never the lines, because they may have to say them on their own. */
  left: Meaning[];
};

export function levelEnd(scene: Scene, number: Level, was: Best, best: Best): LevelEnd {
  const left = leftIn(best, scene, number);
  return { number, isNew: left.length === 0 && leftIn(was, scene, number).length > 0, left: left.map((id) => lineOf(scene, id).meaning) };
}

export type Journey = {
  places: Record<Scene, Place>;
  /** The neighbourhoods that are open, in order. Once one is open, it stays open. */
  hoods: NeighbourhoodId[];
  /** The ₹200 errand opens once every place it goes to has been introduced. */
  isErrandOpen: boolean;
  /** The one thing to do next. It's only a suggestion, and everything that's open can be played. */
  next: Spot;
  /** Levels behind you in every place together, out of how many. */
  done: number;
  total: number;
};

/**
 * Every place in a neighbourhood at one level, then the next neighbourhood, and then every place at the next level.
 * The errand comes once, as soon as it opens. After all of it, whichever they did longest ago.
 * errands is how many of those they've finished.
 */
export function journeyOf(best: Best, errands = 0): Journey {
  const steps = SCENES.map((scene) => passed(best, scene));
  const hoods = openHoods((scene) => passed(best, scene));
  const least = Math.min(...steps);
  const isErrandOpen = least >= 1;
  const lastIn = (scene: Scene) => Math.max(...LINES[scene].map((id) => best[lineKey(scene, id)]?.time ?? 0));
  return {
    places: Object.fromEntries(SCENES.map((scene) => [scene, placeOf(best, scene)])) as Journey["places"],
    hoods,
    isErrandOpen,
    next:
      isErrandOpen && errands === 0
        ? "errand"
        : least === LEVELS.length
          ? SCENES.reduce((oldest, scene) => (lastIn(scene) < lastIn(oldest) ? scene : oldest))
          : SCENES[steps.indexOf(least)],
    done: steps.reduce((sum, each) => sum + each, 0),
    total: LEVELS.length * SCENES.length,
  };
}

/** One thing to take away from a conversation: a few words, and what else they're good for. */
export type Takeaway = {
  words: string[];
  line: Spellings;
  note: Meaning;
};
type Spellings = Pick<Line, "roman" | "kannada">;

/** A different one each time, starting with the one that's useful in the most places. */
const TAKEAWAYS: Record<Spot, (keyof typeof PATTERNS)[]> = {
  auto: ["ask_reduce", "meter", "too_costly", "destination"],
  coffee: ["sugar", "coffee", "pay"],
  way: ["left", "stop", "straight"],
  house: ["dayoff", "time", "clean"],
  fruit: ["less", "settle", "price"],
  shop: ["bag", "total", "rice"],
  bus: ["tell", "going"],
  errand: ["less", "settle"],
};

/**
 * Only from what they said, by the ids of the lines. They've just read it when the next conversation starts, so it's
 * never one they still have to say there on their own.
 */
export function takeawayOf(spot: Spot, said: string[], level: Level, best: Best, errands = 0): Takeaway | null {
  const { next, places } = journeyOf(best, errands);
  const spoilt = new Set(
    next === "errand"
      ? ERRAND_STEPS.flatMap((id) => cluesOf(stopOf(id), id))
      : places[next].number === 3 ? leftIn(best, next, 3).flatMap((id) => cluesOf(next, id)) : [],
  );
  const from = level - 1;
  const all = TAKEAWAYS[spot];
  const id = [...all.slice(from), ...all.slice(0, from)].find((each) => said.includes(each) && !PATTERNS[each]!.some((word) => spoilt.has(word)));
  if (!id) return null;
  const words = PATTERNS[id]!;
  const roman = words.join(" ");
  return {
    words,
    line: { roman: roman[0].toUpperCase() + roman.slice(1), kannada: words.map((each) => word(each).kannada).join(" ") },
    note: meaningOf("patterns", id),
  };
}

/** Anything damaged is left out instead of losing the rest. Null when nothing was ever saved. */
export function parseBest(saved: string | null): Best | null {
  if (saved === null) return null;
  try {
    const best: unknown = JSON.parse(saved);
    if (typeof best !== "object" || best === null || Array.isArray(best)) return {};
    return Object.fromEntries(Object.entries(best).filter(([key, value]) => {
      const [scene, id] = key.split("/");
      const isLine = scene === "auto" ? PHRASES.some(({ intent }) => intent === id) : SCENES.includes(scene as Scene) && (LINES[scene as Scene]).includes(id);
      return isLine && HOWS.includes(value?.how) && Number.isFinite(value?.time);
    }));
  } catch {
    return {};
  }
}

/**
 * For anyone who played before lines were saved, worked out from the words they said in each round. The first time
 * they said a line with help, all of it was on the screen, and after that usually only a hint. finished is the
 * conversations they'd got to the end of, which takes certain lines whatever words they used.
 */
export function bestBefore(events: Event[], finished: readonly Scene[]): Best {
  const rounds = new Map<string, { scene: Scene; visit: string; round: number; time: number; words: Map<string, boolean> }>();
  for (const event of events) {
    if (event.kind !== "said") continue;
    const { scene, turn, time, word } = event;
    const key = `${scene} ${turn}`;
    const dash = turn.lastIndexOf("-");
    const at = rounds.get(key) ?? { scene, visit: turn.slice(0, dash), round: Number(turn.slice(dash + 1)), time, words: new Map() };
    at.words.set(word, event.help === "none");
    rounds.set(key, at);
  }
  const all = [...rounds.values()].sort((a, b) => a.time - b.time);

  let best: Best = {};
  for (const { scene, visit, round, time, words } of all) {
    // A ride can go in any order. At the stall every round is one order, and the next only comes once it's done.
    const isPast = all.some((each) => each.scene === scene && each.visit === visit && each.round > round);
    for (const id of scene === "auto" ? LINES.auto : LINES[scene].slice(round - 1, round)) {
      const known = cluesOf(scene, id).filter((word) => words.has(word));
      if (known.length === 0 && !(scene !== "auto" && isPast)) continue;
      const isRecalled = known.length > 0 && known.every((word) => words.get(word));
      best = withGo(best, scene, id, isRecalled ? "memory" : stepOf(best, scene, id) > 0 ? "hint" : "read", time);
    }
  }
  for (const scene of finished) {
    const time = Math.max(0, ...all.filter((each) => each.scene === scene).map((each) => each.time));
    for (const id of scene === "auto" ? ["destination", "accept"] : LINES[scene]) best = withGo(best, scene, id, "read", time);
  }
  return best;
}
