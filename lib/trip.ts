// Which rounds a conversation has this time, and what's different about it. An errand is one trip through several places.
// Nothing here touches the browser.

import { ERRAND_MONEY, NO_DEAL, type Deal, type Twist } from "./deal.ts";
import type { Order } from "./order.ts";
import { afterRound, LAST, orderOf, ROUNDS, stopOf, twistsAt, type OrderId } from "./rounds.ts";
import type { Stop } from "./scene.ts";
import type { Round } from "./talk.ts";
import { idsIn } from "./words.ts";

export type Trip = {
  steps: readonly OrderId[];
  /** How many rounds are behind you. */
  done: number;
  /** What's being bought where you are now. */
  deal: Deal;
  /** What's different in each place. */
  twists: Partial<Record<Stop, Twist>>;
  /** What's left to spend. Null when nobody is counting. */
  money: number | null;
};

/** What a place starts with. */
const dealAt = (at: Stop, twists: Trip["twists"], money: number | null): Deal => ({
  ...NO_DEAL,
  twist: twists[at] ?? null,
  budget: money,
});

export const tripTo = (at: Stop, twist: Twist | null = null): Trip => {
  const twists = twist ? { [at]: twist } : {};
  return { steps: ROUNDS[at], done: 0, twists, money: null, deal: dealAt(at, twists, null) };
};

/** Only lines they've already met, in three short stops: a ticket, some fruit, and milk with what's left. */
export const ERRAND_STEPS: readonly OrderId[] = ["ticket", "fare", "pick", "count", "less", "settle", "milk", "total"];
/** He only takes cash, because that's what you're counting. Something else is different each time. */
export const ERRANDS: readonly Trip["twists"][] = [
  { shop: "cash" },
  { shop: "cash", fruit: "stock" },
  { shop: "cash", bus: "two" },
  { shop: "cash", fruit: "price" },
  { shop: "cash", fruit: "few" },
];

export function errandTrip(visits: number): Trip {
  const twists = ERRANDS[visits % ERRANDS.length];
  return { steps: ERRAND_STEPS, done: 0, twists, money: ERRAND_MONEY, deal: dealAt("bus", twists, ERRAND_MONEY) };
}

export const roundIn = ({ steps, done }: Trip): OrderId => steps[Math.min(done, steps.length - 1)];
export const orderIn = (trip: Trip): Order => orderOf(roundIn(trip), trip.deal);

export const sayIn = (trip: Trip): Round => ({ scene: stopOf(roundIn(trip)), line: orderIn(trip).says });

/** Where they first tell you the price. */
const NAMED_FROM: Partial<Record<Stop, OrderId>> = { fruit: "less", shop: "total", bus: "fare" };

/** The deal as far as they've told you. The price is settled before that, but showing it would answer the question for you. */
export function shownDeal({ steps, done, deal }: Trip): Deal {
  const from = NAMED_FROM[stopOf(steps[Math.min(done, steps.length - 1)])];
  return from && done >= steps.indexOf(from) ? deal : { ...deal, asked: null, price: null };
}

/** On to the next round, or to the next place. */
export function moveOn(trip: Trip, reply: string): { trip: Trip; next: Round } {
  const { steps, done, twists } = trip;
  const id = roundIn(trip);
  const at = stopOf(id);
  const deal = afterRound(id, trip.deal, reply);
  const money = trip.money === null ? null : trip.money - ((deal.paid ?? 0) - (trip.deal.paid ?? 0));
  if (done === steps.length - 1) return { trip: { ...trip, done: done + 1, deal, money }, next: { scene: at, line: LAST[at], isLast: true } };
  const to = stopOf(steps[done + 1]);
  const on: Trip = { ...trip, done: done + 1, money, deal: to === at ? deal : dealAt(to, twists, money) };
  return { trip: on, next: sayIn(on) };
}

/** Every word they'd need for a round that they've never met and he hasn't just shown them. */
export function newIn({ says, reply, teaches = [] }: Order, met: ReadonlySet<string>): string[] {
  const shown = new Set([...idsIn(says.roman), ...teaches]);
  return idsIn(reply.roman).filter((id) => !met.has(id) && !shown.has(id));
}

/**
 * What to change this time. The first visit is always the usual one, and after that something is different each time.
 * One that takes a word they've never met waits until they have.
 */
export function twistFor(at: Stop, visits: number, met: ReadonlySet<string>): Twist | null {
  const all = twistsAt(at);
  if (visits === 0 || all.length === 0) return null;
  const from = (visits - 1) % all.length;
  return [...all.slice(from), ...all.slice(0, from)].find((twist) => isReady(at, twist, met)) ?? null;
}

function isReady(at: Stop, twist: Twist, met: ReadonlySet<string>): boolean {
  let trip = tripTo(at, twist);
  const usual = new Set([...met, ...ROUNDS[at].flatMap((id) => idsIn(orderOf(id).reply.roman))]);
  for (let i = 0; i < trip.steps.length; i++) {
    if (newIn(orderIn(trip), usual).length > 0) return false;
    trip = moveOn(trip, orderIn(trip).replies[0].id).trip;
  }
  return true;
}
