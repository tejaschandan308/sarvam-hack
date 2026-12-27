import assert from "node:assert/strict";
import { test } from "node:test";
import { LANGUAGES } from "./explain.ts";
import { hintFor } from "./negotiate.ts";
import { PATTERNS, patternFor } from "./patterns.ts";
import type { Event } from "./progress.ts";
import { orderOf, ROUNDS } from "./rounds.ts";
import { PHRASES, type Scene } from "./scene.ts";
import { idsIn, quoting } from "./words.ts";

const said = (word: string, turn: string, scene: Scene = "auto"): Event => ({ kind: "said", help: "shown", word, scene, turn, date: "2026-12-26", time: 1 });

test("a pattern comes up the first two times they use it in a place, and then no more", () => {
  const words = ["meter", "haaki"];
  assert.match(patternFor("meter", words, "auto", [])!.en!, /\[haaki\]/);
  assert.ok(patternFor("meter", words, "auto", [said("haaki", "a-1"), said("haaki", "b-1", "coffee")]));
  assert.equal(patternFor("meter", words, "auto", [said("haaki", "a-1"), said("haaki", "b-1")]), null);
});

test("it's only about words they really used", () => {
  assert.equal(patternFor("sugar", ["sakkare", "maadi"], "coffee", []), null);
  assert.equal(patternFor("accept", ["sari", "hogona"], "auto", []), null);
});

test("every pattern quotes its own words, in every language, and can be shown in any letters", () => {
  for (const [id, words] of Object.entries(PATTERNS)) {
    for (const { name, meanings } of Object.values(LANGUAGES)) {
      const quotes = [...meanings.patterns[id].matchAll(/\[([^\]]+)\]/g)].flatMap(([, quoted]) => idsIn(quoted));
      assert.deepEqual(quotes, words, `${name} ${id}`);
      assert.doesNotMatch(quoting(meanings.patterns[id], "kannada"), /undefined|\[/, `${name} ${id}`);
    }
  }
});

test("a pattern never gives away the next round", () => {
  for (const [did, words] of Object.entries(PATTERNS)) {
    const place = Object.values(ROUNDS).find((ids) => (ids as readonly string[]).includes(did));
    const at = place?.findIndex((id) => id === did) ?? -1;
    const next = place ? place.slice(at + 1, at + 2).flatMap((id) => orderOf(id).hint) : PHRASES.filter(({ intent }) => intent !== did).flatMap(hintFor);
    for (const word of words!) assert.ok(!next.includes(word), `${did} shows ${word}`);
  }
});
