import assert from "node:assert/strict";
import { test } from "node:test";
import { problems, restore, withSamples } from "./draft.ts";

const DROP = "Alright fine, give me {fare}.";

test("a price goes out as a sample and comes back as a blank", () => {
  assert.equal(withSamples(DROP), "Alright fine, give me ₹150.");
  for (const [came, back] of [
    ["சரி, ₹150 கொடுங்கள்.", "சரி, {fare} கொடுங்கள்."],
    ["சரி, ரூபாய் 150 கொடுங்கள்.", "சரி, {fare} கொடுங்கள்."],
    ["సరే, 150 రూపాయలు ఇవ్వండి.", "సరే, {fare} ఇవ్వండి."],
    ["ठीक है, 150 रुपये दीजिए।", "ठीक है, {fare} दीजिए।"],
  ]) {
    assert.equal(restore(DROP, came), back);
    assert.deepEqual(problems(DROP, back), []);
  }
});

test("a sample price that stays in a line is a problem", () => {
  // Written in a way we can't put back, so every ride would say 150.
  for (const came of ["சரி, 150-ஐ கொடுங்கள்.", "సరే, 150 రూపాయలకు రండి.", "ठीक है, १५० दीजिए।"]) {
    const found = problems(DROP, restore(DROP, came));
    assert.ok(found.includes("lost {fare}"), came);
    assert.ok(found.some((each) => each.startsWith("added ")), came);
  }
  // The blank came back, but so did the sample.
  assert.deepEqual(problems(DROP, "{fare}, ₹150 கொடுங்கள்."), ["added 150"]);
  // Said in words, so only the missing blank gives it away.
  assert.deepEqual(problems(DROP, "சரி, நூற்றைம்பது ரூபாய் கொடுங்கள்."), ["lost {fare}"]);
});

test("a line's own numbers may stay, and quotes have to", () => {
  assert.deepEqual(problems("I'll give you 150 rupees.", "150 ரூபாய் கொடுக்கிறேன்."), []);
  assert.deepEqual(problems("20", "இருபது"), []);
  assert.deepEqual(problems("[Kadime] means less.", "Kadime என்றால் குறைவு."), ["lost [Kadime]"]);
});
