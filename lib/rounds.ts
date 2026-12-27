// The conversations with set rounds, whichever one it is. What's said in them is in coffee.ts, way.ts, house.ts,
// fruit.ts, shop.ts and bus.ts.

import type { Beat } from "./beat.ts";
import { afterBus, BUS_IDS, busOrder, GET_DOWN, ON_THE_BUS, type BusId } from "./bus.ts";
import { GOODBYE, ORDER_IDS, ORDERS, SETTING } from "./coffee.ts";
import { NO_DEAL, TWISTS, type Deal, type Item, type Twist } from "./deal.ts";
import { afterFruit, AT_THE_FRUIT_STALL, FRUIT_BYE, FRUIT_IDS, fruitOrder, type FruitId } from "./fruit.ts";
import { AT_HOME, CHORE_IDS, CHORES, TOMORROW } from "./house.ts";
import type { Setting, Verdict } from "./judge.ts";
import { amountIn, soundsOf } from "./match.ts";
import type { Order, OrderReply, Outcome } from "./order.ts";
import type { Line, Stop } from "./scene.ts";
import { afterShop, AT_THE_SHOP, SHOP_BYE, SHOP_IDS, shopOrder, type ShopId } from "./shop.ts";
import { ON_THE_WAY, SEE_YOU, TURN_IDS, turnFor, type TURNS } from "./way.ts";

export type OrderId = keyof typeof ORDERS | keyof typeof TURNS | keyof typeof CHORES | FruitId | ShopId | BusId;

/** The rounds of each one, in order. Progress is saved under these, and no two share one. */
export const ROUNDS: Record<Stop, readonly OrderId[]> = { coffee: ORDER_IDS, way: TURN_IDS, house: CHORE_IDS, fruit: FRUIT_IDS, shop: SHOP_IDS, bus: BUS_IDS };
/** What they say at the end. */
export const LAST: Record<Stop, Line> = { coffee: GOODBYE, way: SEE_YOU, house: TOMORROW, fruit: FRUIT_BYE, shop: SHOP_BYE, bus: GET_DOWN };
const SETTINGS: Record<Stop, Setting> = { coffee: SETTING, way: ON_THE_WAY, house: AT_HOME, fruit: AT_THE_FRUIT_STALL, shop: AT_THE_SHOP, bus: ON_THE_BUS };

const STOPS = Object.keys(ROUNDS) as Stop[];
const AT = new Map(STOPS.flatMap((at) => ROUNDS[at].map((id) => [id, at] as const)));

export const isOrderId = (value: unknown): value is OrderId => typeof value === "string" && AT.has(value as OrderId);
export const stopOf = (id: OrderId): Stop => AT.get(id)!;

/** What changes from one visit to the next, by place. Where it's empty, it always goes the same way. */
export const twistsAt = (at: Stop): readonly Twist[] => (Object.hasOwn(TWISTS, at) ? TWISTS[at as keyof typeof TWISTS] : []);

/** One thing they'd have settled by each round, for showing a round on its own, as My Kannada does. */
const SAMPLES: Partial<Record<Stop, Deal>> = {
  fruit: { ...NO_DEAL, item: "banana", quantity: 1, asked: 60, price: 60 },
  shop: { ...NO_DEAL, item: "rice", quantity: 1, asked: 90, price: 90 },
  bus: { ...NO_DEAL, item: "ticket", quantity: 1, asked: 20, price: 20 },
};
export const sampleFor = (id: OrderId): Deal => {
  const sample = SAMPLES[stopOf(id)] ?? NO_DEAL;
  // By then he has already come down.
  return id === "settle" ? { ...sample, price: 50 } : sample;
};

/** Without a deal, it's a usual one. */
export function orderOf(id: OrderId, deal: Deal = sampleFor(id)): Order {
  const at = stopOf(id);
  if (at === "fruit") return fruitOrder(id as FruitId, deal);
  if (at === "shop") return shopOrder(id as ShopId, deal);
  if (at === "bus") return busOrder(id as BusId, deal);
  if (at === "way") return turnFor(id as keyof typeof TURNS, deal);
  return { ...ORDERS, ...CHORES }[id as keyof typeof ORDERS | keyof typeof CHORES];
}

/** What's settled once a round is done. */
export function afterRound(id: OrderId, deal: Deal, reply: string): Deal {
  const so: Deal = { ...deal, ...orderOf(id, deal).replies.find((each) => each.id === reply)?.gives };
  const at = stopOf(id);
  return at === "fruit" ? afterFruit(id as FruitId, so) : at === "shop" ? afterShop(id as ShopId, so) : at === "bus" ? afterBus(id as BusId, so) : so;
}

/** Whether a deal has got far enough for this round, because a request can say anything. */
export function fits(id: OrderId, { item, quantity, asked, price }: Deal): boolean {
  const isFruit = (["banana", "orange", "apple"] as (Item | null)[]).includes(item);
  if (id === "weight") return isFruit;
  if (id === "price") return isFruit && quantity !== null;
  if (id === "less" || id === "settle") return isFruit && Boolean(asked) && Boolean(price);
  return id === "total" || id === "fare" ? Boolean(price) : true;
}

export function settingOf(id: OrderId, { price }: Deal = NO_DEAL): Setting {
  const setting = SETTINGS[stopOf(id)];
  return price ? { ...setting, now: `The price is ${price} rupees.` } : setting;
}

export function beatOf(id: OrderId, deal?: Deal): Beat {
  const { says, replies } = orderOf(id, deal);
  return { character: { kn: says.kannada, latin: says.roman, en: says.meaning.en! }, replies, reactionHints: [], ignoresAmounts: true };
}

/** What a reply was worth, and which one it was. The judge decides what they meant, and plain code checks the amounts. */
export function outcomeOf(id: OrderId, verdict: Pick<Verdict, "matchedReplyId" | "understood" | "inKannada">, transcript = "", deal?: Deal): { outcome: Outcome; reply: string | null } {
  const { replies, amount, below } = orderOf(id, deal);
  let reply: OrderReply | undefined = replies.find((each) => each.id === verdict.matchedReplyId);
  if (!reply) return { outcome: verdict.understood ? "other" : verdict.inKannada ? "unclear" : "english", reply: null };
  if (reply.mark) {
    const heard = soundsOf(transcript).join(" ");
    reply = replies.find(({ mark }) => mark?.test(heard)) ?? reply;
  }
  const named = amountIn(transcript);
  const isWrongAmount = named !== null && ((amount !== undefined && named !== amount) || (below !== undefined && reply.id === "offer" && named >= below));
  return reply.intent === "right" && isWrongAmount ? { outcome: "other", reply: null } : { outcome: reply.intent, reply: reply.id };
}
