import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { ORDER_IDS } from "./coffee.ts";
import { hasPrice, LINES } from "./lines.ts";
import { beatOf, orderOf, outcomeOf, type OrderId } from "./rounds.ts";
import { decide, type Speech } from "./judge.ts";

const hear = (said: string, reply: string, kannada: Speech["kannada"] = "correct", understood = true, order: OrderId = "sugar") =>
  outcomeOf(order, decide(beatOf(order), said, { reply, understood, emotion: "none", reaction: "" }, { soundsLike: "none", kannada }), said).outcome;

test("only asking for less sugar ends the sugar round", () => {
  assert.equal(hear("Sakkare kammi haaki", "less"), "right");
  assert.equal(hear("Jaasti sakkare beda anna", "not-much"), "right");
  assert.equal(hear("Sakkare beda", "none"), "none");
  assert.equal(hear("Innu sakkare haaki", "more"), "more");
});

test("no sugar never counts as less sugar", () => {
  assert.notEqual(hear("Sakkare beda", "less"), "right");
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

test("turning coffee down is not ordering it", () => {
  assert.equal(hear("Ondu coffee kodi", "order", "correct", true, "coffee"), "right");
  assert.equal(hear("Coffee beda", "order", "correct", true, "coffee"), "other");
  assert.equal(hear("Eshtaaytu", "how-much", "correct", true, "pay"), "right");
});

test("every way a round can go wrong has an answer, and its own line is right", () => {
  for (const id of ORDER_IDS) {
    const { replies, reply, missed } = orderOf(id);
    for (const outcome of new Set([...replies.map((each) => each.intent), "other", "unclear", "english"] as const)) {
      assert.ok(outcome === "right" || missed[outcome], `${id} ${outcome}`);
    }
    assert.equal(replies[0].kn, reply.kannada);
    assert.equal(replies[0].intent, "right");
  }
});

test("every line has saved audio, at both speeds, unless there's a price in it", () => {
  for (const { id, text } of LINES) {
    if (hasPrice(text)) continue;
    for (const file of [id, `${id}-slow`]) assert.ok(existsSync(`public/audio/${file}.mp3`), file);
  }
});
