import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import lines from "../content/coffee.json" with { type: "json" };
import { BEAT, outcomeOf } from "./coffee.ts";
import { decide, type Speech } from "./judge.ts";

const hear = (said: string, reply: string, kannada: Speech["kannada"] = "correct", understood = true) =>
  outcomeOf(decide(BEAT, said, { reply, understood, emotion: "none", reaction: "" }, { soundsLike: "none", kannada }));

test("only asking for less sugar gets you the coffee", () => {
  assert.equal(hear("Sakkare kammi haaki", "less"), "less");
  assert.equal(hear("Jaasti sakkare beda anna", "not-much"), "less");
  assert.equal(hear("Sakkare beda", "none"), "none");
  assert.equal(hear("Innu sakkare haaki", "more"), "more");
});

test("no sugar never counts as less sugar", () => {
  assert.notEqual(hear("Sakkare beda", "less"), "less");
});

test("don't put sugar means no sugar", () => {
  assert.equal(hear("Sakkare haakbedi", "none"), "none");
  assert.notEqual(hear("Sakkare haakbedi", "more"), "more");
});

test("other replies are told apart", () => {
  assert.equal(hear("Coffee eshtu?", "none-of-these"), "other");
  assert.equal(hear("Less sugar please", "less", "none"), "english");
  assert.equal(hear("Gaadi mara sakke", "none-of-these", "wrong", false), "unclear");
});

test("every coffee line has its saved audio", () => {
  for (const { id } of lines) {
    for (const file of [id, `${id}-slow`]) assert.ok(existsSync(`public/audio/${file}.mp3`), file);
  }
});
