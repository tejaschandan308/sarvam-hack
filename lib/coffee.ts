// Everything written by hand for the coffee stall. The lines are in content/coffee.json, which is
// also what their saved audio is made from. Have a native speaker check any change.

import lines from "../content/coffee.json" with { type: "json" };
import type { Beat, Reply } from "./beat.ts";
import type { Setting, Verdict } from "./judge.ts";
import type { Line } from "./scene.ts";

function line(id: string): Line {
  const { text, roman, english } = lines.find((each) => each.id === `coffee/${id}`)!;
  return { kannada: text, roman, english };
}

export const QUESTION = line("ask");
/** What the player is there to say. It reuses "swalpa kadime" from bargaining with Manju. */
export const LESS_SUGAR = line("reply-less");
/** The first hint: enough words to be understood, so it helps even if they remember nothing. */
export const HINT_WORDS = [
  { roman: "sakkare", english: "sugar" },
  { roman: "swalpa", english: "a little" },
  { roman: "kadime", english: "less" },
];

/** How each reply turns out, and what the seller says to it. Only "less" gets you the coffee. */
export const ANSWERS = {
  less: line("less"),
  none: line("none"),
  more: line("more"),
  other: line("other"),
  unclear: line("unclear"),
  english: line("english"),
};
export type Outcome = keyof typeof ANSWERS;

export const SETTING: Setting = {
  role: "You run a small coffee stall in Bengaluru. A customer who is new to Kannada is ordering a filter coffee.",
  now: "",
  listener: "a coffee seller",
};

// "en" is a note for the judge here, wider than a translation, so other ways of asking count too.
export const BEAT: Beat = {
  character: { kn: QUESTION.kannada, latin: QUESTION.roman, en: QUESTION.english },
  replies: [
    { id: "less", intent: "less", kn: LESS_SUGAR.kannada, latin: LESS_SUGAR.roman, en: "wants less sugar, only a little, or half a spoon. Just asking to make it a little less counts too" },
    { id: "kammi", intent: "less", kn: "ಸಕ್ಕರೆ ಕಮ್ಮಿ ಮಾಡಿ.", latin: "Sakkare kammi maadi.", en: "wants less sugar" },
    { id: "not-much", intent: "less", kn: "ಜಾಸ್ತಿ ಸಕ್ಕರೆ ಬೇಡ.", latin: "Jaasti sakkare beda.", en: "doesn't want much sugar" },
    { id: "none", intent: "none", kn: "ಸಕ್ಕರೆ ಬೇಡ.", latin: "Sakkare beda.", en: "wants no sugar at all" },
    { id: "more", intent: "more", kn: "ಸಕ್ಕರೆ ಜಾಸ್ತಿ ಹಾಕಿ.", latin: "Sakkare jaasti haaki.", en: "wants more sugar than usual. Not when they only say to add sugar" },
  ] satisfies (Reply & { intent: Outcome })[],
  reactionHints: [],
};

export function outcomeOf(verdict: Verdict): Outcome {
  const reply = BEAT.replies.find(({ id }) => id === verdict.matchedReplyId);
  if (reply) return reply.intent as Outcome;
  if (verdict.understood) return "other";
  return verdict.inKannada ? "unclear" : "english";
}
