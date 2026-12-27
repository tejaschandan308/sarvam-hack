// Everything written by hand for the grocery shop: milk, rice, whether you want a bag, and paying.
// The lines are in content/shop.json. Have a native speaker check any change.

import lines from "../content/shop.json" with { type: "json" };
import { GROCERIES, type Deal } from "./deal.ts";
import { meaningOf, text } from "./explain.ts";
import type { Setting } from "./judge.ts";
import { lineFrom, paying, type Order, type OrderReply } from "./order.ts";

const line = lineFrom(lines, "shop");

const UNCLEAR = { title: text("no-catch"), answer: line("unclear") };
const ENGLISH = { title: text("not-kannada"), answer: line("english") };

export const SHOP_IDS = ["milk", "rice", "bag", "total"] as const;
export type ShopId = (typeof SHOP_IDS)[number];

const MILK: OrderReply = { id: "milk", intent: "right", kn: "ಒಂದು ಪ್ಯಾಕೆಟ್ ಹಾಲು ಕೊಡಿ.", latin: "Ondu packet haalu kodi.", en: "asks for milk, however much. Just saying milk counts too", gives: { item: "milk", quantity: 1 }, mark: /\bhal|milk/ };
const CURD: OrderReply = { id: "curd", intent: "right", kn: "ಒಂದು ಪ್ಯಾಕೆಟ್ ಮೊಸರು ಕೊಡಿ.", latin: "Ondu packet mosaru kodi.", en: "asks for curd, or says yes to it", gives: { item: "curd", quantity: 1 }, mark: /\bmosar|kurd/ };

export function shopOrder(id: ShopId, deal: Deal): Order {
  if (id === "milk") {
    const isOut = deal.twist === "stock";
    return {
      says: line(isOut ? "start-stock" : "start"),
      hint: isOut ? ["ondu", "kodi"] : ["haalu", "kodi"],
      task: meaningOf("tasks", isOut ? "milk-stock" : "milk"),
      reply: line(isOut ? "reply-curd" : "reply-milk"),
      done: text("getting-it"),
      missed: { other: { title: text(isOut ? "ask-curd" : "ask-milk"), answer: line(isOut ? "no-milk" : "what") }, unclear: UNCLEAR, english: ENGLISH },
      replies: isOut
        ? [CURD, { id: "yes", intent: "right", kn: "ಸರಿ, ಕೊಡಿ.", latin: "Sari, kodi.", en: "agrees to take the curd she offered", gives: CURD.gives }, { ...MILK, intent: "other", gives: undefined }]
        : [MILK, { id: "something-else", intent: "other", kn: "ಅಕ್ಕಿ ಕೊಡಿ.", latin: "Akki kodi.", en: "asks for something that isn't milk" }],
    };
  }
  if (id === "rice") {
    return {
      says: line("else"),
      hint: ["akki", "kodi"],
      task: meaningOf("tasks", "rice"),
      reply: line("reply-rice"),
      done: text("getting-it"),
      missed: { other: { title: text("ask-rice"), answer: line("what") }, unclear: UNCLEAR, english: ENGLISH },
      replies: [
        { id: "rice", intent: "right", kn: "ಒಂದು ಕಿಲೋ ಅಕ್ಕಿ ಕೊಡಿ.", latin: "Ondu kilo akki kodi.", en: "asks for rice, however much. Just saying rice counts too", gives: { item: "rice", quantity: 1 } },
        { id: "something-else", intent: "other", kn: "ಹಾಲು ಕೊಡಿ.", latin: "Haalu kodi.", en: "asks for something that isn't rice, or says that's all" },
      ],
    };
  }
  if (id === "bag") {
    const isBare = deal.twist === "bag";
    const no: OrderReply[] = [
      { id: "no", intent: isBare ? "other" : "right", kn: "ಬೇಡ, ಚೀಲ ಇದೆ.", latin: "Beda, cheela ide.", en: "says no, or that they don't need one" },
      { id: "have", intent: isBare ? "other" : "right", kn: "ಚೀಲ ಇದೆ.", latin: "Cheela ide.", en: "says they have a bag already" },
    ];
    const yes: OrderReply[] = [
      { id: "yes", intent: isBare ? "right" : "other", kn: "ಬೇಕು, ಒಂದು ಕೊಡಿ.", latin: "Beku, ondu kodi.", en: "says yes, or asks for a bag" },
      { id: "okay", intent: isBare ? "right" : "other", kn: "ಹೌದು, ಕೊಡಿ.", latin: "Haudu, kodi.", en: "says yes, give me one" },
    ];
    return {
      says: line("bag"),
      hint: isBare ? ["beku"] : ["beda", "cheela"],
      task: meaningOf("tasks", isBare ? "bag-yes" : "bag"),
      reply: line(isBare ? "reply-bag" : "reply-no-bag"),
      done: text(isBare ? "bag-coming" : "no-bag"),
      missed: { other: { title: text(isBare ? "say-yes-bag" : "say-no-bag"), answer: line("bag-again") }, unclear: UNCLEAR, english: ENGLISH },
      replies: isBare ? [...yes, ...no] : [...no, ...yes],
    };
  }
  const isCash = deal.twist === "cash";
  const cash = paying(line("reply-pay", deal.price));
  return {
    // With only one thing there's nothing to add up.
    says: deal.budget !== null ? line("pay-again", deal.price) : line(isCash ? "total-cash" : "total", deal.price),
    hint: [isCash ? "togolli" : "maadla"],
    task: meaningOf("tasks", isCash ? "settle" : "total"),
    reply: isCash ? line("reply-pay", deal.price) : line("reply-upi"),
    done: isCash ? text("you-paid", { fare: `₹${deal.price}` }) : text("upi-fine"),
    missed: { other: { title: text(isCash ? "check-amount" : "ask-upi"), answer: line("pay-again", deal.price) }, unclear: UNCLEAR, english: ENGLISH },
    replies: isCash
      ? [...cash, { id: "upi", intent: "other", kn: "ಯುಪಿಐ ಮಾಡ್ಲಾ?", latin: "UPI maadla?", en: "asks to pay by phone, which she can't take" }]
      : [
          { id: "upi", intent: "right", kn: "ಯುಪಿಐ ಮಾಡ್ಲಾ?", latin: "UPI maadla?", en: "asks to pay by phone, UPI, PhonePe, Google Pay or by scanning, or says they will" },
          { id: "has-upi", intent: "right", kn: "ಯುಪಿಐ ಇದೆಯಾ?", latin: "UPI ideyaa?", en: "asks if she takes UPI or has a code to scan" },
          // Cash is fine too, and it's something they can already say.
          ...cash,
        ],
    amount: deal.price!,
  };
}

/** What an answer changes, once it's right. */
export function afterShop(id: ShopId, deal: Deal): Deal {
  const owed = deal.price ?? 0;
  const plus = (more: number): Deal => ({ ...deal, asked: owed + more, price: owed + more });
  if (id === "milk") return plus(GROCERIES.packet);
  if (id === "rice") return plus(GROCERIES.rice);
  if (id === "bag") return deal.twist === "bag" ? plus(GROCERIES.bag) : deal;
  return { ...deal, paid: deal.price };
}

export const SHOP_BYE = line("bye");

export const AT_THE_SHOP: Setting = {
  role: "You run a small grocery shop in Bengaluru. A customer who is new to Kannada is buying a few things from you.",
  now: "",
  listener: "a shopkeeper",
};
