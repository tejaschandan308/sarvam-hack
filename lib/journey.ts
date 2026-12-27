// How far they've got with each place on the street, from the best way they've ever said each of its lines.
// Getting to the end of a conversation moves nothing on by itself. Nothing here touches the browser.

import { ORDER_IDS, ORDERS, orderOf, type OrderId } from "./coffee.ts";
import { meaningOf, text, type Meaning, type TextId } from "./explain.ts";
import type { Help } from "./help.ts";
import { hintFor, LESSON } from "./negotiate.ts";
import { PATTERNS } from "./patterns.ts";
import { SCENES, type Event } from "./progress.ts";
import { PHRASES, type Intent, type Line, type Scene } from "./scene.ts";
import { word } from "./words.ts";

/** How they said a line: with all of it on the screen, with part of it, or with neither. */
export const HOWS = ["read", "hint", "memory"] as const;
export type How = (typeof HOWS)[number];

/** What to do there now. Each stage ends when every line has been said that way, or a better one. */
export const STAGES = ["learn", "hints", "alone"] as const;
export type Stage = (typeof STAGES)[number];

/** By lineKey: the best way they've said a line, and when they last did. It only ever gets better. */
export type Best = Record<string, { how: How; time: number }>;

const LINES: Record<Scene, readonly string[]> = { auto: LESSON, coffee: ORDER_IDS };
const lineKey = (scene: Scene, id: string) => `${scene}/${id}`;

/** The words that give a line away. With any of them on the screen, they had a hint. */
export const cluesOf = (scene: Scene, id: string): string[] =>
  scene === "auto" ? hintFor(PHRASES.find(({ intent }) => intent === (id as Intent))!) : orderOf(id as OrderId).hint;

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

/**
 * What a line starts with. Until it's been said here, that's up to how well they know its words from elsewhere. The
 * sentence itself is new then, so they always get at least the rest of it.
 */
export function startingHelp(best: Best, scene: Scene, id: string, fromWords: Help): Help {
  const step = stepOf(best, scene, id);
  return step === 0 ? (Math.max(1, fromWords) as Help) : (Math.max(0, 2 - step) as Help);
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

const PREVIEW = { learn: "preview-learn", hints: "preview-hints", alone: "preview-alone" } satisfies Record<Stage, TextId>;

/** What it will be like this time, in their words and not ours. */
export const previewOf = ({ stage, isDone }: Place): Meaning => text(isDone ? "preview-done" : PREVIEW[stage]);

/** One thing to take away from a conversation: a few words, and what else they're good for. */
export type Takeaway = {
  words: string[];
  line: Spellings;
  note: Meaning;
};
type Spellings = Pick<Line, "roman" | "kannada">;

/** A different one each time, starting with the one that's useful in the most places. */
const TAKEAWAYS: Record<Scene, (keyof typeof PATTERNS)[]> = {
  auto: ["ask_reduce", "meter", "too_costly", "destination"],
  coffee: ["sugar", "coffee", "pay"],
};

/**
 * Only from what they said, by the ids of the lines. They've just read it when the next conversation starts, so it's
 * never one they still have to say there from memory. was is the place as they walked up.
 */
export function takeawayOf(scene: Scene, said: string[], was: Place, best: Best): Takeaway | null {
  const { next, places } = journeyOf(best);
  const toRecall = places[next].stage === "alone" ? LINES[next].filter((id) => stepOf(best, next, id) < STAGES.length) : [];
  const spoilt = new Set(toRecall.flatMap((id) => cluesOf(next, id)));
  const from = was.number - 1;
  const all = TAKEAWAYS[scene];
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
