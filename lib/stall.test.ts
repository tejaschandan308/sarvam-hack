import assert from "node:assert/strict";
import { test } from "node:test";
import type { Event } from "./progress.ts";
import type { Scene } from "./scene.ts";
import { answerStall, pickedAt, stallTask } from "./stall.ts";

const said = (word: string, scene: Scene): Event => ({ kind: "said", help: "none", word, scene, turn: "a-1", date: "2026-12-26", time: 1 });
const reply = (heard: string, outcome = "right", mistake = false) => ({ heard, spoken: "", outcome, mistake }) as Parameters<typeof answerStall>[1];

test("three orders, and paying is the end of it", () => {
  const first = answerStall(0, reply("Ondu coffee kodi"), 2, []);
  assert.deepEqual([first.done, first.isDone, first.did, first.result.kind], [1, true, "coffee", "correct"]);
  assert.ok(first.result.pattern);
  const last = answerStall(2, reply("Eshtaaytu"), 2, []);
  assert.deepEqual([last.done, last.did, last.next?.isLast], [3, "pay", true]);
});

test("the wrong amount of sugar is understood, but the round goes on", () => {
  const miss = answerStall(1, reply("Sakkare beda", "none"), 0, []);
  assert.deepEqual([miss.done, miss.isDone, miss.did, miss.needsHelp, miss.result.kind], [1, false, null, true, "wrong"]);
  assert.equal(miss.understood!.transcript, "Sakkare beda");
  // Without the line in the conversation, because they're still working it out.
  assert.deepEqual(miss.messages[0].from === "you" && miss.messages[0].feedback, { kind: "unchecked" });
});

test("what he couldn't make out isn't called a mistake", () => {
  for (const outcome of ["unclear", "english"]) {
    const { result, understood } = answerStall(1, reply("hello", outcome), 1, []);
    assert.deepEqual([result.kind, understood], ["unheard", null]);
  }
});

test("a small mistake is named, and still moves on", () => {
  const { result, isDone } = answerStall(1, reply("Sakkare swalpa kadime haaku", "right", true), 1, []);
  assert.equal(isDone, true);
  assert.deepEqual(result.fix, { text: "fix-ending", word: { roman: "haaki", kannada: "ಹಾಕಿ" } });
});

test("it says so when they've used the sugar words with Manju", () => {
  assert.equal(stallTask(1, []).isFamiliar, false);
  assert.equal(stallTask(1, [said("swalpa", "auto"), said("kadime", "auto")]).isFamiliar, true);
  assert.equal(stallTask(1, [said("swalpa", "coffee"), said("kadime", "coffee")]).isFamiliar, false);
});

test("picking the words of an order gets it done", () => {
  for (const done of [0, 1, 2]) {
    const { isDone, did, result } = answerStall(done, pickedAt(done), 1, []);
    assert.deepEqual([isDone, did, result.kind], [true, stallTask(done, []).id, "correct"]);
  }
});
