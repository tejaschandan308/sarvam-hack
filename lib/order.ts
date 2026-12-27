// One round of a conversation that always goes the same way, like the coffee stall or your house help.

import type { Reply } from "./beat.ts";
import { meaningOf, type Meaning } from "./explain.ts";
import type { Line } from "./scene.ts";

/** Finds a line by its id, in one of the files in content that saved audio is made from. */
export const lineFrom = (lines: { id: string; text: string; roman: string }[], scene: string) => (id: string): Line => {
  const { text: kannada, roman } = lines.find((each) => each.id === `${scene}/${id}`)!;
  return { kannada, roman, meaning: meaningOf("lines", `${scene}/${id}`) };
};

/** Only "right" ends the round. none and more are about sugar. */
export type Outcome = "right" | "none" | "more" | "other" | "unclear" | "english";
type Miss = Exclude<Outcome, "right">;

export type Order = {
  /** What he says to you. */
  says: Line;
  /** The words that give the line away. */
  hint: string[];
  /** What to do, while the line itself is still hidden. */
  task: Meaning;
  /** The line to say. */
  reply: Line;
  /** What you got done. */
  done: Meaning;
  /** Why it isn't over yet, and what he says to that. */
  missed: Partial<Record<Miss, { title: Meaning; answer: Line }>>;
  // "en" is a note for the judge here, wider than a translation, so other ways of saying it count too.
  replies: (Reply & { intent: Outcome })[];
};
