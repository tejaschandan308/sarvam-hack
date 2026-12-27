// Putting a line together from cards: which words are left out, what there is to pick from, and what each move does.
// Nothing here touches the browser.

import { shortOf, type Meaning } from "./explain.ts";
import type { Line } from "./scene.ts";
import { idsIn, piecesOf, word, type Piece, type Word } from "./words.ts";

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
 * wanted comes first, for rounds where another word would make a good answer too.
 * In alphabetical order, so the order gives nothing away.
 */
export function cardsFor(slots: Slot[], theirs: Line, wanted: string[] = []): string[] {
  const answer = answerOf(slots);
  const own = slots.flatMap(({ piece }) => piece.word?.id ?? []);
  const others = idsIn(theirs.roman).filter((id) => !own.includes(id) && !id.includes(":"));
  const cards = [...answer];
  const most = Math.max(answer.length + 1, Math.min(CARDS, answer.length + MOST_OTHERS));
  for (const id of [...wanted.filter((id) => !answer.includes(id)), ...others.reverse().filter((id) => !wanted.includes(id))]) {
    const isRoom = cards.length < most && [...cards, id].join("").length <= LETTERS;
    // There's always one, however long it is, or there'd be nothing to choose.
    if (isRoom || cards.length === answer.length) cards.push(id);
  }
  return cards.sort();
}

/** Every word of a line and what it means. In alphabetical order, because putting them together is up to them. */
export const wordsOf = (line: Line): Word[] =>
  [...new Map(piecesOf(line).flatMap(({ word }) => (word ? [[word.kannada, { ...word, meaning: shortOf(word.meaning) }]] : []))).values()].sort((a, b) => (a.roman < b.roman ? -1 : 1));

/** What's in each blank so far, by id. */
export type Placed = (string | null)[];

export const nothingIn = (answer: string[]): Placed => answer.map(() => null);
export const isFull = (placed: Placed): boolean => !placed.includes(null);
export const isRight = (placed: Placed, answer: string[]): boolean => answer.every((id, i) => placed[i] === id);

/** One sentence the blanks can make, and which answer that is. */
export type Way = { words: string[]; reply: string };
/** The good answer that's closest to what's there, so only what's really wrong is marked. The first one wins a tie. */
export const closest = (placed: Placed, ways: Way[]): Way =>
  ways.reduce((best, way) => (wrongIn(placed, way.words).length < wrongIn(placed, best.words).length ? way : best));

/** Into the first empty blank. */
export function place(placed: Placed, id: string): Placed {
  const at = placed.indexOf(null);
  return placed.includes(id) || at < 0 ? placed : placed.with(at, id);
}

/** Which blanks have the wrong word in them. */
export const wrongIn = (placed: Placed, answer: string[]): number[] => placed.flatMap((id, i) => (id !== null && id !== answer[i] ? [i] : []));

/**
 * What goes back after a wrong answer. The first time it's the sentence that's wrong, so all of it does, and they get
 * to work it out. From the second time what's right stays, so everyone gets there.
 */
export const backAfter = (tries: number, placed: Placed, answer: string[]): number[] => (tries === 1 ? placed.map((_, i) => i) : wrongIn(placed, answer));

export const without = (placed: Placed, blanks: number[]): Placed => placed.map((id, i) => (blanks.includes(i) ? null : id));

/**
 * What a hint shows: what goes in each blank, in their own language, so they still have to know the Kannada for it.
 * When the line is one word, what to do already says what it means, so a wrong card goes away instead.
 */
export function hintOn(slots: Slot[], cards: string[]): { clues: Meaning[] | null; gone: string | null } {
  if (slots.length > 1) return { clues: answerOf(slots).map((id) => shortOf(word(id).meaning)), gone: null };
  const others = cards.filter((id) => !answerOf(slots).includes(id));
  // With one other card, taking it away would be the answer.
  return { clues: null, gone: others.length > 1 ? others[0] : null };
}
