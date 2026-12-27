import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import lines from "../content/way.json" with { type: "json" };
import { ORDER_IDS } from "./coffee.ts";
import { outcomeOf, settingOf } from "./rounds.ts";
import { answerStall, pickedAt, roundAt } from "./stall.ts";
import { idsIn } from "./words.ts";
import { TURN_IDS, TURNS } from "./way.ts";

const heard = (roman: string, outcome: "right" | "other") => ({ heard: roman, spoken: "", outcome, mistake: false });

test("guiding him home takes three lines and ends with his goodbye", () => {
  let done = 0;
  for (const [i, id] of TURN_IDS.entries()) {
    const answer = answerStall(done, pickedAt(done, "way"), true, [], "way");
    done = answer.done;
    assert.equal(answer.did, id);
    assert.equal(answer.next!.line.roman, i === 2 ? "Aaytu, matte sigona!" : roundAt(i + 1, "way").line.roman);
    assert.ok(answer.messages.every(({ scene }) => scene === "way"));
  }
  assert.equal(done, 3);
});

test("the wrong way doesn't move him on, or give the line away", () => {
  const { done, next, result, messages } = answerStall(1, heard("Balakke tirugi", "other"), false, [], "way");
  assert.equal(done, 1);
  assert.equal(next!.line.roman, "Daari heli.");
  assert.equal(result?.kind, "wrong");
  assert.deepEqual("feedback" in messages[0] && messages[0].feedback, { kind: "unchecked" });
});

test("turning right is understood, and isn't a left turn", () => {
  const verdict = { understood: true, inKannada: true, matchedReplyId: "right-turn", kannadaToRepeat: null } as Parameters<typeof outcomeOf>[1];
  assert.equal(outcomeOf("left", verdict), "other");
});

test("no round here shares a name with one at the stall, and each has its own setting", () => {
  assert.ok(TURN_IDS.every((id) => !(ORDER_IDS as string[]).includes(id)));
  assert.notEqual(settingOf("left"), settingOf("sugar"));
});

test("he never says the words you're about to need", () => {
  for (const { says, hint } of Object.values(TURNS)) {
    assert.ok(hint.every((word) => !idsIn(says.roman).includes(word)), says.roman);
  }
});

test("every line has saved audio, at both speeds", () => {
  for (const { id } of lines) for (const speed of ["", "-slow"]) assert.ok(existsSync(`public/audio/${id}${speed}.mp3`), id);
});
