// Putting a line together from cards: which words are left out, what there is to pick from, and what each move does.
// Nothing here touches the browser.

import type { Line } from "./scene.ts";
import { idsIn, piecesOf, type Piece } from "./words.ts";

/** More words than this would be a lot of cards, so only the ones that matter most are left out. */
const MOST_BLANKS = 3;
/** Enough to have to choose, and few and short enough to fit in a row. */
const CARDS = 4;
const MOST_OTHERS = 2;
const LETTERS = 28;

/** One place in the line. blank is which blank it is, or null for a word that was there from the start. */
export type Slot = { piece: Piece; blank: number | null };

/** A price has no card, so it's always there. */
export function slotsOf(line: Line, hint: string[]): Slot[] {
  const pieces = piecesOf(line);
  const isShort = pieces.filter(({ word }) => word?.id).length <= MOST_BLANKS;
  let blanks = 0;
  return pieces.map((piece) => {
    const id = piece.word?.id;
    return { piece, blank: id && (isShort || hint.includes(id)) ? blanks++ : null };
  });
}

/** The words that go in the blanks, by id, in order. */
export const answerOf = (slots: Slot[]): string[] => slots.flatMap(({ piece, blank }) => (blank === null ? [] : piece.word!.id!));

/**
 * What there is to pick from. The other words come from what they were just told, so nothing new is on the screen.
 * In alphabetical order, so the order gives nothing away.
 */
export function cardsFor(slots: Slot[], theirs: Line): string[] {
  const answer = answerOf(slots);
  const own = slots.flatMap(({ piece }) => piece.word?.id ?? []);
  const others = idsIn(theirs.roman).filter((id) => !own.includes(id) && !id.includes(":"));
  const cards = [...answer];
  const most = Math.max(answer.length + 1, Math.min(CARDS, answer.length + MOST_OTHERS));
  for (const id of others.reverse()) {
    const isRoom = cards.length < most && [...cards, id].join("").length <= LETTERS;
    // There's always one, however long it is, or there'd be nothing to choose.
    if (isRoom || cards.length === answer.length) cards.push(id);
  }
  return cards.sort();
}

/** What's in each blank so far, by id. */
export type Placed = (string | null)[];

export const nothingIn = (answer: string[]): Placed => answer.map(() => null);
export const isFull = (placed: Placed): boolean => !placed.includes(null);
export const isRight = (placed: Placed, answer: string[]): boolean => answer.every((id, i) => placed[i] === id);

/** Into the first empty blank. */
export function place(placed: Placed, id: string): Placed {
  const at = placed.indexOf(null);
  return placed.includes(id) || at < 0 ? placed : placed.with(at, id);
}

/** Only what's in the right place stays. */
export const rightOnes = (placed: Placed, answer: string[]): Placed => placed.map((id, i) => (id === answer[i] ? id : null));

/** The next right word goes in, and anything in the wrong place comes out. */
export function helped(placed: Placed, answer: string[]): { placed: Placed; id: string } | null {
  const kept = rightOnes(placed, answer);
  const at = kept.indexOf(null);
  return at < 0 ? null : { placed: kept.with(at, answer[at]), id: answer[at] };
}
