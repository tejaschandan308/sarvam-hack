import assert from "node:assert/strict";
import { test } from "node:test";
import { answerOf, backAfter, cardsFor, hintOn, isFull, isRight, nothingIn, place, slotsOf, without, wordsOf, wrongIn, type Slot } from "./build.ts";
import { ORDER_IDS } from "./coffee.ts";
import { orderOf, ROUNDS, type OrderId } from "./rounds.ts";
import { LANGUAGES, type Language } from "./explain.ts";
import { driverLine, hintFor, type Said } from "./negotiate.ts";
import { OPENING_LINE, PHRASES, type Intent, type Line } from "./scene.ts";
import { isWord } from "./words.ts";

const phrase = (intent: Intent) => PHRASES.find((each) => each.intent === intent)!;
const ride = (intent: Intent) => slotsOf(phrase(intent), hintFor(phrase(intent)));
const ALL = Object.values(ROUNDS).flat();
const order = (id: OrderId) => slotsOf(orderOf(id).reply, orderOf(id).hint);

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
    ...ALL.map((id) => ({ slots: order(id), theirs: orderOf(id).says, others: orderOf(id).others })),
  ];
  for (const { slots, theirs, others } of rounds as { slots: Slot[]; theirs: Line; others?: string[] }[]) {
    const answer = answerOf(slots);
    const cards = cardsFor(slots, theirs, others);
    const about = `${answer} from ${cards}`;
    assert.ok(answer.length > 0 && cards.length > answer.length, about);
    assert.ok(cards.length <= 4 && new Set(cards).size === cards.length, about);
    assert.ok(answer.every((id) => cards.includes(id)) && cards.every(isWord), about);
  }
});

test("cards go in and come out", () => {
  const answer = ["swalpa", "kadime", "maadi"];
  let placed = nothingIn(answer);
  for (const id of ["swalpa", "swalpa", "maadi", "kadime"]) placed = place(placed, id);
  assert.deepEqual(placed, ["swalpa", "maadi", "kadime"]);
  assert.deepEqual([isFull(placed), isRight(placed, answer)], [true, false]);
  // A blank that was emptied is filled first.
  assert.deepEqual(place([null, "kadime", null], "swalpa"), ["swalpa", "kadime", null]);
});

test("the first wrong answer empties the line, and after that what's right stays", () => {
  const answer = ["swalpa", "kadime", "maadi"];
  const placed = ["swalpa", "maadi", "kadime"];
  assert.deepEqual(without(placed, backAfter(1, placed, answer)), [null, null, null]);
  assert.deepEqual(without(placed, backAfter(2, placed, answer)), ["swalpa", null, null]);
});

test("only words in the wrong place count as wrong", () => {
  const answer = ["tumba", "jaasti", "aaytu"];
  assert.deepEqual(wrongIn(nothingIn(answer), answer), []);
  assert.deepEqual(wrongIn(["jaasti", null, "aaytu"], answer), [0]);
  assert.deepEqual(wrongIn(answer, answer), []);
});

test("a hint says what goes in each blank, and never the Kannada for it", () => {
  const hint = hintOn(order("sugar"), ["eshtu", "haakli", "kadime", "swalpa"]);
  assert.deepEqual([hint.clues!.map(({ en }) => en), hint.gone], [["a little", "less"], null]);
  // Only one meaning each, and the one that fits.
  assert.deepEqual(hintOn(ride("too_costly"), []).clues!.map(({ en }) => en), ["very", "too much", "it has become"]);
  const lines = [...PHRASES.map(({ intent }) => ride(intent)), order("coffee"), order("sugar")];
  for (const slots of lines) {
    const { clues } = hintOn(slots, []);
    assert.equal(clues!.length, answerOf(slots).length);
    for (const clue of clues!) for (const language of Object.keys(LANGUAGES) as Language[]) assert.ok(clue[language], `${answerOf(slots)} in ${language}`);
  }
});

test("when the line is one word, a hint takes away a wrong card, and never leaves only the answer", () => {
  const cards = cardsFor(order("pay"), orderOf("pay").says);
  const { clues, gone } = hintOn(order("pay"), cards);
  assert.equal(clues, null);
  assert.ok(gone && cards.includes(gone) && gone !== "eshtaaytu" && cards.length > 2);
  assert.equal(hintOn(order("pay"), ["bisi", "eshtaaytu"]).gone, null);
});

test("on their own, a hint gives every word and what it means, but not the order", () => {
  const { reply } = orderOf("sugar");
  assert.deepEqual(wordsOf(reply).map(({ roman }) => roman), ["haaki", "kadime", "sakkare", "swalpa"]);
  for (const line of [...PHRASES, ...ALL.map((id) => orderOf(id).reply)]) {
    const words = wordsOf(line);
    assert.ok(words.length > 0 && words.every(({ meaning }) => meaning.en), line.roman);
    assert.equal(new Set(words.map(({ kannada }) => kannada)).size, words.length, line.roman);
  }
});
