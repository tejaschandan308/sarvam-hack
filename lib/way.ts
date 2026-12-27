// Everything written by hand for guiding Manju to your door. The lines are in content/way.json, which is also what
// their saved audio is made from. Have a native speaker check any change.

import lines from "../content/way.json" with { type: "json" };
import { meaningOf, text } from "./explain.ts";
import type { Setting } from "./judge.ts";
import { lineFrom, type Order } from "./order.ts";

const line = lineFrom(lines, "way");

const UNCLEAR = { title: text("no-catch"), answer: line("unclear") };
const ENGLISH = { title: text("not-kannada"), answer: line("english") };

/** The rounds, in the order they're played. */
export const TURNS = {
  straight: {
    says: line("start"),
    hint: ["seeda", "hogi"],
    task: meaningOf("tasks", "straight"),
    reply: line("reply-straight"),
    done: text("going-straight"),
    missed: { other: { title: text("tell-straight"), answer: line("lost") }, unclear: UNCLEAR, english: ENGLISH },
    replies: [
      { id: "straight", intent: "right", kn: "ಸೀದಾ ಹೋಗಿ.", latin: "Seeda hogi.", en: "tells him to go straight on. Not left or right" },
      { id: "formal", intent: "right", kn: "ನೇರವಾಗಿ ಹೋಗಿ.", latin: "Neravaagi hogi.", en: "tells him to go straight" },
      { id: "english-word", intent: "right", kn: "ಸ್ಟ್ರೇಟ್ ಹೋಗಿ.", latin: "Straight hogi.", en: "tells him to go straight, with the English word" },
      { id: "goes-left", intent: "other", kn: "ಎಡಕ್ಕೆ ತಿರುಗಿ.", latin: "Edakke tirugi.", en: "tells him to turn left, which is the wrong way" },
      { id: "goes-right", intent: "other", kn: "ಬಲಕ್ಕೆ ತಿರುಗಿ.", latin: "Balakke tirugi.", en: "tells him to turn right, which is the wrong way" },
    ],
  },
  left: {
    says: line("turn"),
    hint: ["edakke", "tirugi"],
    task: meaningOf("tasks", "left"),
    reply: line("reply-left"),
    done: text("turning-left"),
    missed: { other: { title: text("tell-left"), answer: line("lost") }, unclear: UNCLEAR, english: ENGLISH },
    replies: [
      { id: "left", intent: "right", kn: "ಎಡಕ್ಕೆ ತಿರುಗಿ.", latin: "Edakke tirugi.", en: "tells him to turn left. Just saying to the left counts too. Not right, and not straight" },
      { id: "take", intent: "right", kn: "ಲೆಫ್ಟ್ ತಗೊಳ್ಳಿ.", latin: "Left togolli.", en: "tells him to take a left, with the English word" },
      { id: "right-turn", intent: "other", kn: "ಬಲಕ್ಕೆ ತಿರುಗಿ.", latin: "Balakke tirugi.", en: "tells him to turn right, which is the wrong way" },
      { id: "goes-on", intent: "other", kn: "ಸೀದಾ ಹೋಗಿ.", latin: "Seeda hogi.", en: "tells him to go straight on, which is the wrong way" },
    ],
  },
  stop: {
    says: line("where"),
    hint: ["illi", "nillisi"],
    task: meaningOf("tasks", "stop"),
    reply: line("reply-stop"),
    done: text("stopping-here"),
    missed: { other: { title: text("tell-stop"), answer: line("where-again") }, unclear: UNCLEAR, english: ENGLISH },
    replies: [
      { id: "stop", intent: "right", kn: "ಇಲ್ಲಿ ನಿಲ್ಲಿಸಿ.", latin: "Illi nillisi.", en: "tells him to stop here. Just saying here, or right here, counts too" },
      { id: "short", intent: "right", kn: "ಇಲ್ಲೇ ನಿಲ್ಸಿ.", latin: "Ille nilsi.", en: "tells him to stop right here" },
      { id: "further", intent: "other", kn: "ಸ್ವಲ್ಪ ಮುಂದೆ ಹೋಗಿ.", latin: "Swalpa munde hogi.", en: "tells him to keep going or to turn, not to stop here" },
    ],
  },
} satisfies Record<string, Order>;

export const TURN_IDS = Object.keys(TURNS) as (keyof typeof TURNS)[];
export const SEE_YOU = line("bye");

export const ON_THE_WAY: Setting = {
  role: "You drive an auto in Bengaluru. A passenger who is new to Kannada is telling you the way to their home.",
  now: "",
  listener: "an auto driver",
};
