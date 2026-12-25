import assert from "node:assert/strict";
import { test } from "node:test";
import coffee from "../content/coffee.json" with { type: "json" };
import { HINT_WORDS, ORDER_IDS, orderOf } from "./coffee.ts";
import { DRIVER_LINES, driverLine, LESSON, type Move } from "./negotiate.ts";
import { FARES, OPENING_LINE, PHRASES } from "./scene.ts";
import { word, wordsFor, wordsIn } from "./words.ts";

const plain = (text: string) => text.replace(/[^\p{L}\p{M}]/gu, "");

test("every word of every line can be tapped, and matches the Kannada", () => {
  const his = FARES.flatMap((fare) => (Object.keys(DRIVER_LINES) as Move[]).map((move) => driverLine(move, fare)));
  const atTheStall = coffee.map(({ text, roman }) => ({ kannada: text, roman }));
  for (const line of [OPENING_LINE, ...PHRASES, ...his, ...atTheStall]) {
    const words = wordsIn(line.roman);
    for (const { text, word } of words) assert.ok(word, `"${text}" in "${line.roman}" has no meaning`);
    assert.equal(words.map((each) => each.text).join(" "), line.roman);
    assert.equal(plain(words.map((each) => each.word!.kannada).join("")), plain(line.kannada), line.roman);
  }
});

test("a price is one word, and an unknown word has no meaning", () => {
  const words = wordsIn("Sari, innoora aivattu rupaayi. Bengaluru");
  assert.deepEqual(words.map((each) => each.word?.english), ["okay", "250", "rupees", undefined]);
  assert.equal(wordsIn("innooru rupaayi")[0].word?.english, "200");
});

test("each round teaches words that you then use, and none twice", () => {
  const taught = new Set<string>();
  for (const intent of LESSON) {
    const words = wordsFor(intent).map((each) => each.roman);
    const reply = PHRASES.find((phrase) => phrase.intent === intent)!.roman.toLowerCase();
    assert.ok(words.some((roman) => reply.includes(roman)), intent);
    for (const roman of words) {
      assert.ok(!taught.has(roman), roman);
      taught.add(roman);
    }
  }
});

test("the coffee rounds only teach words they use", () => {
  for (const id of ORDER_IDS) {
    const { says, reply, words } = orderOf(id);
    const used = wordsIn(`${says.roman} ${reply.roman}`).map((each) => each.word!.kannada);
    for (const roman of words) assert.ok(used.includes(word(roman).kannada), `${id} ${roman}`);
  }
  for (const roman of HINT_WORDS) assert.ok(word(roman).english);
});
