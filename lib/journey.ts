// How far they've got with each place on the street, from the best way they've ever said each of its lines.
// Getting to the end of a conversation moves nothing on by itself. Nothing here touches the browser.

import { ORDER_IDS, ORDERS, orderOf, REUSED, type OrderId } from "./coffee.ts";
import { text, type Meaning, type TextId } from "./explain.ts";
import type { Help } from "./help.ts";
import { hintFor, LESSON } from "./negotiate.ts";
import { SCENES, type Event } from "./progress.ts";
import { PHRASES, type Intent, type Line, type Scene } from "./scene.ts";

/** How they said a line: with all of it on the screen, with only a hint, or with neither. */
export const HOWS = ["read", "hint", "memory"] as const;
export type How = (typeof HOWS)[number];

/** What to do there now. Each stage ends when every line has been said that way, or a better one. */
export const STAGES = ["learn", "hints", "alone"] as const;
export type Stage = (typeof STAGES)[number];

/** By lineKey: the best way they've said a line, and when they last did. It only ever gets better. */
export type Best = Record<string, { how: How; time: number }>;

const LINES: Record<Scene, readonly string[]> = { auto: LESSON, coffee: ORDER_IDS };
const lineKey = (scene: Scene, id: string) => `${scene}/${id}`;

/** What they were given to say, by the task's id. */
export const lineOf = (scene: Scene, id: string): Line =>
  scene === "auto" ? PHRASES.find(({ intent }) => intent === (id as Intent))! : orderOf(id as OrderId).reply;

/**
 * The words that give a line away. With any of them on the screen, they had a hint. The seller asks about the
 * sugar himself, so that word is always there.
 */
export function cluesOf(scene: Scene, id: string): string[] {
  if (scene === "auto") return hintFor(PHRASES.find(({ intent }) => intent === (id as Intent))!);
  return id === "sugar" ? REUSED : orderOf(id as OrderId).hint;
}

/** 0 is never said. After that, one more than its place in HOWS. */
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

/** What a line starts with. Until it's been said here, that's up to how well they know its words from elsewhere. */
export function startingHelp(best: Best, scene: Scene, id: string, fromWords: Help): Help {
  const step = stepOf(best, scene, id);
  return step === 0 ? fromWords : (Math.max(0, 2 - step) as Help);
}

export type Place = {
  stage: Stage;
  /** 1 to 3. */
  number: number;
  /** Lines that are through this stage, out of how many. */
  count: number;
  total: number;
  /** Every line has been said from memory. They can still practise. */
  isDone: boolean;
};

function passed(best: Best, scene: Scene): number {
  return Math.min(...LINES[scene].map((id) => stepOf(best, scene, id)));
}

export function placeOf(best: Best, scene: Scene): Place {
  const steps = passed(best, scene);
  const index = Math.min(steps, STAGES.length - 1);
  return {
    stage: STAGES[index],
    number: index + 1,
    count: LINES[scene].filter((id) => stepOf(best, scene, id) > index).length,
    total: LINES[scene].length,
    isDone: steps === STAGES.length,
  };
}

export type Journey = {
  places: Record<Scene, Place>;
  /** What to do next. It's only a suggestion, and every place stays open. */
  next: Scene;
  /** Stages behind you in all the places together, out of how many. */
  done: number;
  total: number;
};

/** Each place at one stage, and then each of them at the next. After that, whichever they did longest ago. */
export function journeyOf(best: Best): Journey {
  const steps = SCENES.map((scene) => passed(best, scene));
  const least = Math.min(...steps);
  const lastIn = (scene: Scene) => Math.max(...LINES[scene].map((id) => best[lineKey(scene, id)]?.time ?? 0));
  return {
    places: Object.fromEntries(SCENES.map((scene) => [scene, placeOf(best, scene)])) as Journey["places"],
    next:
      least === STAGES.length
        ? SCENES.reduce((oldest, scene) => (lastIn(scene) < lastIn(oldest) ? scene : oldest))
        : SCENES[steps.indexOf(least)],
    done: steps.reduce((sum, each) => sum + each, 0),
    total: STAGES.length * SCENES.length,
  };
}

const INTRO = { learn: "intro-learn", hints: "intro-hints", alone: "intro-alone" } satisfies Record<Stage, TextId>;
const LEFT = { learn: "left-learn", hints: "left-hints", alone: "left-alone" } satisfies Record<Stage, TextId>;

/** What's different this time, before their first reply. isNew: they've never said anything yet. */
export const introTo = ({ stage, count }: Place, isNew: boolean): Meaning =>
  text(isNew ? "intro-first" : stage === "learn" && count > 0 ? "intro-rest" : INTRO[stage]);

export type Go = { id: string; how: How };

/** What to look back on once a conversation is over. */
export type Recap = {
  /** Every line they said, in the order they first said it, and how. */
  said: { line: Line; how: How }[];
  /** What changes next time, or what's left to do before it does. */
  ahead: Meaning;
};

/** before is the place as it was when they walked up. */
export function recapOf(scene: Scene, goes: Go[], before: Place, now: Place): Recap {
  return {
    said: goes.map(({ id, how }) => ({ line: lineOf(scene, id), how })),
    ahead: now.isDone
      ? text("all-from-memory")
      : now.number > before.number
        ? text(now.stage === "hints" ? "next-hints" : "next-alone")
        : text(LEFT[now.stage], { count: now.total - now.count }),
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
      const isLine = scene === "auto" ? PHRASES.some(({ intent }) => intent === id) : scene === "coffee" && Object.hasOwn(ORDERS, id ?? "");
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
    for (const id of scene === "auto" ? LINES.auto : ORDER_IDS.slice(round - 1, round)) {
      const known = cluesOf(scene, id).filter((word) => words.has(word));
      if (known.length === 0 && !(scene === "coffee" && isPast)) continue;
      const isRecalled = known.length > 0 && known.every((word) => words.get(word));
      best = withGo(best, scene, id, isRecalled ? "memory" : stepOf(best, scene, id) > 0 ? "hint" : "read", time);
    }
  }
  for (const scene of finished) {
    const time = Math.max(0, ...all.filter((each) => each.scene === scene).map((each) => each.time));
    for (const id of scene === "auto" ? ["destination", "accept"] : ORDER_IDS) best = withGo(best, scene, id, "read", time);
  }
  return best;
}
