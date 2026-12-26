// Where a word turns up in the conversations, for My Kannada.

import { GOODBYE, ORDER_IDS, orderOf } from "./coffee.ts";
import { DRIVER_LINES, driverLine, type Said } from "./negotiate.ts";
import type { Learned } from "./progress.ts";
import type { Voice } from "./sarvam.ts";
import { OPENING_LINE, PHRASES, type Line, type Scene } from "./scene.ts";
import { idsIn } from "./words.ts";

export type Example = { scene: Scene; line: Line; voice: Voice };

/** His lines need a price in them. */
const SAMPLE_FARE = 150;

const orders = ORDER_IDS.map(orderOf);
const lines = (scene: Scene, voice: Voice, all: Line[]) => all.map((line): Example => ({ scene, line, voice }));

const YOURS = [
  ...lines("auto", "tutor", PHRASES),
  ...lines("coffee", "tutor", orders.map(({ reply }) => reply)),
];
const THEIRS = [
  ...lines("auto", "driver", [
    OPENING_LINE,
    ...(Object.keys(DRIVER_LINES) as Said[]).map((move) => driverLine(move, SAMPLE_FARE)),
  ]),
  ...lines("coffee", "seller", [
    ...orders.map(({ says }) => says),
    ...orders.flatMap(({ missed }) => Object.values(missed).map(({ answer }) => answer)),
    GOODBYE,
  ]),
];

/**
 * One line from each place they've met the word. A line of theirs only comes first once they've said the
 * word there, because otherwise it could be the answer to a round they haven't done yet.
 */
export function examplesOf({ word, scenes, said }: Pick<Learned, "word" | "scenes" | "said">): Example[] {
  return (["auto", "coffee"] as const).filter((scene) => scenes.includes(scene)).flatMap((scene) => {
    const order = said.includes(scene) ? [...YOURS, ...THEIRS] : [...THEIRS, ...YOURS];
    return order.find((each) => each.scene === scene && idsIn(each.line.roman).includes(word)) ?? [];
  });
}

const AT_THE_STALL = new Set(orders.flatMap(({ says, reply }) => idsIn(`${says.roman} ${reply.roman}`)));

/** The best place to use a word next. */
export const placeFor = (word: string): Scene => (AT_THE_STALL.has(word) ? "coffee" : "auto");
