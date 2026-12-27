// How much of a line is on the screen, and which words have slipped since they were recalled.

import type { Event } from "./progress.ts";

/** 0 is only what to do, 1 adds the words as cards, 2 shows the whole line. They can always ask for more. */
export type Help = 0 | 1 | 2;

/**
 * Reading a word out once isn't knowing it, so it takes two goes with help before it needs none. If that's
 * too soon, it needs some again. A word they've recalled keeps its place until they need help twice in a row.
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
