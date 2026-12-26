// My Kannada: every word they've met, how well they know it, and which ones to go over again.

import { examplesOf, placeFor, type Example } from "./examples.ts";
import { meaningOf, type Meaning } from "./explain.ts";
import { slipped } from "./help.ts";
import { dayOf, learned, type Event, type Level } from "./progress.ts";
import type { Scene } from "./scene.ts";
import { idsIn, isWord, word, type Word } from "./words.ts";

export type Entry = {
  id: string;
  word: Word;
  /** The furthest they've got with it. It never goes down. */
  level: Level;
  /** They've recalled it, but have needed help with it since. */
  needsRevision: boolean;
  /** Met today, on this device's calendar. */
  isToday: boolean;
};

export type Notebook = {
  /** Latest first. */
  words: Entry[];
  today: Entry[];
};

export function notebookOf(events: Event[], now = Date.now()): Notebook {
  const words = learned(events)
    // A word that's since been taken out of the lines is still saved, but there's nothing to show for it.
    .filter((each) => isWord(each.word))
    .map((each): Entry => ({
      id: each.word,
      word: word(each.word),
      level: each.level,
      needsRevision: slipped(each.word, events),
      isToday: each.date === dayOf(now),
    }));
  return { words, today: words.filter(({ isToday }) => isToday) };
}

/** alone: they can say it from memory now. practise: they've said it, but with help. The rest they've only heard. */
export const countsOf = (words: Entry[]): { alone: number; practise: number } => ({
  alone: words.filter(({ level, needsRevision }) => level === "recalled" && !needsRevision).length,
  practise: words.filter(({ level, needsRevision }) => level === "practised" || needsRevision).length,
});

export type Detail = {
  note: Meaning;
  examples: Example[];
  /** The best place to use it next. */
  place: Scene;
  /** Everything the page shows. They can't recall that a moment later. */
  shown: string[];
};

export function detailOf(id: string, events: Event[]): Detail {
  const examples = examplesOf(learned(events).find((each) => each.word === id)!);
  return {
    note: meaningOf("notes", id),
    examples,
    place: placeFor(id),
    shown: [id, ...examples.flatMap(({ line }) => idsIn(line.roman))],
  };
}
