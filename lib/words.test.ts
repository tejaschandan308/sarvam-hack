import assert from "node:assert/strict";
import { test } from "node:test";
import coffee from "../content/coffee.json" with { type: "json" };
import { ORDER_IDS, orderOf } from "./coffee.ts";
import { DRIVER_LINES, driverLine, yoursFor, type Move } from "./negotiate.ts";
import { FARES, OPENING_LINE, PHRASES } from "./scene.ts";
import { idsHeard, idsIn, isWord, wordsIn } from "./words.ts";

const plain = (text: string) => text.replace(/[^\p{L}\p{M}]/gu, "");

test("every word of every line can be tapped, and matches the Kannada", () => {
  const his = FARES.flatMap((fare) => (Object.keys(DRIVER_LINES) as Move[]).map((move) => driverLine(move, fare)));
  const atTheStall = coffee.map(({ text, roman }) => ({ kannada: text, roman }));
  for (const line of [OPENING_LINE, ...PHRASES, ...his, ...atTheStall]) {
    const words = wordsIn(line.roman);
    for (const { text, word } of words) assert.ok(word, `"${text}" in "${line.roman}" has no meaning`);
    assert.equal(words.map((each) => each.text).join(" "), line.roman);
    for (const { word } of words) assert.ok(word!.meaning.en, word!.roman);
    assert.equal(plain(words.map((each) => each.word!.kannada).join("")), plain(line.kannada), line.roman);
    // Hearing it, reading it and saying it all have to lead to the same words.
    assert.deepEqual(idsIn(line.kannada), idsIn(line.roman), line.roman);
    const plainId = (id: string) => id.split(":")[0];
    assert.deepEqual(idsHeard(line.roman.replace(/[^\p{L}\s-]/gu, "")).filter(isWord), [...new Set(idsIn(line.roman).map(plainId))], line.roman);
  }
});

test("a price is one word, and an unknown word has no meaning", () => {
  const words = wordsIn("Sari, innoora aivattu rupaayi. Bengaluru");
  assert.deepEqual(words.map((each) => each.word?.meaning.en), ["okay", "250", "rupees", undefined]);
  assert.equal(wordsIn("innooru rupaayi")[0].word?.meaning.en, "200");
});

test("a hint is part of your line, but never something they say first", () => {
  const rides = PHRASES.map((phrase) => ({ says: phrase.intent === "destination" ? [OPENING_LINE] : FARES.flatMap((fare) => [driverLine("quote", fare), driverLine("drop", fare)]), ...yoursFor(phrase) }));
  const orders = ORDER_IDS.map(orderOf).map(({ says, reply, listenFor, hint }) => ({ says: [says], listenFor, hint, roman: reply.roman }));
  for (const { says, listenFor, hint, roman } of [...rides, ...orders]) {
    const theirs = says.flatMap((line) => idsIn(line.roman));
    assert.ok(hint.length > 0, roman);
    for (const id of hint) assert.ok(idsIn(roman).includes(id), `${roman} ${id}`);
    for (const id of listenFor) assert.ok(theirs.includes(id), `${roman} ${id}`);
    // He asks about the sugar, so that one can't be helped.
    if (listenFor.length > 0 || roman.startsWith("Tumba")) assert.deepEqual(hint.filter((id) => theirs.includes(id) && id !== "sakkare"), [], roman);
  }
});
