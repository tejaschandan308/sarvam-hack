// Everything written by hand for the fruit seller: pick one, say how many, ask the price, bring it down and pay.
// The lines are in content/fruit.json. Have a native speaker check any change.

import lines from "../content/fruit.json" with { type: "json" };
import { LESS, priceOf, type Deal, type Fruit } from "./deal.ts";
import { meaningOf, text } from "./explain.ts";
import type { Setting } from "./judge.ts";
import { lineFrom, paying, type Order, type OrderReply } from "./order.ts";

const line = lineFrom(lines, "fruit");

const UNCLEAR = { title: text("no-catch"), answer: line("unclear") };
const ENGLISH = { title: text("not-kannada"), answer: line("english") };

export const FRUIT_IDS = ["pick", "count", "price", "less", "settle"] as const;
export type FruitId = (typeof FRUIT_IDS)[number];

const APPLE: OrderReply = { id: "apple", intent: "right", kn: "ಸೇಬು ಕೊಡಿ.", latin: "Sebu kodi.", en: "asks for apples, however many. Just naming them counts too", gives: { item: "apple" }, mark: /\bsebu|\bseb\b|aple/ };
const ORANGE: OrderReply = { id: "orange", intent: "right", kn: "ಕಿತ್ತಳೆ ಕೊಡಿ.", latin: "Kittale kodi.", en: "asks for oranges, however many. Just naming them counts too", gives: { item: "orange" }, mark: /\bkit[aiu]?l|orange/ };
const NOT_HERE: OrderReply = { id: "something-else", intent: "other", kn: "ಮಾವಿನಹಣ್ಣು ಕೊಡಿ.", latin: "Maavinahannu kodi.", en: "asks for something he isn't selling, or doesn't say which fruit" };

const ONE: OrderReply = { id: "one", intent: "right", kn: "ಒಂದು ಕೊಡಿ.", latin: "Ondu kodi.", en: "asks for one, or says one is enough", gives: { quantity: 1 }, mark: /\bond|\bone\b|\b1\b/ };
const TWO: OrderReply = { id: "two", intent: "right", kn: "ಎರಡು ಕೊಡಿ.", latin: "Eradu kodi.", en: "asks for two", gives: { quantity: 2 }, mark: /\by?erad|\btvo\b|\b2\b/ };
const THREE: OrderReply = { id: "three", intent: "right", kn: "ಮೂರು ಕೊಡಿ.", latin: "Mooru kodi.", en: "asks for three", gives: { quantity: 3 }, mark: /\bmuru?\b|\btri\b|\b3\b/ };

/** What he'll take. He never goes lower than this. */
const lowest = (deal: Deal) => deal.asked! - LESS;

export function fruitOrder(id: FruitId, deal: Deal): Order {
  if (id === "pick") {
    const isOut = deal.twist === "stock";
    return {
      says: line(isOut ? "start-stock" : "start"),
      // He names the fruit himself, so only the other word gives it away.
      hint: ["kodi"],
      task: meaningOf("tasks", isOut ? "pick-stock" : "pick"),
      reply: line(isOut ? "reply-orange" : "reply-apple"),
      done: text("picking-out"),
      missed: { other: { title: text(isOut ? "ask-orange" : "name-fruit"), answer: line(isOut ? "sold-out" : "what") }, unclear: UNCLEAR, english: ENGLISH },
      replies: isOut
        ? [ORANGE, { id: "yes", intent: "right", kn: "ಸರಿ, ಕೊಡಿ.", latin: "Sari, kodi.", en: "agrees to take the oranges he offered", gives: ORANGE.gives }, { ...APPLE, intent: "other", gives: undefined }, NOT_HERE]
        : [APPLE, ORANGE, NOT_HERE],
      // Both fruits are always on the cards, so there's something to pick.
      others: [isOut ? "sebu" : "kittale"],
      ways: isOut ? [] : [{ words: ["kittale", "kodi"], reply: "orange" }],
    };
  }
  if (id === "count") {
    const isFew = deal.twist === "few";
    return {
      says: line(isFew ? "how-many-few" : "how-many"),
      hint: ["kodi"],
      task: meaningOf("tasks", isFew ? "count-few" : "count"),
      reply: line(isFew ? "reply-two" : "reply-three"),
      done: text("in-the-tray"),
      missed: { other: { title: text(isFew ? "only-two" : "say-how-many"), answer: line(isFew ? "only-two" : "how-many-again") }, unclear: UNCLEAR, english: ENGLISH },
      replies: [
        ...(isFew
          ? [TWO, ONE, { id: "all", intent: "right" as const, kn: "ಎಲ್ಲಾ ಕೊಡಿ.", latin: "Ella kodi.", en: "asks for all of them, or for whatever he has", gives: TWO.gives }, { ...THREE, intent: "other" as const, gives: undefined }]
          : [THREE, TWO, ONE]),
        { id: "no-number", intent: "other", kn: "ಕೊಡಿ.", latin: "Kodi.", en: "doesn't say how many, wants more than three, or asks the price" },
      ],
      others: [isFew ? "mooru" : "eradu"],
      ways: isFew ? [] : [{ words: ["eradu", "kodi"], reply: "two" }],
    };
  }
  if (id === "price") {
    return {
      says: line(`here-${deal.item as Fruit}-${deal.quantity}`),
      hint: ["eshtu", "aagutte"],
      task: meaningOf("tasks", "price"),
      reply: line("reply-price"),
      done: text("naming-price"),
      missed: { other: { title: text("ask-how-much"), answer: line("unpaid") }, unclear: UNCLEAR, english: ENGLISH },
      replies: [
        { id: "how-much", intent: "right", kn: "ಎಷ್ಟು ಆಗುತ್ತೆ?", latin: "Eshtu aagutte?", en: "asks how much it is or what it comes to" },
        { id: "came-to", intent: "right", kn: "ಎಷ್ಟಾಯ್ತು?", latin: "Eshtaaytu?", en: "asks how much it came to" },
        { id: "short", intent: "right", kn: "ಎಷ್ಟು?", latin: "Eshtu?", en: "asks how much" },
      ],
    };
  }
  if (id === "less") {
    return {
      says: line("costs", deal.price),
      hint: ["swalpa", "kadime"],
      task: meaningOf("tasks", "less"),
      reply: line("reply-less"),
      done: text("price-down", { before: `₹${deal.asked}`, fare: `₹${lowest(deal)}` }),
      missed: { other: { title: text("ask-less"), answer: line("costs", deal.price) }, unclear: UNCLEAR, english: ENGLISH },
      replies: [
        { id: "less", intent: "right", kn: "ಸ್ವಲ್ಪ ಕಡಿಮೆ ಮಾಡಿ.", latin: "Swalpa kadime maadi.", en: "asks him to bring the price down a little" },
        { id: "too-much", intent: "right", kn: "ತುಂಬಾ ಜಾಸ್ತಿ ಆಯ್ತು!", latin: "Tumba jaasti aaytu!", en: "says it's too much or too expensive" },
        { id: "offer", intent: "right", kn: "ಐವತ್ತು ರೂಪಾಯಿ ಕೊಡ್ತೀನಿ.", latin: "Aivattu rupaayi kodteeni.", en: "offers less, whatever the amount" },
        { id: "accepts", intent: "other", kn: "ಸರಿ, ತಗೊಳ್ಳಿ.", latin: "Sari, togolli.", en: "agrees to the price, or pays it" },
      ],
      below: deal.asked!,
    };
  }
  return {
    says: line("okay", deal.price),
    hint: ["togolli"],
    task: meaningOf("tasks", "settle"),
    reply: line("reply-pay", deal.price),
    done: text("you-paid", { fare: `₹${deal.price}` }),
    missed: { other: { title: text("check-amount"), answer: line("pay-again", deal.price) }, unclear: UNCLEAR, english: ENGLISH },
    replies: paying(line("reply-pay", deal.price)),
    amount: deal.price!,
  };
}

/** What an answer changes, once it's right. */
export function afterFruit(id: FruitId, deal: Deal): Deal {
  if (id === "count") {
    const asked = priceOf(deal.item as Fruit, deal.quantity!, deal.twist);
    return { ...deal, asked, price: asked };
  }
  // Whatever they say or offer, he comes down once, to the same price.
  if (id === "less") return { ...deal, price: lowest(deal) };
  return id === "settle" ? { ...deal, paid: deal.price } : deal;
}

export const FRUIT_BYE = line("bye");

export const AT_THE_FRUIT_STALL: Setting = {
  role: "You sell fruit from a stall in Bengaluru: apples and oranges, by the piece. A customer who is new to Kannada is buying some from you, and may bargain.",
  now: "",
  listener: "a fruit seller",
};
