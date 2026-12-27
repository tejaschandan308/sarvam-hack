// A line with its most useful words left out, for once they've said it with help: Sakkare [a little less] haaki.
// They can say it, ask to see the missing part, or pick the words. Nothing here touches the browser.

import { meaningOf, text, type Meaning } from "./explain.ts";
import type { Line } from "./scene.ts";
import { idsIn, piecesOf, type Piece } from "./words.ts";

/** A missing part. The words in it stay out of what the screen gets until they've been picked. */
export type Gap = {
  meaning: Meaning;
  /** Picked so far. */
  filled: Piece[];
  /** Still missing. */
  left: number;
};
export type Part = Piece | Gap;
export const isGap = (part: Part): part is Gap => "left" in part;

/** Words that only make sense together. Any other missing part means what its word means. */
const TOGETHER: Record<string, Meaning> = {
  "swalpa kadime": text("gap-swalpa-kadime"),
  "tumba jaasti": text("gap-tumba-jaasti"),
};
export const meaningOfPart = (ids: string[]): Meaning => TOGETHER[ids.join(" ")] ?? meaningOf("words", ids[0]);

/** The words that belong with this one, itself included. */
export const partnersOf = (id: string): string[] =>
  Object.keys(TOGETHER).map((part) => part.split(" ")).find((ids) => ids.includes(id)) ?? [id];

/** missing words next to each other are one gap. picked is how many of them are back in, from the left. */
export function frameOf(line: Line, missing: string[], picked = 0): Part[] {
  const runs: (Piece | Piece[])[] = [];
  for (const piece of piecesOf(line)) {
    const last = runs.at(-1);
    if (!piece.word?.id || !missing.includes(piece.word.id)) runs.push(piece);
    else if (Array.isArray(last)) last.push(piece);
    else runs.push([piece]);
  }
  let left = picked;
  return runs.map((run) => {
    if (!Array.isArray(run)) return run;
    const filled = run.slice(0, left);
    left -= filled.length;
    return { meaning: meaningOfPart(run.map(({ word }) => word!.id!)), filled, left: run.length - filled.length };
  });
}

/** The missing words in the order they're said, which is the order to pick them in. */
export const missingIn = (line: Line, hint: string[]): string[] => idsIn(line.roman).filter((id) => hint.includes(id));

/** Enough to have to choose, and few enough to read at a glance. */
const OTHERS = 2;

/**
 * What there is to pick from. The other words come from what they were just told, so they're on the screen already
 * and nothing new gives itself away. In alphabetical order, so the order says nothing either.
 */
export function bankFor(line: Line, missing: string[], theirs: Line): string[] {
  const own = idsIn(line.roman);
  const others = idsIn(theirs.roman).filter((id) => !own.includes(id) && !id.includes(":"));
  return [...missing, ...others.slice(-OTHERS)].sort();
}
