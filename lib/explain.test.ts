import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import coffee from "../content/coffee.json" with { type: "json" };
import { explain, LANGUAGES } from "./explain.ts";
import { DRIVER_LINES, driverLine } from "./negotiate.ts";
import { OPENING_LINE, PHRASES } from "./scene.ts";
import { word } from "./words.ts";

const { en } = LANGUAGES;

test("every line and word has an English meaning, and none is left over", () => {
  for (const line of [OPENING_LINE, ...PHRASES, ...Object.values(DRIVER_LINES)]) assert.ok(line.meaning.en, line.roman);
  const expected = ["auto/opening", ...PHRASES.map(({ intent }) => `auto/reply-${intent}`), ...Object.keys(DRIVER_LINES).map((move) => `auto/${move}`), ...coffee.map(({ id }) => id)];
  assert.deepEqual(Object.keys(en.meanings.lines).sort(), expected.sort());
  for (const id of Object.keys(en.meanings.words)) assert.ok(word(id).kannada, id);
  for (const id of Object.keys(en.meanings.notes)) assert.ok(word(id).kannada, id);
});

test("other languages use the same ids and keep the price", () => {
  for (const { name, meanings } of Object.values(LANGUAGES)) {
    for (const kind of ["words", "lines", "tasks", "notes"] as const) {
      for (const [id, text] of Object.entries(meanings[kind])) {
        assert.ok(Object.hasOwn(en.meanings[kind], id), `${name} ${id}`);
        assert.equal(text.includes("{fare}"), en.meanings[kind][id].includes("{fare}"), `${name} ${id}`);
      }
    }
  }
});

test("Hindi explains everything, in Devanagari", () => {
  const { meanings } = LANGUAGES.hi;
  for (const kind of ["words", "lines", "tasks", "notes"] as const) {
    for (const id of Object.keys(en.meanings[kind])) assert.match(meanings[kind][id] ?? "", /\p{Script=Devanagari}/u, `${kind} ${id}`);
  }
});

test("a price is filled in, and English covers a language's gaps", () => {
  assert.equal(driverLine("drop", 150).meaning.en, "Alright fine, give me ₹150.");
  assert.equal(driverLine("drop", 150).meaning.hi, "चलिए ठीक है, ₹150 दीजिए।");
  assert.equal(explain({ en: "less" }, "hi"), "less");
  assert.equal(explain({ hi: "कम", en: "less" }, "hi"), "कम");
  assert.equal(explain({}, "en"), "");
});

test("no screen has a word's meaning written into it", () => {
  const meanings = Object.values(en.meanings.lines).filter((text) => !text.includes("{fare}"));
  for (const file of [...readdirSync("components").map((name) => `components/${name}`), "app/page.tsx"]) {
    const code = readFileSync(file, "utf8");
    for (const text of meanings) assert.ok(!code.includes(text), `${file}: ${text}`);
    assert.ok(!/meaning\.en\b|\.english\b/.test(code), file);
  }
});
