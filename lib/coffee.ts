// Everything written by hand for the coffee stall. The lines are in content/coffee.json, which is
// also what their saved audio is made from. Have a native speaker check any change.

import lines from "../content/coffee.json" with { type: "json" };
import type { Beat, Reply } from "./beat.ts";
import { meaningOf, text, type Meaning } from "./explain.ts";
import type { Setting, Verdict } from "./judge.ts";
import type { Line } from "./scene.ts";

function line(id: string): Line {
  const { text: kannada, roman } = lines.find((each) => each.id === `coffee/${id}`)!;
  return { kannada, roman, meaning: meaningOf("lines", `coffee/${id}`) };
}

/** Only "right" ends the round. none and more are about sugar. */
export type Outcome = "right" | "none" | "more" | "other" | "unclear" | "english";
type Miss = Exclude<Outcome, "right">;

export type Order = {
  /** What he says to you. */
  says: Line;
  /** Taught first. */
  words: string[];
  /** What to do, while the line itself is still hidden. */
  task: Meaning;
  /** The line to say. */
  reply: Line;
  /** What you got done. */
  done: Meaning;
  /** Why it isn't over yet, and what he says to that. */
  missed: Partial<Record<Miss, { title: Meaning; answer: Line; /** The title already says what to do. */ saysTask?: boolean }>>;
  // "en" is a note for the judge here, wider than a translation, so other ways of saying it count too.
  replies: (Reply & { intent: Outcome })[];
};

const UNCLEAR = { title: text("no-catch"), answer: line("unclear") };
const ENGLISH = { title: text("not-kannada"), answer: line("english") };

/** The first hint for sugar: enough words to be understood, so it helps even if they remember nothing. */
export const HINT_WORDS = ["sakkare", "swalpa", "kadime"];

/** The rounds, in the order they're played. */
export const ORDERS = {
  coffee: {
    says: line("welcome"),
    words: ["beku", "ondu", "kodi"],
    task: meaningOf("tasks", "coffee"),
    reply: line("reply-order"),
    done: text("coffee-coming"),
    missed: { other: { title: text("ask-for-coffee"), answer: line("famous"), saysTask: true }, unclear: UNCLEAR, english: ENGLISH },
    replies: [
      { id: "order", intent: "right", kn: "ಒಂದು ಕಾಫಿ ಕೊಡಿ.", latin: "Ondu coffee kodi.", en: "orders coffee, however many. Just saying coffee, or one coffee, counts too. Not tea or food, and not asking the price" },
      { id: "want", intent: "right", kn: "ನನಗೆ ಕಾಫಿ ಬೇಕು.", latin: "Nanage coffee beku.", en: "wants a coffee" },
    ],
  },
  // It reuses "swalpa kadime" from bargaining with Manju.
  sugar: {
    says: line("ask"),
    words: ["sakkare", "eshtu"],
    task: meaningOf("tasks", "sugar"),
    reply: line("reply-less"),
    done: text("less-sugar"),
    missed: {
      none: { title: text("no-sugar"), answer: line("none") },
      more: { title: text("more-sugar"), answer: line("more") },
      other: { title: text("about-sugar"), answer: line("other") },
      unclear: UNCLEAR,
      english: ENGLISH,
    },
    replies: [
      { id: "less", intent: "right", kn: "ಸಕ್ಕರೆ ಸ್ವಲ್ಪ ಕಡಿಮೆ ಹಾಕಿ.", latin: "Sakkare swalpa kadime haaki.", en: "wants less sugar, only a little, or half a spoon. Just asking to make it a little less counts too" },
      { id: "kammi", intent: "right", kn: "ಸಕ್ಕರೆ ಕಮ್ಮಿ ಮಾಡಿ.", latin: "Sakkare kammi maadi.", en: "wants less sugar" },
      { id: "not-much", intent: "right", kn: "ಜಾಸ್ತಿ ಸಕ್ಕರೆ ಬೇಡ.", latin: "Jaasti sakkare beda.", en: "doesn't want much sugar" },
      { id: "none", intent: "none", kn: "ಸಕ್ಕರೆ ಬೇಡ.", latin: "Sakkare beda.", en: "wants no sugar at all" },
      { id: "more", intent: "more", kn: "ಸಕ್ಕರೆ ಜಾಸ್ತಿ ಹಾಕಿ.", latin: "Sakkare jaasti haaki.", en: "wants more sugar than usual. Not when they only say to add sugar" },
    ],
  },
  pay: {
    says: line("less"),
    words: ["togolli", "eshtaaytu"],
    task: meaningOf("tasks", "pay"),
    reply: line("reply-pay"),
    done: text("wants-to-pay"),
    missed: { other: { title: text("ask-how-much"), answer: line("unpaid"), saysTask: true }, unclear: UNCLEAR, english: ENGLISH },
    replies: [
      { id: "how-much", intent: "right", kn: "ಎಷ್ಟಾಯ್ತು?", latin: "Eshtaaytu?", en: "asks how much it is, what they owe, or for the bill. Not ordering something else" },
      { id: "short", intent: "right", kn: "ಎಷ್ಟು?", latin: "Eshtu?", en: "asks how much" },
      { id: "to-give", intent: "right", kn: "ಎಷ್ಟು ಕೊಡ್ಬೇಕು?", latin: "Eshtu kodbeku?", en: "asks how much to give" },
    ],
  },
} satisfies Record<string, Order>;

export type OrderId = keyof typeof ORDERS;
export const ORDER_IDS = Object.keys(ORDERS) as OrderId[];
export const isOrderId = (value: unknown): value is OrderId => typeof value === "string" && Object.hasOwn(ORDERS, value);
export const orderOf = (id: OrderId): Order => ORDERS[id];

export const GOODBYE = line("bye");

export const SETTING: Setting = {
  role: "You run a small coffee stall in Bengaluru. A customer who is new to Kannada is ordering a filter coffee.",
  now: "",
  listener: "a coffee seller",
};

export function beatOf(id: OrderId): Beat {
  const { says, replies } = orderOf(id);
  return { character: { kn: says.kannada, latin: says.roman, en: says.meaning.en! }, replies, reactionHints: [] };
}

export function outcomeOf(id: OrderId, verdict: Verdict): Outcome {
  const reply = orderOf(id).replies.find((each) => each.id === verdict.matchedReplyId);
  if (reply) return reply.intent;
  if (verdict.understood) return "other";
  return verdict.inKannada ? "unclear" : "english";
}
