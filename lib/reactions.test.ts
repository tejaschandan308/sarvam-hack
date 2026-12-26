import assert from "node:assert/strict";
import { test } from "node:test";
import type { Move } from "./negotiate.ts";
import { gestureFor, reactionTo } from "./reactions.ts";

const MOVES: Move[] = ["quote", "drop", "hold", "repeat", "lowball", "last_price", "not_kannada", "unclear", "ask_destination", "deal", "leave"];

test("he never laughs at a mistake", () => {
  const laughs = (...how: Parameters<typeof reactionTo>) => Object.values(reactionTo(...how)).includes("laugh");
  // A silly offer is good Kannada, and it's funny.
  for (const move of MOVES.filter((each) => each !== "lowball")) {
    assert.ok(!laughs(move, true, false), move);
    // A deal always works.
    if (move !== "deal") assert.ok(!laughs(move, false, true), move);
  }
});

test("he nods when it worked, shakes his head when it didn't, and tilts it when he's lost", () => {
  assert.equal(reactionTo("drop", true, true).gesture, "nod");
  // His last price can be good news too.
  assert.equal(reactionTo("last_price", true, true).gesture, "nod");
  assert.equal(reactionTo("last_price", false, true).gesture, "shake");
  assert.equal(reactionTo("repeat", false, true).gesture, "shake");
  assert.equal(reactionTo("unclear", false, true).gesture, "tilt");
  assert.equal(reactionTo("not_kannada", false, true).gesture, "tilt");
});

test("the coffee seller nods at the right line, and tilts his head only when he didn't catch it", () => {
  assert.equal(gestureFor("right"), "nod");
  for (const outcome of ["unclear", "english"] as const) assert.equal(gestureFor(outcome), "tilt");
  for (const outcome of ["none", "more", "other"] as const) assert.equal(gestureFor(outcome), "shake");
});
