import assert from "node:assert/strict";
import { test } from "node:test";
import { ORDER_IDS, orderOf } from "./coffee.ts";
import { helpFor, untaught, type Help } from "./help.ts";
import { hintFor, LESSON } from "./negotiate.ts";
import { PHRASES } from "./scene.ts";
import { idsIn } from "./words.ts";
import type { Event } from "./progress.ts";

let turn = 0;
const say = (roman: string, help: "none" | "shown" = "shown"): Event[] =>
  idsIn(roman).map((word) => ({ word, scene: "auto", turn: `v-${++turn}`, date: "2026-12-26", time: turn, kind: "said", help }));
const hear = (roman: string): Event[] =>
  idsIn(roman).map((word) => ({ word, scene: "auto", turn: `v-${++turn}`, date: "2026-12-26", time: turn, kind: "heard" }));
const LESS = "Swalpa kadime maadi.";
const HINT = ["swalpa", "kadime"];
const after = (...goes: ("none" | "shown")[]): Help => helpFor(goes.flatMap((help) => say(LESS, help)), HINT);

test("help fades a step at a time, and reading a line once isn't enough to take it all away", () => {
  assert.equal(helpFor(hear(LESS), HINT), 2);
  assert.deepEqual([after(), after("shown"), after("shown", "shown")], [2, 1, 0]);
});

test("a word that was never recalled gets its hint back as soon as it's needed", () => {
  assert.equal(after("shown", "shown", "shown"), 1);
  assert.equal(after("shown", "shown", "shown", "shown"), 0);
});

test("one go with help never counts against a word they've recalled, but two in a row bring the hint back", () => {
  assert.equal(after("none"), 0);
  assert.equal(after("none", "shown"), 0);
  assert.equal(after("none", "shown", "none", "shown"), 0);
  assert.equal(after("none", "shown", "shown"), 1);
  assert.equal(after("none", "shown", "shown", "none"), 0);
});

test("a line gets the help its least familiar word needs, wherever they said the others", () => {
  const events = [...say(LESS), ...say("Sakkare swalpa kadime haaki.")];
  assert.equal(helpFor(events, HINT), 0);
  assert.equal(helpFor(events, ["sakkare", "swalpa", "kadime"]), 1);
  assert.equal(helpFor(events, ["hogona"]), 2);
});

test("someone new always has the whole line or its new words in front of them", () => {
  let events: Event[] = [];
  const rounds = [...LESSON.map((intent) => PHRASES.find((phrase) => phrase.intent === intent)!).map((phrase) => ({ hint: hintFor(phrase), roman: phrase.roman })), ...ORDER_IDS.map(orderOf).map(({ hint, reply }) => ({ hint, roman: reply.roman }))];
  for (const { hint, roman } of rounds) {
    const fresh = untaught(events, [], roman);
    // Otherwise only the hint words can be left out, so those can't be new.
    assert.ok(helpFor(events, hint) === 2 || !fresh.some((id) => hint.includes(id)), roman);
    if (roman.startsWith("Sakkare")) assert.deepEqual(fresh, ["sakkare"]);
    events = [...events, ...say(roman)];
  }
});

test("a word they've met before or already said isn't new", () => {
  const before = hear("Meter haaki.");
  assert.deepEqual(untaught(before, before, "Sakkare swalpa kadime haaki."), ["sakkare", "swalpa", "kadime"]);
  assert.deepEqual(untaught(say(LESS), [], "Sakkare swalpa kadime haaki."), ["sakkare", "haaki"]);
  // Hearing it a moment ago isn't enough.
  assert.deepEqual(untaught(hear(LESS), [], LESS), ["swalpa", "kadime", "maadi"]);
});
