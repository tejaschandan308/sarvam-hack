import test from "node:test";
import assert from "node:assert/strict";
import { journeyOf, leftIn, withGo, type Best } from "../lib/journey.ts";
import { NEIGHBOURHOODS } from "../lib/neighbourhoods.ts";
import { hoodAt, hoodIndex, streetView } from "../components/street.ts";

const [first, second] = NEIGHBOURHOODS;

test("the whole street scrolls even on a fresh visit, including Safari overscroll", () => {
  assert.equal(hoodAt(0, 0), first.id);
  assert.equal(hoodAt(-600, 800), first.id);
  assert.equal(hoodAt(399, 800), first.id);
  assert.equal(hoodAt(400, 800), second.id);
  assert.equal(hoodAt(1500, 800), second.id);
  for (const { id } of NEIGHBOURHOODS) assert.equal(hoodAt(hoodIndex(id) * 800, 800), id);
  const fresh = streetView(journeyOf({}));
  assert.equal(fresh.done, 0);
  assert.equal(fresh.total, 4);
  for (const scene of first.scenes) assert.ok(fresh.canPlay(scene));
  for (const scene of second.scenes) assert.ok(!fresh.canPlay(scene));
  assert.ok(!fresh.canPlay("errand"));
});

test("count stops once, route to the unfinished one and unlock on the final line", () => {
  let best: Best = {};
  const [last, ...others] = first.scenes;
  for (const scene of others) {
    for (const id of leftIn(best, scene, 1)) best = withGo(best, scene, id, "memory", 1);
  }
  const [finalLine, ...rest] = leftIn(best, last, 1);
  for (const id of rest) best = withGo(best, last, id, "read", 2);
  const pending = journeyOf(best);
  assert.equal(pending.next, last);
  assert.equal(streetView(pending).done, 3);
  assert.ok(!streetView(pending).canPlay("fruit"));

  best = withGo(best, last, finalLine, "read", 3);
  const open = journeyOf(best);
  assert.equal(open.next, second.scenes[0]);
  const view = streetView(open);
  assert.equal(view.done, view.total);
  for (const scene of second.scenes) assert.ok(view.canPlay(scene));
  assert.ok(!view.canPlay("errand"));

  for (const scene of second.scenes) {
    for (const id of leftIn(best, scene, 1)) best = withGo(best, scene, id, "read", 4);
  }
  assert.ok(streetView(journeyOf(best)).canPlay("errand"));
});
