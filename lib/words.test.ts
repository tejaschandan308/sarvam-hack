import assert from "node:assert/strict";
import { test } from "node:test";
import coffee from "../content/coffee.json" with { type: "json" };
import house from "../content/house.json" with { type: "json" };
import way from "../content/way.json" with { type: "json" };
import { ORDER_IDS } from "./coffee.ts";
import { orderOf } from "./rounds.ts";
import { DRIVER_LINES, driverLine, hintFor, type Said } from "./negotiate.ts";
import { FARES, OPENING_LINE, PHRASES } from "./scene.ts";
import { idsHeard, idsIn, isWord, wordsIn } from "./words.ts";

const plain = (text: string) => text.replace(/[^\p{L}\p{M}]/gu, "");

test("every word of every line can be tapped, and matches the Kannada", () => {
  const his = FARES.flatMap((fare) => (Object.keys(DRIVER_LINES) as Said[]).map((move) => driverLine(move, fare)));
  const atTheStall = [...coffee, ...way, ...house].map(({ text, roman }) => ({ kannada: text, roman }));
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

test("a hint is part of your line, but not something they've just said", () => {
  const rides = PHRASES.map((phrase) => ({ says: phrase.intent === "destination" ? OPENING_LINE : driverLine("drop", 200), hint: hintFor(phrase), roman: phrase.roman }));
  const orders = ORDER_IDS.map(orderOf).map(({ says, reply, hint }) => ({ says, hint, roman: reply.roman }));
  for (const { says, hint, roman } of [...rides, ...orders]) {
    assert.ok(hint.length > 0, roman);
    for (const id of hint) assert.ok(idsIn(roman).includes(id), `${roman} ${id}`);
    // He asks about the sugar, so that one can't be helped.
    assert.deepEqual(hint.filter((id) => idsIn(says.roman).includes(id) && id !== "sakkare"), [], roman);
  }
});
