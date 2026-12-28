import assert from "node:assert/strict";
import { test } from "node:test";
import { mistakes, receipt } from "../app/turnMotion.ts";
import { slotsOf } from "../lib/build.ts";
import { NO_DEAL } from "../lib/deal.ts";
import { orderOf } from "../lib/rounds.ts";
import type { Stage } from "../lib/talk.ts";

const bus: Stage = {
  session: 2, turn: 1, scene: "bus", round: "fare", phase: "accepted", reply: "two",
  input: "cards", isHelped: true, money: 200,
  deal: { ...NO_DEAL, item: "ticket", quantity: 2, price: 40 },
};
const market: Stage = {
  ...bus, turn: 2, scene: "fruit", round: "pick", reply: "pay", money: 160, deal: NO_DEAL,
};

test("a payment animates the previous purchase with the new turn's signal", () => {
  const paid = receipt(bus, market)!;
  assert.equal(paid.scene, "bus");
  assert.equal(paid.turn, 2);
  assert.equal(paid.deal.quantity, 2);
  assert.equal(paid.deal.paid, 40);
  assert.equal(bus.deal.paid, null);
  assert.equal(market.deal.item, null);
  const from: Stage = { ...market, deal: { ...NO_DEAL, item: "orange", quantity: 2 } };
  const shop: Stage = { ...market, turn: 3, scene: "shop", round: "milk", money: 130 };
  assert.equal(receipt(from, shop)?.deal.item, "orange");
  assert.equal(receipt(from, shop)?.deal.paid, 30);
});

test("receipts never carry over on retry, restart, same scene or non-payment", () => {
  for (const to of [{ ...market, turn: 1 }, { ...market, session: 3 }, { ...market, money: 200 },
    { ...market, money: null }, { ...market, scene: bus.scene }]) {
    assert.equal(receipt(bus, to), null);
  }
});

test("a full first reset only highlights mistakes, including alternate valid cards", () => {
  const { reply, hint } = orderOf("pick", NO_DEAL);
  const slots = slotsOf(reply, hint);
  const cards = { slots, placed: ["kittale", "beku"], wrong: [0, 1] };
  assert.deepEqual(mistakes(cards, market), [1]);
  assert.deepEqual(mistakes({ ...cards, placed: ["beku", "kodi"] }, market), [0]);
  assert.deepEqual(mistakes({ ...cards, wrong: [] }, market), []);
  const deal = { ...NO_DEAL, twist: "stock" as const };
  const out = orderOf("pick", deal);
  assert.deepEqual(mistakes({ ...cards, slots: slotsOf(out.reply, out.hint), placed: ["sebu", "kodi"] },
    { round: "pick", deal }), [0]);
});
