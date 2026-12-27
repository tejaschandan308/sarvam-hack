import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import lines from "../content/house.json" with { type: "json" };
import { CHORE_IDS, CHORES } from "./house.ts";
import { ROUNDS, settingOf } from "./rounds.ts";
import { answerStall, pickedAt } from "./stall.ts";
import { idsIn } from "./words.ts";

test("talking to your house help takes three lines and ends with her goodbye", () => {
  let done = 0;
  for (const id of CHORE_IDS) {
    const answer = answerStall(done, pickedAt(done, "house"), true, [], "house");
    done = answer.done;
    assert.equal(answer.did, id);
    if (done === CHORE_IDS.length) assert.equal(answer.next!.line.roman, "Dhanyavaada! Naale barteeni.");
  }
});

test("she never says the words you're about to need", () => {
  for (const { says, missed, hint } of Object.values(CHORES)) {
    for (const { roman } of [says, ...Object.values(missed).map(({ answer }) => answer)]) assert.ok(!hint.some((word) => idsIn(roman).includes(word)), roman);
  }
});

test("no two rounds share a name, and she isn't taken for a driver or a coffee seller", () => {
  const all = Object.values(ROUNDS).flat();
  assert.equal(new Set(all).size, all.length);
  assert.match(settingOf("clean").role, /house helper/);
});

test("every line has saved audio, at both speeds", () => {
  for (const { id } of lines) for (const speed of ["", "-slow"]) assert.ok(existsSync(`public/audio/${id}${speed}.mp3`), id);
});
