// One round of a conversation with set rounds, like the coffee stall, your house help or the fruit seller.

import type { Reply } from "./beat.ts";
import type { Deal } from "./deal.ts";
import { meaningOf, type Meaning } from "./explain.ts";
import { fillFare, type Line } from "./scene.ts";

/** Finds a line by its id, in one of the files in content that saved audio is made from. */
export const lineFrom = (lines: { id: string; text: string; roman: string }[], scene: string) => (id: string, fare?: number | null): Line => {
  const { text: kannada, roman } = lines.find((each) => each.id === `${scene}/${id}`)!;
  const line = { kannada, roman, meaning: meaningOf("lines", `${scene}/${id}`) };
  return fare ? fillFare(line, fare) : line;
};

/** Only "right" ends the round. none and more are about sugar, and costly is more than they have. */
export type Outcome = "right" | "none" | "more" | "costly" | "other" | "unclear" | "english";
type Miss = Exclude<Outcome, "right">;

export type OrderReply = Reply & {
  intent: Outcome;
  /** What it settles, such as which fruit. */
  gives?: Partial<Deal>;
  /**
   * For replies that only differ in one word, like one kilo and two. When what they said has it, it's this one, even
   * if the judge took it for another. It's compared with soundsOf(), so "ee" is "i" and double letters are single.
   */
  mark?: RegExp;
};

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
  /**
   * The first is the line to say. "en" is a note for the judge here, wider than a translation, so other ways of
   * saying it count too.
   */
  replies: OrderReply[];
  /** What has to be paid now. Naming another amount isn't right, however it's said. */
  amount?: number;
  /** An offer has to be under this, or it isn't bargaining. */
  below?: number;
  /** Words worth having on the cards as well, by id. Otherwise they come from what he just said. */
  others?: string[];
  /** Other sentences the cards can make that are just as good, by word ids, and which reply each one is. */
  ways?: { words: string[]; reply: string }[];
  /** Words he has just shown them in another form, like balakkaa for balakke, so they aren't new. */
  teaches?: string[];
};

/** Handing over the money, anywhere. The amount is checked on its own. */
export const paying = ({ kannada, roman }: Line): OrderReply[] => [
  { id: "pay", intent: "right", kn: kannada, latin: roman, en: "gives him the money, or tells him to take it. Naming the amount alone counts too" },
  { id: "here", intent: "right", kn: "ಸರಿ, ತಗೊಳ್ಳಿ.", latin: "Sari, togolli.", en: "agrees and hands it over" },
  { id: "refuses", intent: "other", kn: "ಬೇಡ, ತುಂಬಾ ಜಾಸ್ತಿ.", latin: "Beda, tumba jaasti.", en: "says no, or bargains again" },
];
