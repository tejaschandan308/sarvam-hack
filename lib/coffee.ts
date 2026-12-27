// Everything written by hand for the coffee stall. The lines are in content/coffee.json, which is
// also what their saved audio is made from. Have a native speaker check any change.

import lines from "../content/coffee.json" with { type: "json" };
import { meaningOf, text } from "./explain.ts";
import type { Setting } from "./judge.ts";
import { lineFrom, type Order } from "./order.ts";

const line = lineFrom(lines, "coffee");

const UNCLEAR = { title: text("no-catch"), answer: line("unclear") };
const ENGLISH = { title: text("not-kannada"), answer: line("english") };

/** The rounds, in the order they're played. */
export const ORDERS = {
  coffee: {
    says: line("welcome"),
    hint: ["kodi"],
    task: meaningOf("tasks", "coffee"),
    reply: line("reply-order"),
    done: text("coffee-coming"),
    missed: { other: { title: text("ask-for-coffee"), answer: line("famous") }, unclear: UNCLEAR, english: ENGLISH },
    replies: [
      { id: "order", intent: "right", kn: "ಒಂದು ಕಾಫಿ ಕೊಡಿ.", latin: "Ondu coffee kodi.", en: "orders coffee, however many. Just saying coffee, or one coffee, counts too. Not tea or food, and not asking the price" },
      { id: "want", intent: "right", kn: "ನನಗೆ ಕಾಫಿ ಬೇಕು.", latin: "Nanage coffee beku.", en: "wants a coffee" },
    ],
  },
  sugar: {
    says: line("ask"),
    // He asks about the sugar himself, so that word is never a hint.
    hint: ["swalpa", "kadime"],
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
    hint: ["eshtaaytu"],
    task: meaningOf("tasks", "pay"),
    reply: line("reply-pay"),
    done: text("wants-to-pay"),
    missed: { other: { title: text("ask-how-much"), answer: line("unpaid") }, unclear: UNCLEAR, english: ENGLISH },
    replies: [
      { id: "how-much", intent: "right", kn: "ಎಷ್ಟಾಯ್ತು?", latin: "Eshtaaytu?", en: "asks how much it is, what they owe, or for the bill. Not ordering something else" },
      { id: "short", intent: "right", kn: "ಎಷ್ಟು?", latin: "Eshtu?", en: "asks how much" },
      { id: "to-give", intent: "right", kn: "ಎಷ್ಟು ಕೊಡ್ಬೇಕು?", latin: "Eshtu kodbeku?", en: "asks how much to give" },
    ],
  },
} satisfies Record<string, Order>;

export const ORDER_IDS = Object.keys(ORDERS) as (keyof typeof ORDERS)[];

export const GOODBYE = line("bye");

export const SETTING: Setting = {
  role: "You run a small coffee stall in Bengaluru. A customer who is new to Kannada is ordering a filter coffee.",
  now: "",
  listener: "a coffee seller",
};
