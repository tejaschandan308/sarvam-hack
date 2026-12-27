import assert from "node:assert/strict";
import { test } from "node:test";
import coffee from "../content/coffee.json" with { type: "json" };
import house from "../content/house.json" with { type: "json" };
import way from "../content/way.json" with { type: "json" };
import { inDevanagari } from "./devanagari.ts";
import { LANGUAGES } from "./explain.ts";
import { DRIVER_LINES, driverLine, type Said } from "./negotiate.ts";
import { spelled } from "./scripts.ts";
import { FARES, OPENING_LINE, PHRASES } from "./scene.ts";
import { word, wordsIn } from "./words.ts";

test("Kannada is written the way a Hindi reader would say it", () => {
  assert.equal(inDevanagari("ಸ್ವಲ್ಪ ಕಡಿಮೆ ಮಾಡಿ."), "स्वल्पा कडिमे माडि।");
  assert.equal(inDevanagari("ಹೇಳಿ, ಎಲ್ಲಿಗೆ ಹೋಗ್ಬೇಕು?"), "हेलि, एल्लिगे होग्बेकु?");
  assert.equal(inDevanagari("ಬೇಡ"), "बेडा");
  assert.equal(inDevanagari("ನಮ್ ಕಾಫಿ ಫೇಮಸ್!"), "नम कॉफ़ी फ़ेमस!");
});

test("only Kannada is changed, and nothing Kannada is left", () => {
  assert.equal(inDevanagari("150 ರೂಪಾಯಿ okay-ನಾ?"), "150 रूपायि okay-ना?");
  for (const id of Object.keys(LANGUAGES.en.meanings.words)) {
    assert.match(inDevanagari(word(id).kannada), /^[\u0900-\u097f]+$/, id);
  }
});

test("a line comes in the letters they picked, and in English ones when there's no Kannada to go by", () => {
  const line = { roman: "Meter haaki.", kannada: "ಮೀಟರ್ ಹಾಕಿ." };
  assert.equal(spelled(line, "latin"), "Meter haaki.");
  assert.equal(spelled(line, "devanagari"), "मीटर हाकि।");
  assert.equal(spelled(line, "kannada"), "ಮೀಟರ್ ಹಾಕಿ.");
  assert.equal(spelled({ roman: "One coffee", kannada: "" }, "devanagari"), "One coffee");
});

test("every line has the same words in both spellings, so each one can be tapped", () => {
  const lines = [
    OPENING_LINE,
    ...PHRASES,
    ...(Object.keys(DRIVER_LINES) as Said[]).flatMap((move) => FARES.map((fare) => driverLine(move, fare))),
    ...[...coffee, ...way, ...house].map(({ text, roman }) => ({ kannada: text, roman })),
  ];
  const ids = (text: string) => wordsIn(text).map(({ word }) => word && (word.id ?? "price"));
  for (const { roman, kannada } of lines) assert.deepEqual(ids(kannada), ids(roman), roman);
});
