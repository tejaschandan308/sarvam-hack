import assert from "node:assert/strict";
import { test } from "node:test";
import { sceneAction } from "../app/turnMotion.ts";
import { moveOn, orderIn, shownDeal, tripTo } from "../lib/trip.ts";

function sequence(scene: "coffee" | "house" | "way", twist: "right" | "ahead" | null = null) {
  let trip = tripTo(scene, twist);
  const view = () => sceneAction({ scene, turn: trip.done, deal: shownDeal(trip) });
  const actions = [view()];
  for (const step of trip.steps) {
    const reply = orderIn(trip).replies.find(r => r.intent === "right");
    assert.ok(reply, step);
    trip = moveOn(trip, reply.id).trip;
    actions.push(view());
  }
  return actions;
}

test("the seller waits for an order and serves after the sugar request, only once", () => {
  assert.deepEqual(sequence("coffee"), ["waiting", "sugar", "served", "served"]);
});

test("the turn sign waits for the direction and the auto follows the actual route", () => {
  assert.deepEqual(sequence("way"), ["parked", "straight", "left", "stop"]);
  assert.deepEqual(sequence("way", "right"), ["parked", "straight", "right", "stop"]);
  assert.deepEqual(sequence("way", "ahead"), ["parked", "straight", "left", "ahead"]);
});

test("Lakshmi thanks the learner only after the day off is agreed", () => {
  assert.deepEqual(sequence("house"), [undefined, "clean", "time", "thanks"]);
});
