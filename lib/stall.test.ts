import assert from "node:assert/strict";
import { test } from "node:test";
import { answerStall, pickedAt, stallTask } from "./stall.ts";
import { tripTo } from "./trip.ts";

const at = (done: number) => ({ ...tripTo("coffee"), done });

const reply = (heard: string, outcome = "right", mistake = false) => ({ heard, spoken: "", outcome, reply: null, mistake }) as Parameters<typeof answerStall>[1];

test("three orders, and paying is the end of it", () => {
  const first = answerStall(at(0), reply("Ondu coffee kodi"), true, []);
  assert.deepEqual([first.trip.done, first.isDone, first.did, first.result.kind], [1, true, "coffee", "correct"]);
  assert.ok(first.result.pattern);
  const last = answerStall(at(2), reply("Eshtaaytu"), true, []);
  assert.deepEqual([last.trip.done, last.did, last.next?.isLast], [3, "pay", true]);
});

test("the wrong amount of sugar is understood, but the round goes on", () => {
  const miss = answerStall(at(1), reply("Sakkare beda", "none"), false, []);
  assert.deepEqual([miss.trip.done, miss.isDone, miss.did, miss.needsHelp, miss.result.kind], [1, false, null, true, "wrong"]);
  assert.equal(miss.understood!.transcript, "Sakkare beda");
  // Without the line in the conversation, because they're still working it out.
  assert.deepEqual(miss.messages[0].from === "you" && miss.messages[0].feedback, { kind: "unchecked" });
});

test("what he couldn't make out isn't called a mistake", () => {
  for (const outcome of ["unclear", "english"]) {
    const { result, understood } = answerStall(at(1), reply("hello", outcome), false, []);
    assert.deepEqual([result.kind, understood], ["unheard", null]);
  }
});

test("a small mistake is named, and still moves on", () => {
  const { result, isDone } = answerStall(at(1), reply("Sakkare swalpa kadime haaku", "right", true), false, []);
  assert.equal(isDone, true);
  assert.deepEqual(result.fix, { text: "fix-ending", word: { roman: "haaki", kannada: "ಹಾಕಿ" } });
});

test("an order they can't say now gets done all the same", () => {
  for (const done of [0, 1, 2]) {
    const { isDone, did, result } = answerStall(at(done), pickedAt(at(done)), false, []);
    assert.deepEqual([isDone, did, result.kind], [true, stallTask(at(done), []).id, "correct"]);
  }
});
