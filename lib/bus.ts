// Everything written by hand for the bus: ask if it's the right one, buy a ticket, pay, and ask to be told your stop.
// The lines are in content/bus.json. Have a native speaker check any change.

import lines from "../content/bus.json" with { type: "json" };
import { A_TICKET, type Deal } from "./deal.ts";
import { meaningOf, text } from "./explain.ts";
import type { Setting } from "./judge.ts";
import { lineFrom, paying, type Order, type OrderReply } from "./order.ts";

const line = lineFrom(lines, "bus");

const UNCLEAR = { title: text("no-catch"), answer: line("unclear") };
const ENGLISH = { title: text("not-kannada"), answer: line("english") };

export const BUS_IDS = ["going", "ticket", "fare", "tell"] as const;
export type BusId = (typeof BUS_IDS)[number];

const ONE: OrderReply = { id: "one", intent: "right", kn: "ಒಂದು ಟಿಕೆಟ್ ಕೊಡಿ.", latin: "Ondu ticket kodi.", en: "asks for one ticket, or says there's one person", gives: { quantity: 1 }, mark: /\bond|\bobr|\bone\b|\b1\b/ };
const TWO: OrderReply = { id: "two", intent: "right", kn: "ಎರಡು ಟಿಕೆಟ್ ಕೊಡಿ.", latin: "Eradu ticket kodi.", en: "asks for two tickets, or says there are two people", gives: { quantity: 2 }, mark: /\by?erad|\bibr|\btvo\b|\b2\b/ };

export function busOrder(id: BusId, deal: Deal): Order {
  if (id === "going") {
    return {
      says: line("start"),
      hint: ["hogutta"],
      task: meaningOf("tasks", "going"),
      reply: line("reply-going"),
      done: text("right-bus"),
      missed: { other: { title: text("ask-bus"), answer: line("where") }, unclear: UNCLEAR, english: ENGLISH },
      replies: [
        { id: "going", intent: "right", kn: "ಇದು ಮೆಜೆಸ್ಟಿಕ್ ಹೋಗುತ್ತಾ?", latin: "Idu Majestic hogutta?", en: "asks if this bus goes to Majestic" },
        { id: "want", intent: "right", kn: "ಮೆಜೆಸ್ಟಿಕ್‌ಗೆ ಹೋಗ್ಬೇಕು.", latin: "Majestic-ge hogbeku.", en: "says they want to go to Majestic. Just saying Majestic counts too" },
        { id: "elsewhere", intent: "other", kn: "ಕೋರಮಂಗಲಕ್ಕೆ ಹೋಗುತ್ತಾ?", latin: "Koramangala-kke hogutta?", en: "names another place, or no place at all" },
      ],
    };
  }
  if (id === "ticket") {
    const isTwo = deal.twist === "two";
    return {
      // On the errand you're already on the right bus, so he goes straight to the ticket.
      says: line(deal.budget !== null ? "tickets" : isTwo ? "yes-two" : "yes"),
      hint: ["kodi"],
      task: meaningOf("tasks", isTwo ? "ticket-two" : "ticket"),
      reply: line(isTwo ? "reply-two" : "reply-one"),
      done: text("ticket-coming"),
      missed: { other: { title: text(isTwo ? "say-two-tickets" : "say-tickets"), answer: line("tickets") }, unclear: UNCLEAR, english: ENGLISH },
      // When you were asked to get two, one isn't enough.
      replies: [...(isTwo ? [TWO, { ...ONE, intent: "other" as const, gives: undefined }] : [ONE, TWO]), { id: "no-number", intent: "other", kn: "ಟಿಕೆಟ್ ಬೇಡ.", latin: "Ticket beda.", en: "doesn't want a ticket, asks the price, or wants more than two" }],
      others: [isTwo ? "ondu" : "eradu"],
      ways: isTwo ? [] : [{ words: ["eradu", "ticket", "kodi"], reply: "two" }],
      teaches: ["eradu"],
    };
  }
  if (id === "fare") {
    if (deal.twist === "change") {
      return {
        says: line("change", deal.price),
        // He asks about it himself, so that word is never a hint.
        hint: ["illa"],
        task: meaningOf("tasks", "no-change"),
        reply: line("reply-no-change"),
        done: text("no-change-fine"),
        missed: { other: { title: text("say-no-change"), answer: line("change-again") }, unclear: UNCLEAR, english: ENGLISH },
        replies: [
          { id: "none", intent: "right", kn: "ಚಿಲ್ಲರೆ ಇಲ್ಲ.", latin: "Chillare illa.", en: "says they have no change. Just saying no counts too" },
          { id: "note", intent: "right", kn: "ನೂರು ರೂಪಾಯಿ ಇದೆ.", latin: "Nooru rupaayi ide.", en: "says they only have a bigger note" },
          { id: "has-it", intent: "other", kn: "ಚಿಲ್ಲರೆ ಇದೆ.", latin: "Chillare ide.", en: "says they do have change" },
        ],
      };
    }
    const pay = line("reply-pay", deal.price);
    return {
      says: line("costs", deal.price),
      hint: ["togolli"],
      task: meaningOf("tasks", "settle"),
      reply: pay,
      done: text("you-paid", { fare: `₹${deal.price}` }),
      missed: { other: { title: text("check-amount"), answer: line("costs", deal.price) }, unclear: UNCLEAR, english: ENGLISH },
      replies: paying(pay),
      amount: deal.price!,
    };
  }
  return {
    says: line(deal.twist === "change" ? "never-mind" : "ticket"),
    hint: ["bandaaga", "heli"],
    task: meaningOf("tasks", "tell"),
    reply: line("reply-tell"),
    done: text("will-tell"),
    missed: { other: { title: text("ask-tell"), answer: line("what") }, unclear: UNCLEAR, english: ENGLISH },
    replies: [
      { id: "tell", intent: "right", kn: "ಮೆಜೆಸ್ಟಿಕ್ ಬಂದಾಗ ಹೇಳಿ.", latin: "Majestic bandaaga heli.", en: "asks to be told when Majestic comes. Saying please tell me Majestic counts too" },
      { id: "if-comes", intent: "right", kn: "ಮೆಜೆಸ್ಟಿಕ್ ಬಂದ್ರೆ ಹೇಳಿ.", latin: "Majestic bandre heli.", en: "asks to be told if Majestic comes" },
      { id: "when", intent: "right", kn: "ಮೆಜೆಸ್ಟಿಕ್ ಯಾವಾಗ ಬರುತ್ತೆ?", latin: "Majestic yaavaaga barutte?", en: "asks when Majestic comes" },
      { id: "thanks", intent: "other", kn: "ಸರಿ, ಧನ್ಯವಾದ.", latin: "Sari, dhanyavaada.", en: "only says okay or thanks" },
    ],
  };
}

/** What an answer changes, once it's right. */
export function afterBus(id: BusId, deal: Deal): Deal {
  if (id === "ticket") {
    const cost = A_TICKET * deal.quantity!;
    return { ...deal, item: "ticket", asked: cost, price: cost };
  }
  return id === "fare" ? { ...deal, paid: deal.price } : deal;
}

export const GET_DOWN = line("bye");

export const ON_THE_BUS: Setting = {
  role: "You are a bus conductor in Bengaluru, on a bus going to Majestic. A passenger who is new to Kannada is talking to you.",
  now: "",
  listener: "a bus conductor",
};
