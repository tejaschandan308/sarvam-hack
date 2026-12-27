import assert from "node:assert/strict";
import { test } from "node:test";
import { answerOf, cardsFor, helped, isFull, isRight, nothingIn, place, rightOnes, slotsOf } from "./build.ts";
import { ORDER_IDS, orderOf } from "./coffee.ts";
import { driverLine, hintFor, type Said } from "./negotiate.ts";
import { OPENING_LINE, PHRASES, type Intent } from "./scene.ts";
import { isWord } from "./words.ts";

const phrase = (intent: Intent) => PHRASES.find((each) => each.intent === intent)!;
const ride = (intent: Intent) => slotsOf(phrase(intent), hintFor(phrase(intent)));
const order = (id: (typeof ORDER_IDS)[number]) => slotsOf(orderOf(id).reply, orderOf(id).hint);

test("a short line is built whole, and a long one keeps the words that matter least", () => {
  assert.deepEqual(answerOf(ride("too_costly")), ["tumba", "jaasti", "aaytu"]);
  assert.deepEqual(answerOf(ride("meter")), ["meter", "haaki"]);
  assert.deepEqual(answerOf(order("sugar")), ["swalpa", "kadime"]);
  assert.deepEqual(order("sugar").filter(({ blank }) => blank === null).map(({ piece }) => piece.roman), ["Sakkare", "haaki."]);
  assert.deepEqual(answerOf(order("pay")), ["eshtaaytu"]);
});

test("every line has something to choose from, four cards at most, and only words we can explain", () => {
  const rounds = [
    { slots: ride("destination"), theirs: OPENING_LINE },
    ...PHRASES.filter(({ intent }) => intent !== "destination").flatMap(({ intent }) =>
      (["quote", "drop", "hold", "repeat", "lowball", "last_price"] as Said[]).map((move) => ({ slots: ride(intent), theirs: driverLine(move, 200) }))),
    ...ORDER_IDS.map((id) => ({ slots: order(id), theirs: orderOf(id).says })),
  ];
  for (const { slots, theirs } of rounds) {
    const answer = answerOf(slots);
    const cards = cardsFor(slots, theirs);
    const about = `${answer} from ${cards}`;
    assert.ok(answer.length > 0 && cards.length > answer.length, about);
    assert.ok(cards.length <= 4 && new Set(cards).size === cards.length, about);
    assert.ok(answer.every((id) => cards.includes(id)) && cards.every(isWord), about);
  }
});

test("cards go in and come out, and when it's full only the right ones stay", () => {
  const answer = ["swalpa", "kadime", "maadi"];
  let placed = nothingIn(answer);
  for (const id of ["swalpa", "swalpa", "maadi", "kadime"]) placed = place(placed, id);
  assert.deepEqual(placed, ["swalpa", "maadi", "kadime"]);
  assert.deepEqual([isFull(placed), isRight(placed, answer)], [true, false]);
  assert.deepEqual(rightOnes(placed, answer), ["swalpa", null, null]);
  // A blank that was emptied is filled first.
  assert.deepEqual(place([null, "kadime", null], "swalpa"), ["swalpa", "kadime", null]);
});

test("a hint puts in the next right word, and takes out a wrong one that's in the way", () => {
  const answer = ["tumba", "jaasti", "aaytu"];
  assert.deepEqual(helped(nothingIn(answer), answer), { placed: ["tumba", null, null], id: "tumba" });
  assert.deepEqual(helped(["jaasti", null, null], answer), { placed: ["tumba", null, null], id: "tumba" });
  assert.deepEqual(helped(["tumba", null, "aaytu"], answer), { placed: answer, id: "jaasti" });
  assert.equal(helped(answer, answer), null);
});
