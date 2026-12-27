// Everything written by hand for the fruit seller: pick one, say how much, ask the price, bring it down and pay.
// The lines are in content/fruit.json. Have a native speaker check any change.

import lines from "../content/fruit.json" with { type: "json" };
import { FRUITS, KILOS, LESS, priceOf, type Deal, type Fruit } from "./deal.ts";
import { meaningOf, text } from "./explain.ts";
import type { Setting } from "./judge.ts";
import { lineFrom, paying, type Order, type OrderReply } from "./order.ts";

const line = lineFrom(lines, "fruit");

const UNCLEAR = { title: text("no-catch"), answer: line("unclear") };
const ENGLISH = { title: text("not-kannada"), answer: line("english") };

export const FRUIT_IDS = ["pick", "weight", "price", "less", "settle"] as const;
export type FruitId = (typeof FRUIT_IDS)[number];

const WORD = { banana: "baalehannu", orange: "kittale", apple: "sebu" } as const;
const NAMED: Record<Fruit, OrderReply> = {
  banana: { id: "banana", intent: "right", kn: "ಬಾಳೆಹಣ್ಣು ಕೊಡಿ.", latin: "Baalehannu kodi.", en: "asks for bananas, however many. Just naming them counts too", gives: { item: "banana" }, mark: /\bba[l]?e ?h?an|banana/ },
  orange: { id: "orange", intent: "right", kn: "ಕಿತ್ತಳೆ ಕೊಡಿ.", latin: "Kittale kodi.", en: "asks for oranges, however many. Just naming them counts too", gives: { item: "orange" }, mark: /\bkit[aiu]?l|orange/ },
  apple: { id: "apple", intent: "right", kn: "ಸೇಬು ಕೊಡಿ.", latin: "Sebu kodi.", en: "asks for apples, however many. Just naming them counts too", gives: { item: "apple" }, mark: /\bsebu|\bseb\b|aple/ },
};

const KILO: Record<(typeof KILOS)[number], OrderReply & { here: string }> = {
  0.5: { id: "half", intent: "right", kn: "ಅರ್ಧ ಕಿಲೋ ಕೊಡಿ.", latin: "Ardha kilo kodi.", en: "asks for half a kilo", gives: { quantity: 0.5 }, mark: /\bard|half|500/, here: "here-half" },
  1: { id: "one", intent: "right", kn: "ಒಂದು ಕಿಲೋ ಕೊಡಿ.", latin: "Ondu kilo kodi.", en: "asks for one kilo, or says one is enough", gives: { quantity: 1 }, mark: /\bond|\bone\b|\b1\b/, here: "here-one" },
  2: { id: "two", intent: "right", kn: "ಎರಡು ಕಿಲೋ ಕೊಡಿ.", latin: "Eradu kilo kodi.", en: "asks for two kilos", gives: { quantity: 2 }, mark: /\by?erad|\btvo\b|\b2\b/, here: "here-two" },
};

/** What he'll take. He never goes lower than this. */
const lowest = (deal: Deal) => deal.asked! - LESS;

export function fruitOrder(id: FruitId, deal: Deal): Order {
  if (id === "pick") {
    const isOut = deal.twist === "stock";
    const [first, ...rest] = isOut ? (["orange", "apple", "banana"] as const) : FRUITS;
    const inStock = isOut ? rest.filter((fruit) => fruit !== "banana") : rest;
    return {
      says: line(isOut ? "start-stock" : "start"),
      // He names the fruit himself, so only the other word gives it away.
      hint: ["kodi"],
      task: meaningOf("tasks", isOut ? "pick-stock" : "pick"),
      reply: line(isOut ? "reply-orange" : "reply-banana"),
      done: text("picking-out"),
      missed: { other: { title: text("name-fruit"), answer: line(isOut ? "sold-out" : "what") }, unclear: UNCLEAR, english: ENGLISH },
      replies: [NAMED[first], ...inStock.map((fruit) => NAMED[fruit]), ...(isOut ? [{ ...NAMED.banana, intent: "other" as const, gives: undefined }] : []),
        { id: "something-else", intent: "other", kn: "ಮಾವಿನಹಣ್ಣು ಕೊಡಿ.", latin: "Maavinahannu kodi.", en: "asks for something he isn't selling, or doesn't say which fruit" }],
      others: rest.map((fruit) => WORD[fruit]),
      ways: inStock.map((fruit) => ({ words: [WORD[fruit], "kodi"], reply: fruit })),
    };
  }
  if (id === "weight") {
    const isHalf = deal.twist === "weight";
    const ask = (kilos: number) => priceOf(deal.item as Fruit, kilos, deal.twist);
    const replies = (isHalf ? ([0.5, 1, 2] as const) : ([1, 0.5, 2] as const)).map((kilos): OrderReply => {
      const { here, ...reply } = KILO[kilos];
      // When you were asked to get half a kilo, any other amount is wrong.
      if (isHalf && kilos !== 0.5) return { ...reply, intent: "other", gives: undefined };
      return deal.budget !== null && ask(kilos) > deal.budget ? { ...reply, intent: "costly", gives: undefined } : reply;
    });
    const isFine = (at: number) => replies[at].intent === "right";
    return {
      says: line("how-much"),
      hint: ["kodi"],
      task: meaningOf("tasks", isHalf ? "weight-half" : "weight"),
      reply: line(isHalf ? "reply-half" : "reply-one"),
      done: text("weighing"),
      missed: {
        costly: { title: text("too-much-money", { fare: `₹${deal.budget}` }), answer: line("how-much-again") },
        other: { title: text(isHalf ? "say-half" : "say-how-much"), answer: line("how-much-again") },
        unclear: UNCLEAR,
        english: ENGLISH,
      },
      replies: [...replies, { id: "no-amount", intent: "other", kn: "ಕೊಡಿ.", latin: "Kodi.", en: "doesn't say how much, or asks the price" }],
      others: [isHalf ? "ondu" : "ardha"],
      ways: isFine(1) ? [{ words: [isHalf ? "ondu" : "ardha", "kilo", "kodi"], reply: replies[1].id }] : [],
    };
  }
  if (id === "price") {
    return {
      says: line(KILO[deal.quantity as (typeof KILOS)[number]].here),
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
  if (id === "weight") {
    const asked = priceOf(deal.item as Fruit, deal.quantity!, deal.twist);
    return { ...deal, asked, price: asked };
  }
  // Whatever they say or offer, he comes down once, to the same price.
  if (id === "less") return { ...deal, price: lowest(deal) };
  return id === "settle" ? { ...deal, paid: deal.price } : deal;
}

export const FRUIT_BYE = line("bye");

export const AT_THE_FRUIT_STALL: Setting = {
  role: "You sell fruit from a stall in Bengaluru: bananas, oranges and apples. A customer who is new to Kannada is buying some from you, and may bargain.",
  now: "",
  listener: "a fruit seller",
};
