// The conversations that always go the same way, whichever one it is. What's said in them is in coffee.ts, way.ts and house.ts.

import type { Beat } from "./beat.ts";
import { GOODBYE, ORDER_IDS, ORDERS, SETTING } from "./coffee.ts";
import { AT_HOME, CHORE_IDS, CHORES, TOMORROW } from "./house.ts";
import type { Setting, Verdict } from "./judge.ts";
import type { Order, Outcome } from "./order.ts";
import type { Line, Stop } from "./scene.ts";
import { ON_THE_WAY, SEE_YOU, TURN_IDS, TURNS } from "./way.ts";

export type OrderId = keyof typeof ORDERS | keyof typeof TURNS | keyof typeof CHORES;
const ALL: Record<OrderId, Order> = { ...ORDERS, ...TURNS, ...CHORES };

/** The rounds of each one, in order. No two share an id. */
export const ROUNDS: Record<Stop, readonly OrderId[]> = { coffee: ORDER_IDS, way: TURN_IDS, house: CHORE_IDS };
/** What they say at the end. */
export const LAST: Record<Stop, Line> = { coffee: GOODBYE, way: SEE_YOU, house: TOMORROW };

export const isOrderId = (value: unknown): value is OrderId => typeof value === "string" && Object.hasOwn(ALL, value);
export const orderOf = (id: OrderId): Order => ALL[id];
export const settingOf = (id: OrderId): Setting => (Object.hasOwn(TURNS, id) ? ON_THE_WAY : Object.hasOwn(CHORES, id) ? AT_HOME : SETTING);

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
