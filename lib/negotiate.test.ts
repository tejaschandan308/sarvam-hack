import assert from "node:assert/strict";
import { test } from "node:test";
import { choices, DRIVER_LINES, driverLine, guide, LESSON, NEW_GAME, negotiate, roundsDone, stars, whyHeLeft, type GameState, type Said } from "./negotiate.ts";
import { isFare, type Intent } from "./scene.ts";

const say = (state: GameState, intent: Intent, offer: number | null = null, inKannada = true) =>
  negotiate(state, { intent, offer, inKannada });

const quoted = say(NEW_GAME, "ask_price").state;

test("he opens at 250 once you name the place or ask the price", () => {
  assert.equal(say(NEW_GAME, "destination").state.fare, 250);
  assert.equal(quoted.fare, 250);
});

test("a greeting does not get you a price", () => {
  const { state, move } = say(NEW_GAME, "greeting");
  assert.equal(state.fare, null);
  assert.equal(move, "ask_destination");
});

test("a tactic brings the fare down once, then he teases you", () => {
  const first = say(quoted, "too_costly");
  assert.equal(first.state.fare, 220);
  assert.equal(first.move, "drop");
  const second = say(first.state, "too_costly");
  assert.equal(second.state.fare, 220);
  assert.equal(second.move, "repeat");
});

test("a tactic used before he quotes still works afterwards", () => {
  const early = say(NEW_GAME, "too_costly").state;
  assert.equal(say(early, "too_costly").state.fare, 220);
});

test("English, or something he can't make out, is free, even on the last reply", () => {
  for (const before of [NEW_GAME, quoted, { ...quoted, repliesLeft: 1 }]) {
    assert.deepEqual(say(before, "too_costly", null, false), { state: before, move: "not_kannada" });
    assert.deepEqual(say(before, "other"), { state: before, move: "unclear" });
    // He heard an offer, but not how much.
    assert.deepEqual(say(before, "offer"), { state: before, move: "unclear" });
  }
});

test("Kannada he understands uses up a reply, whether it works or not", () => {
  const tried = say(quoted, "too_costly").state;
  const replies: [Intent, number | null][] = [["meter", null], ["too_costly", null], ["offer", 50], ["greeting", null], ["ask_price", null]];
  for (const [intent, offer] of replies) {
    assert.equal(say(tried, intent, offer).state.repliesLeft, tried.repliesLeft - 1, intent);
  }
});

test("offers: silly ones get laughed at, fair ones meet halfway, close ones seal it", () => {
  assert.equal(say(quoted, "offer", 50).move, "lowball");
  const met = say(quoted, "offer", 150);
  assert.equal(met.state.fare, 200);
  assert.equal(say(met.state, "offer", 150).move, "repeat");
  const close = say(met.state, "offer", 185);
  assert.equal(close.move, "deal");
  assert.equal(close.state.fare, 190);
});

test("offering more than he asked settles at his price", () => {
  assert.equal(say(quoted, "offer", 400).state.fare, 250);
});

test("walking away works once, then he drives off", () => {
  const bluff = say(quoted, "walk_away");
  assert.equal(bluff.state.fare, 220);
  assert.equal(say(bluff.state, "walk_away").state.status, "left");
});

test("the best game reaches the local fare in seven replies", () => {
  let state = quoted;
  for (const intent of ["too_costly", "ask_reduce", "meter", "local", "walk_away"] as const) {
    state = say(state, intent).state;
  }
  assert.equal(state.fare, 130);
  state = say(state, "offer", 120).state;
  assert.equal(state.status, "deal");
  assert.equal(state.fare, 120);
  assert.equal(state.repliesLeft, 1);
});

test("stars need a good price and mostly correct Kannada", () => {
  assert.equal(stars(120, 7, 7), 3);
  assert.equal(stars(140, 3, 4), 3);
  assert.equal(stars(120, 4, 7), 2);
  assert.equal(stars(120, 1, 7), 1);
  assert.equal(stars(180, 5, 5), 2);
  assert.equal(stars(250, 2, 2), 1);
  assert.equal(stars(120, 0, 0), 3);
});

test("each round has one phrase to teach, and a way that already worked is skipped", () => {
  const steps = (state: GameState) => [guide(state).intent, roundsDone(state)];
  assert.deepEqual(steps(NEW_GAME), ["destination", 0]);
  assert.deepEqual(steps(quoted), ["too_costly", 1]);
  assert.deepEqual(steps(say(quoted, "too_costly").state), ["ask_reduce", 2]);
  assert.deepEqual(steps(say(quoted, "meter").state), ["too_costly", 2]);
  // A miss is the same round again.
  assert.deepEqual(steps(say(quoted, "too_costly", null, false).state), ["too_costly", 1]);
  // Ways the lesson doesn't teach still bring him down, but they aren't a round.
  assert.deepEqual(steps(say(quoted, "walk_away").state), ["too_costly", 1]);
});

test("following the rounds gets you a ride at 180 with replies to spare", () => {
  let state = NEW_GAME;
  for (const intent of LESSON) {
    assert.equal(guide(state).intent, intent);
    state = say(state, intent).state;
  }
  assert.deepEqual([state.status, state.fare, state.repliesLeft, roundsDone(state)], ["deal", 180, 3, 5]);
});

test("the last reply always suggests agreeing, if there's a price", () => {
  assert.equal(guide({ ...quoted, repliesLeft: 1 }).intent, "accept");
  assert.equal(guide({ ...quoted, fare: 120 }).intent, "accept");
  assert.equal(guide({ ...NEW_GAME, repliesLeft: 1 }).intent, "destination");
});

test("other replies only offer what can still work", () => {
  const labels = (state: GameState) => choices(state).map((choice) => choice.label.en);
  assert.deepEqual(labels(NEW_GAME), []);
  assert.ok(labels(quoted).includes("Accept ₹250"));
  assert.ok(labels(quoted).includes("Offer ₹150"));
  const bluffed = say(quoted, "walk_away").state;
  assert.ok(labels(bluffed).includes("Walk away for real"));
  assert.ok(!labels(say(quoted, "meter").state).includes("Ask for the meter"));
  assert.ok(!labels({ ...quoted, fare: 150 }).includes("Offer ₹150"));
  assert.deepEqual(labels({ ...quoted, fare: 120 }), ["Walk away", "Accept ₹120"]);
});

test("he only calls your bluff the second time you say you'll leave", () => {
  const exit = (before: GameState, intent: Intent, inKannada = true) =>
    whyHeLeft(before, { intent, offer: null, inKannada }, say(before, intent, null, inKannada).state);
  const bluffed = say(quoted, "walk_away").state;
  assert.equal(exit(quoted, "walk_away"), null);
  assert.equal(exit(bluffed, "walk_away"), "bluff");
  assert.equal(exit({ ...bluffed, repliesLeft: 1 }, "walk_away"), "bluff");
  // A first bluff on the last reply just runs out of replies. In English it does nothing.
  assert.equal(exit({ ...quoted, repliesLeft: 1 }, "walk_away"), "replies");
  assert.equal(exit({ ...bluffed, repliesLeft: 1 }, "walk_away", false), null);
  assert.equal(exit({ ...quoted, repliesLeft: 1 }, "accept"), null);
});

test("he drives off when you run out of replies, unless you agree", () => {
  const last = { ...quoted, repliesLeft: 1 };
  assert.equal(say(last, "ask_reduce").state.status, "left");
  assert.equal(say(last, "greeting").state.status, "left");
  assert.equal(say(last, "accept").state.status, "deal");
});

test("no sequence of replies reaches a fare he cannot say", () => {
  const seen = new Set<string>();
  const queue: GameState[] = [NEW_GAME];
  const replies: [Intent, number | null][] = [
    ["ask_price", null], ["too_costly", null], ["ask_reduce", null], ["meter", null],
    ["local", null], ["walk_away", null], ["accept", null], ["other", null],
    ["offer", null], ["offer", -5], ["offer", 121], ["offer", 135], ["offer", 175], ["offer", 9999],
  ];
  while (queue.length) {
    const state = queue.pop()!;
    for (const [intent, offer] of replies) {
      const next = say(state, intent, offer);
      if (next.state.fare !== null) assert.ok(isFare(next.state.fare), `fare ${next.state.fare}`);
      const key = JSON.stringify([next.state.fare, [...next.state.used].sort(), next.state.repliesLeft]);
      if (next.state.status === "playing" && !seen.has(key)) {
        seen.add(key);
        queue.push(next.state);
      }
    }
  }
});

test("every line with a fare fills in completely", () => {
  for (const move of Object.keys(DRIVER_LINES) as Said[]) {
    const { kannada, roman, meaning } = driverLine(move, 150);
    assert.ok(![kannada, roman, meaning.en].join().includes("{fare}"));
  }
});
