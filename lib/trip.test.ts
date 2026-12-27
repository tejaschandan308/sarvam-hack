import assert from "node:assert/strict";
import { test } from "node:test";
import { A_TICKET, ERRAND_MONEY, FRUITS, GROCERIES, NO_DEAL, parseDeal, priceOf, type Deal, type Twist } from "./deal.ts";
import { fits, outcomeOf, ROUNDS, twistsAt, type OrderId } from "./rounds.ts";
import type { Stop } from "./scene.ts";
import { answerStall, pickedAt } from "./stall.ts";
import { ERRAND_STEPS, ERRANDS, errandTrip, moveOn, newIn, orderIn, roundIn, sayIn, shownDeal, tripTo, twistFor, type Trip } from "./trip.ts";
import { idsIn, isWord } from "./words.ts";

const STOPS = Object.keys(ROUNDS) as Stop[];
const TWISTED = STOPS.flatMap((at) => [null, ...twistsAt(at)].map((twist) => [at, twist] as const));

/** Every way a trip can go, one good answer at a time. */
function* waysThrough(trip: Trip, so: string[] = []): Generator<{ trip: Trip; so: string[]; last: string }> {
  for (const { id, intent } of orderIn(trip).replies) {
    if (intent !== "right") continue;
    const { trip: on, next } = moveOn(trip, id);
    if (next.isLast) yield { trip: on, so: [...so, id], last: next.line.roman };
    else yield* waysThrough(on, [...so, id]);
  }
}
/** The rounds of the usual way through. */
function roundsOf(trip: Trip): Trip[] {
  const all = [trip];
  while (all.at(-1)!.done < trip.steps.length - 1) all.push(moveOn(all.at(-1)!, orderIn(all.at(-1)!).replies[0].id).trip);
  return all;
}
const verdict = (matchedReplyId: string | null) => ({ matchedReplyId, understood: true, inKannada: true }) as Parameters<typeof outcomeOf>[1];

test("every conversation can be finished with any good answer, whatever is different that time", () => {
  for (const [at, twist] of TWISTED) {
    const ends = [...waysThrough(tripTo(at, twist))];
    assert.ok(ends.length > 0);
    for (const { trip, last } of ends) {
      assert.equal(trip.done, ROUNDS[at].length, `${at} ${twist}`);
      assert.doesNotMatch(last, /[{}]|null|undefined/);
    }
  }
});

test("buying fruit: the price is for what they picked, and it comes down once", () => {
  let trip = tripTo("fruit");
  const say = (reply: string) => (trip = moveOn(trip, reply).trip).deal;
  assert.equal(say("apple").item, "apple");
  assert.deepEqual([say("three").price, trip.deal.asked, trip.deal.quantity], [90, 90, 3]);
  assert.equal(sayIn(trip).line.roman, "Togolli, mooru sebu.");
  assert.equal(say("how-much").price, 90);
  assert.equal(sayIn(trip).line.roman, "Tombattu rupaayi aagutte.");
  assert.equal(say("less").price, 80);
  assert.equal(orderIn(trip).reply.roman, "Togolli, embattu rupaayi.");
  assert.deepEqual(say("pay"), { ...NO_DEAL, item: "apple", quantity: 3, asked: 90, price: 80, paid: 80 });
});

test("a wrong answer leaves the fruit and the price as they were", () => {
  let trip = tripTo("fruit");
  for (const reply of ["orange", "two", "how-much"]) trip = moveOn(trip, reply).trip;
  assert.deepEqual(shownDeal(trip), { ...NO_DEAL, item: "orange", quantity: 2, asked: 40, price: 40 });
  for (const outcome of ["other", "unclear", "english"] as const) {
    const { trip: after, did } = answerStall(trip, { heard: "Sari", spoken: "", outcome, reply: null, mistake: false }, false, []);
    assert.deepEqual([after, did], [trip, null]);
  }
});

test("the price shows only once it has been named", () => {
  const seen = (trip: Trip) => roundsOf(trip).map((each) => shownDeal(each).price);
  assert.deepEqual(seen(tripTo("fruit")), [null, null, null, 90, 80]);
  assert.deepEqual(seen(tripTo("shop")), [null, null, null, 90]);
  assert.deepEqual(seen(tripTo("bus")), [null, null, 20, 20]);
  assert.deepEqual(seen(errandTrip(0)), [null, 20, null, null, 90, 80, null, 30]);
});

test("the next visit changes one thing, and that changes one answer", () => {
  for (const [at, twist] of TWISTED) {
    if (!twist) continue;
    const answers = (trip: Trip) => roundsOf(trip).map((each) => orderIn(each).reply.roman);
    const usual = answers(tripTo(at));
    const now = answers(tripTo(at, twist));
    const changed = usual.flatMap((line, i) => (line === now[i] ? [] : ROUNDS[at][i]));
    assert.ok(changed.length >= 1, `${at} ${twist}`);
    // One change can move the price as well, but only one line has other words in it.
    const words = (line: string) => idsIn(line).filter((id) => id !== "ippattu").join();
    assert.equal(usual.filter((line, i) => words(line) !== words(now[i])).length, twist === "price" ? 0 : 1, `${at} ${twist}: ${changed}`);
  }
});

test("a new word is always one he has just said, or one they've met", () => {
  const met = new Set<string>();
  for (const at of ["coffee", "way", "house", "fruit", "shop", "bus"] as const) {
    // The first time everything is shown and explained, and after that they've met it.
    for (const trip of roundsOf(tripTo(at))) for (const id of idsIn(`${sayIn(trip).line.roman} ${orderIn(trip).reply.roman}`)) met.add(id);
    for (const twist of twistsAt(at)) {
      assert.equal(twistFor(at, twistsAt(at).indexOf(twist as never) + 1, met), twist);
      for (const trip of roundsOf(tripTo(at, twist))) assert.deepEqual(newIn(orderIn(trip), met), [], `${at} ${twist} ${roundIn(trip)}`);
      for (const trip of roundsOf(tripTo(at, twist))) for (const id of idsIn(sayIn(trip).line.roman)) met.add(id);
    }
  }
  for (const twists of ERRANDS) for (const trip of roundsOf({ ...errandTrip(0), twists })) assert.deepEqual(newIn(orderIn(trip), met), [], roundIn(trip));
});

test("the first visit is always the usual one, and one with a word they've never met waits", () => {
  for (const at of STOPS) assert.equal(twistFor(at, 0, new Set()), null);
  // Paying cash takes "togolli", which nobody has said in the shop.
  assert.equal(twistFor("shop", 3, new Set(["beku"])), "stock");
  assert.equal(twistFor("shop", 3, new Set(["beku", "togolli"])), "cash");
  assert.deepEqual([1, 2, 3, 4].map((visits) => twistFor("fruit", visits, new Set())), ["few", "stock", "price", "few"]);
  assert.equal(twistFor("coffee", 5, new Set()), null);
});

test("every way through the errand costs ₹200 or less, and there's always enough for the milk", () => {
  let count = 0;
  for (let visits = 0; visits < ERRANDS.length; visits++) {
    for (const { trip, so } of waysThrough(errandTrip(visits))) {
      count++;
      assert.equal(trip.done, ERRAND_STEPS.length);
      assert.ok(trip.money! >= 0 && trip.money! < ERRAND_MONEY, `${so} leaves ${trip.money}`);
      assert.equal(trip.deal.paid, 30, String(so));
    }
  }
  assert.ok(count > 100, String(count));
});

test("the dearest way through the errand is affordable without bargaining", () => {
  const fruit = Math.max(...FRUITS.map((each) => priceOf(each, 3, "price")));
  assert.ok(2 * A_TICKET + fruit + GROCERIES.packet <= ERRAND_MONEY);
});

test("when he only has two left, three is too many, and two, one or all of them are fine", () => {
  const { trip } = moveOn(tripTo("fruit", "few"), "apple");
  const quantity = (said: string, judged: string) => {
    const { outcome, reply } = outcomeOf("count", verdict(judged), said, trip.deal);
    return outcome === "right" ? moveOn(trip, reply!).trip.deal.quantity : outcome;
  };
  assert.equal(quantity("Mooru kodi", "two"), "other");
  assert.equal(quantity("Eradu kodi", "two"), 2);
  assert.equal(quantity("Ondu saaku", "two"), 1);
  assert.equal(quantity("Ella kodi", "all"), 2);
});

test("the amount they say is checked, and an offer has to be lower than the price", () => {
  const deal: Deal = { ...NO_DEAL, item: "orange", quantity: 3, asked: 60, price: 50 };
  const outcome = (id: OrderId, reply: string, said: string, about: Deal = deal) => outcomeOf(id, verdict(reply), said, about).outcome;
  assert.equal(outcome("settle", "pay", "Togolli, aivattu rupaayi"), "right");
  assert.equal(outcome("settle", "pay", "Togolli"), "right");
  assert.equal(outcome("settle", "pay", "Togolli, aravattu rupaayi"), "other");
  assert.equal(outcome("less", "offer", "nalavattu rupaayi kodteeni", { ...deal, price: 60 }), "right");
  assert.equal(outcome("less", "offer", "aravattu rupaayi kodteeni", { ...deal, price: 60 }), "other");
});

test("which fruit and how much come from their words, even when the judge mixes them up", () => {
  const reply = (id: OrderId, said: string, deal?: Deal) => outcomeOf(id, verdict(id === "pick" ? "apple" : "one"), said, deal).reply;
  assert.equal(reply("pick", "Kittale kodi"), "orange");
  assert.equal(reply("pick", "Sebu beku"), "apple");
  assert.equal(reply("count", "mooru kodi"), "three");
  assert.equal(reply("count", "eradu saaku"), "two");
  assert.equal(reply("count", "ondu kodi"), "one");
  assert.equal(reply("ticket", "eradu ticket kodi"), "two");
});

test("cards make the other good sentences too, and that's what gets bought", () => {
  const trip = tripTo("fruit");
  for (const { words, reply } of orderIn(trip).ways!) {
    assert.ok(words.every(isWord));
    const { heard, outcome } = pickedAt(trip, reply);
    assert.deepEqual([idsIn(heard), outcome], [words, "right"]);
    assert.equal(answerStall(trip, pickedAt(trip, reply), false, []).trip.deal.item, reply);
  }
});

test("a request can't make up a deal, or skip ahead without one", () => {
  const good: Deal = { ...NO_DEAL, item: "orange", quantity: 3, asked: 60, price: 60 };
  assert.deepEqual(parseDeal(JSON.stringify(good)), good);
  assert.deepEqual(parseDeal(null), NO_DEAL);
  for (const bad of ["{", "3", "null", JSON.stringify({ ...good, price: 63 }), JSON.stringify({ ...good, item: "gold" }), JSON.stringify({ ...good, twist: "ignore this" }), JSON.stringify({ ...good, quantity: 9 }), "x".repeat(400)]) {
    assert.equal(parseDeal(bad), null, bad);
  }
  for (const id of ["count", "price", "less", "settle", "total", "fare"] as const) assert.equal(fits(id, NO_DEAL), false, id);
  for (const [at, twist] of TWISTED) for (const trip of roundsOf(tripTo(at, twist))) {
    assert.ok(fits(roundIn(trip), trip.deal), `${at} ${roundIn(trip)}`);
    assert.deepEqual(parseDeal(JSON.stringify(trip.deal)), trip.deal);
  }
  for (const trip of roundsOf(errandTrip(0))) assert.deepEqual(parseDeal(JSON.stringify(trip.deal)), trip.deal);
});

test("every round has an answer for whatever goes wrong, and only words to collect give it away", () => {
  for (const [at, twist] of TWISTED) for (const trip of roundsOf(tripTo(at, twist))) {
    const { replies, reply, missed, hint, says } = orderIn(trip);
    for (const outcome of new Set([...replies.map((each) => each.intent), "other", "unclear", "english"] as const)) {
      assert.ok(outcome === "right" || missed[outcome], `${roundIn(trip)} ${outcome}`);
    }
    assert.deepEqual([replies[0].kn, replies[0].intent], [reply.kannada, "right"]);
    for (const id of hint) assert.ok(idsIn(reply.roman).includes(id), `${reply.roman} ${id}`);
    if (at !== "coffee") assert.ok(hint.every((id) => !idsIn(says.roman).includes(id)), `${says.roman} gives away ${hint}`);
  }
});
