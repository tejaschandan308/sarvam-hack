import assert from "node:assert/strict";
import { test } from "node:test";
import { slipped } from "./help.ts";
import type { Event } from "./progress.ts";

const after = (...goes: ("none" | "shown")[]): boolean =>
  slipped("kadime", goes.map((help, i): Event => ({ word: "kadime", scene: "auto", turn: `v-${i + 1}`, date: "2026-12-26", time: i + 1, kind: "said", help })));

test("one go with help never counts against a word they've recalled, but two in a row do", () => {
  assert.equal(after("none"), false);
  assert.equal(after("none", "shown"), false);
  assert.equal(after("none", "shown", "none", "shown"), false);
  assert.equal(after("none", "shown", "shown"), true);
  assert.equal(after("none", "shown", "shown", "none"), false);
});

test("a word that was never recalled can't slip", () => {
  assert.equal(after(), false);
  assert.equal(after("shown", "shown", "shown"), false);
});
