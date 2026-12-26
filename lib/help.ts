// How much help to give with a line, worked out from what the learner has said before. It fades a step at
// a time: the whole line, then the words that matter most, then only what to do. They can always ask for more.

import type { Event } from "./progress.ts";
import { idsIn } from "./words.ts";

/**
 * 0 is only what to do, 1 adds the hint words, 2 shows the whole line. A line's hint words are enough of it to
 * be understood, and not words the other person says first, or you could only repeat them.
 */
export type Help = 0 | 1 | 2;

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

/** They've recalled it before, but have needed help with it since. It keeps its level, and is worth going over. */
export const slipped = (word: string, events: Event[]): boolean =>
  helpWith(word, events) > 0 && events.some((event) => event.word === word && event.kind === "said" && event.help === "none");

/** A line is only as familiar as its least familiar hint word. With none to go by, they try alone. */
export const helpFor = (events: Event[], hint: string[]): Help =>
  Math.max(0, ...hint.map((word) => helpWith(word, events))) as Help;

/** Words of a line they've never met, so they're shown with it even when the rest is up to them. before is all they'd met by the last visit. */
export function untaught(events: Event[], before: Event[], roman: string): string[] {
  const known = new Set([...before, ...events.filter(({ kind }) => kind === "said")].map(({ word }) => word));
  return idsIn(roman).filter((word) => !known.has(word));
}
