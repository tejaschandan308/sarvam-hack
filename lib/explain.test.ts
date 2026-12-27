import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import coffee from "../content/coffee.json" with { type: "json" };
import house from "../content/house.json" with { type: "json" };
import way from "../content/way.json" with { type: "json" };
import { problems } from "./draft.ts";
import { explain, LANGUAGES, text } from "./explain.ts";
import { DRIVER_LINES, driverLine, type Said } from "./negotiate.ts";
import { OPENING_LINE, PHRASES } from "./scene.ts";
import { word } from "./words.ts";

const { en } = LANGUAGES;

test("every line and word has an English meaning, and none is left over", () => {
  for (const line of [OPENING_LINE, ...PHRASES, ...Object.values(DRIVER_LINES)]) assert.ok(line.meaning.en, line.roman);
  const expected = ["auto/opening", ...PHRASES.map(({ intent }) => `auto/reply-${intent}`), ...Object.keys(DRIVER_LINES).map((move) => `auto/${move}`), ...[...coffee, ...way, ...house].map(({ id }) => id)];
  assert.deepEqual(Object.keys(en.meanings.lines).sort(), expected.sort());
  for (const id of Object.keys(en.meanings.words)) assert.ok(word(id).kannada, id);
  for (const id of Object.keys(en.meanings.notes)) assert.ok(word(id).kannada, id);
});

test("other languages use the same ids, and keep every blank and no sample price", () => {
  for (const { name, meanings } of Object.values(LANGUAGES)) {
    for (const kind of ["words", "lines", "tasks", "notes", "patterns", "screen"] as const) {
      for (const [id, text] of Object.entries(meanings[kind])) {
        assert.ok(Object.hasOwn(en.meanings[kind], id), `${name} ${id}`);
        assert.deepEqual(problems(en.meanings[kind][id], text), [], `${name} ${id}`);
      }
    }
  }
});

const LETTERS = { en: /[a-z0-9]/i, hi: /\p{Script=Devanagari}/u, ta: /\p{Script=Tamil}/u, te: /\p{Script=Telugu}/u, ml: /\p{Script=Malayalam}/u };

test("every language explains everything, in its own letters", () => {
  for (const [language, letters] of Object.entries(LETTERS)) {
    const { meanings } = LANGUAGES[language as keyof typeof LETTERS];
    for (const kind of ["words", "lines", "tasks", "notes", "patterns", "screen"] as const) {
      for (const id of Object.keys(en.meanings[kind])) {
        const text = meanings[kind][id] ?? "";
        assert.match(text, letters, `${language} ${kind} ${id}`);
        // Drafts sometimes leave a word in the wrong script. The marks for soft Tamil sounds are Tamil in every language.
        for (const [other, theirs] of Object.entries(LETTERS)) {
          if (other !== "en" && other !== language && id !== "soft-letters") assert.doesNotMatch(text, theirs, `${language} ${kind} ${id}`);
        }
      }
    }
  }
});

test("a price is filled in, and English covers a language's gaps", () => {
  assert.equal(driverLine("drop", 150).meaning.en, "Alright fine, give me ₹150.");
  assert.equal(driverLine("drop", 150).meaning.hi, "चलिए ठीक है, ₹150 दीजिए।");
  assert.equal(explain({ en: "less" }, "hi"), "less");
  assert.equal(explain({ hi: "कम", en: "less" }, "hi"), "कम");
  assert.equal(explain({}, "en"), "");
});

test("a deal at 170 says 170 in every language, from his last offer to the receipt", () => {
  const moves = (Object.keys(DRIVER_LINES) as Said[]).filter((move) => DRIVER_LINES[move].meaning.en!.includes("{fare}"));
  assert.ok(moves.includes("drop") && moves.includes("deal"));
  const shown = [
    ...moves.map((move) => driverLine(move, 170).meaning),
    ...(["agreed", "deal-at", "you-paid", "choice-accept", "last-chance"] as const).map((id) => text(id, { fare: "₹170" })),
  ];
  for (const meaning of shown) {
    for (const language of Object.keys(LANGUAGES)) {
      assert.deepEqual(meaning[language as keyof typeof meaning]?.match(/₹?\d+/g), ["₹170"], `${language}: ${meaning.en}`);
    }
  }
});

test("the app's own words are filled in, in every language", () => {
  const priceDown = text("price-down", { before: "₹250", fare: "₹220" });
  assert.equal(priceDown.en, "The price came down from ₹250 to ₹220.");
  assert.equal(priceDown.hi, "दाम ₹250 से घटकर ₹220 हो गया।");
  for (const words of Object.values(priceDown)) assert.match(words, /₹250.*₹220/);
});

test("no screen has English written into it", () => {
  for (const file of [...readdirSync("components").map((name) => `components/${name}`), "app/page.tsx"]) {
    // Only the test page uses this one.
    if (!file.endsWith(".tsx") || file.endsWith("HoldToTalk.tsx")) continue;
    const code = readFileSync(file, "utf8").replace(/\/\*[^]*?\*\/|\/\/ .*/g, "");
    const written = [
      ...code.matchAll(/>\s*([A-Z][\w',.!?₹ ]*)\s*</g),
      ...code.matchAll(/(?:aria-label|title|alt|note)=["`]([^"`]+)/g),
      ...code.matchAll(/["`]([A-Z][a-z']+ [a-z][^"`]*)["`]/g),
    ];
    assert.deepEqual(written.map(([, words]) => words), [], file);
  }
});

test("no screen has a word's meaning written into it", () => {
  const meanings = Object.values(en.meanings.lines).filter((text) => !text.includes("{fare}"));
  for (const file of [...readdirSync("components").map((name) => `components/${name}`), "app/page.tsx"]) {
    const code = readFileSync(file, "utf8");
    for (const text of meanings) assert.ok(!code.includes(text), `${file}: ${text}`);
    assert.ok(!/meaning\.en\b|\.english\b/.test(code), file);
  }
});
