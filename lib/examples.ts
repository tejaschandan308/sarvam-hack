// Where a word turns up in the conversations, for My Kannada.

import { DRIVER_LINES, driverLine, type Said } from "./negotiate.ts";
import { SCENES, type Learned } from "./progress.ts";
import { WHO } from "./results.ts";
import { LAST, orderOf, ROUNDS } from "./rounds.ts";
import type { Voice } from "./sarvam.ts";
import { OPENING_LINE, PHRASES, type Line, type Scene, type Stop } from "./scene.ts";
import { idsIn } from "./words.ts";

export type Example = { scene: Scene; line: Line; voice: Voice };

/** His lines need a price in them. */
const SAMPLE_FARE = 150;

const STOPS = Object.keys(ROUNDS) as Stop[];
const ordersAt = (at: Stop) => ROUNDS[at].map((id) => orderOf(id));
const lines = (scene: Scene, voice: Voice, all: Line[]) => all.map((line): Example => ({ scene, line, voice }));

const YOURS = [
  ...lines("auto", "tutor", PHRASES),
  ...STOPS.flatMap((at) => lines(at, "tutor", ordersAt(at).map(({ reply }) => reply))),
];
const THEIRS = [
  ...lines("auto", "driver", [
    OPENING_LINE,
    ...(Object.keys(DRIVER_LINES) as Said[]).map((move) => driverLine(move, SAMPLE_FARE)),
  ]),
  ...STOPS.flatMap((at) => lines(at, WHO[at].voice, [
    ...ordersAt(at).map(({ says }) => says),
    ...ordersAt(at).flatMap(({ missed }) => Object.values(missed).map(({ answer }) => answer)),
    LAST[at],
  ])),
];

/**
 * One line from each place they've met the word. A line of theirs only comes first once they've said the
 * word there, because otherwise it could be the answer to a round they haven't done yet.
 */
export function examplesOf({ word, scenes, said }: Pick<Learned, "word" | "scenes" | "said">): Example[] {
  return SCENES.filter((scene) => scenes.includes(scene)).flatMap((scene) => {
    const order = said.includes(scene) ? [...YOURS, ...THEIRS] : [...THEIRS, ...YOURS];
    return order.find((each) => each.scene === scene && idsIn(each.line.roman).includes(word)) ?? [];
  });
}

const wordsAt = (at: Stop) => ordersAt(at).flatMap(({ says, reply }) => idsIn(`${says.roman} ${reply.roman}`));
const AT = STOPS.map((at) => [at, new Set(wordsAt(at))] as const);

/** The best place to use a word next, out of the ones that are open. */
export const placeFor = (word: string, open: readonly Scene[] = SCENES): Scene =>
  AT.find(([at, words]) => open.includes(at) && words.has(word))?.[0] ?? "auto";
