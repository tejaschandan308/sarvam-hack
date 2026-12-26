// How much help to give with a line, worked out from what the learner has said before. It fades a step at
// a time: the whole line, then the words that matter most, then only what to do. They can always ask for more.

import type { Event } from "./progress.ts";
import { idsIn } from "./words.ts";

/** 0 is only what to do, 1 adds the hint words, 2 shows the whole line. */
export type Help = 0 | 1 | 2;

/** What you say in a round, and what helps you get there. */
export type Yours = {
  /** Words of theirs worth knowing before they speak. */
  listenFor: string[];
  /** The first hint: enough of your line to be understood. Not words they say first, or you could only repeat them. */
  hint: string[];
  roman: string;
};

/** More new words than this at once is too much to take in. */
const MOST_NEW = 4;

/**
 * Reading a word out once isn't knowing it, so it takes two goes with help before they try alone. If that's
 * too soon, the hint comes back. A word they've recalled keeps its place until they need help twice in a row.
 */
function helpWith(word: string, events: Event[]): Help {
  let help: Help = 2;
  let hasRecalled = false;
  let helped = 0;
  for (const event of events) {
    if (event.word !== word || event.kind !== "said") continue;
    if (event.help === "none") {
      help = 0;
      hasRecalled = true;
      helped = 0;
    } else if (help > 0) {
      help = (help - 1) as Help;
    } else if (++helped >= (hasRecalled ? 2 : 1)) {
      help = 1;
      helped = 0;
    }
  }
  return help;
}

/** A line is only as familiar as its least familiar hint word. With none to go by, they try alone. */
export const helpFor = (events: Event[], hint: string[]): Help =>
  Math.max(0, ...hint.map((word) => helpWith(word, events))) as Help;

/** Words to teach before a round, so nobody has to say one they've never seen. before is all they'd met by the last visit. */
export function toTeach(events: Event[], before: Event[], { listenFor, hint, roman }: Yours): string[] {
  const said = new Set(events.filter(({ kind }) => kind === "said").map(({ word }) => word));
  const met = new Set(before.map(({ word }) => word));
  const isNew = helpFor(events, hint) === 2
    ? (word: string) => !said.has(word)
    : (word: string) => !said.has(word) && !met.has(word);
  const yours = idsIn(roman).filter(isNew);
  const theirs = listenFor.filter((word) => !met.has(word));
  return theirs.length + yours.length > MOST_NEW ? yours : [...theirs, ...yours];
}
