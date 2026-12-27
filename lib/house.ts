// Everything written by hand for talking to your house help. The lines are in content/house.json, which is also what
// their saved audio is made from. Have a native speaker check any change.

import lines from "../content/house.json" with { type: "json" };
import { meaningOf, text } from "./explain.ts";
import type { Setting } from "./judge.ts";
import { lineFrom, type Order } from "./order.ts";

const line = lineFrom(lines, "house");

const UNCLEAR = { title: text("no-catch-her"), answer: line("unclear") };
const ENGLISH = { title: text("not-kannada"), answer: line("english") };

/** The rounds, in the order they're played. */
export const CHORES = {
  clean: {
    says: line("start"),
    hint: ["gudisi", "oresi"],
    task: meaningOf("tasks", "clean"),
    reply: line("reply-clean"),
    done: text("will-clean"),
    missed: { other: { title: text("ask-clean"), answer: line("what") }, unclear: UNCLEAR, english: ENGLISH },
    replies: [
      { id: "sweep-mop", intent: "right", kn: "ಮನೆ ಗುಡಿಸಿ, ಒರೆಸಿ.", latin: "Mane gudisi, oresi.", en: "asks her to sweep or mop. Either one alone counts too" },
      { id: "clean-up", intent: "right", kn: "ಮನೆ ಕ್ಲೀನ್ ಮಾಡಿ.", latin: "Mane clean maadi.", en: "asks her to clean the house" },
      { id: "dishes", intent: "other", kn: "ಪಾತ್ರೆ ತೊಳೀರಿ.", latin: "Paatre toliri.", en: "asks for some other work, like the dishes, the clothes or cooking" },
    ],
  },
  time: {
    says: line("when"),
    hint: ["entu", "gantege"],
    task: meaningOf("tasks", "time"),
    reply: line("reply-time"),
    done: text("knows-when"),
    missed: { other: { title: text("tell-time"), answer: line("when-again") }, unclear: UNCLEAR, english: ENGLISH },
    replies: [
      { id: "at-eight", intent: "right", kn: "ಎಂಟು ಗಂಟೆಗೆ ಬನ್ನಿ.", latin: "Entu gantege banni.", en: "tells her what time to come. Any clock time counts, even without saying come" },
      { id: "morning", intent: "right", kn: "ಬೆಳಿಗ್ಗೆ ಎಂಟು ಗಂಟೆಗೆ ಬನ್ನಿ.", latin: "Beligge entu gantege banni.", en: "tells her what time to come in the morning" },
      { id: "no-time", intent: "other", kn: "ನಾಳೆ ಬನ್ನಿ.", latin: "Naale banni.", en: "tells her to come, but not at what time" },
      { id: "not-coming", intent: "other", kn: "ನಾಳೆ ಬರಬೇಡಿ.", latin: "Naale barabedi.", en: "tells her not to come" },
    ],
  },
  dayoff: {
    says: line("leave"),
    hint: ["paravaagilla", "togolli"],
    task: meaningOf("tasks", "dayoff"),
    reply: line("reply-dayoff"),
    done: text("has-day-off"),
    missed: { other: { title: text("give-day-off"), answer: line("please") }, unclear: UNCLEAR, english: ENGLISH },
    replies: [
      { id: "no-problem", intent: "right", kn: "ಪರವಾಗಿಲ್ಲ, ರಜಾ ತಗೊಳ್ಳಿ.", latin: "Paravaagilla, raja togolli.", en: "says it's fine, or tells her to take the day off. Either one alone counts too" },
      { id: "okay", intent: "right", kn: "ಆಯ್ತು, ತಗೊಳ್ಳಿ.", latin: "Aaytu, togolli.", en: "agrees that she can have the day off" },
      { id: "refuses", intent: "other", kn: "ರಜಾ ಇಲ್ಲ, ಬನ್ನಿ.", latin: "Raja illa, banni.", en: "says no to the day off, or tells her to come that day" },
    ],
  },
} satisfies Record<string, Order>;

export const CHORE_IDS = Object.keys(CHORES) as (keyof typeof CHORES)[];
export const TOMORROW = line("bye");

export const AT_HOME: Setting = {
  role: "You are Lakshmi, a house helper in Bengaluru. Someone who is new to Kannada is telling you what to do at their home, when to come, and whether you can have a day off.",
  now: "",
  listener: "a house helper",
};
