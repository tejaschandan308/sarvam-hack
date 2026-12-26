import assert from "node:assert/strict";
import { test } from "node:test";
import { ORDER_IDS, orderOf } from "./coffee.ts";
import { helpFor, toTeach, type Help, type Yours } from "./help.ts";
import { guide, LESSON, NEW_GAME, yoursFor } from "./negotiate.ts";
import { PHRASES, type Intent } from "./scene.ts";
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
const ride = (intent: Intent) => yoursFor(PHRASES.find((phrase) => phrase.intent === intent)!);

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

test("someone new is taught every word before they have to say it, and no more than four at once", () => {
  let events: Event[] = [];
  const rounds: Yours[] = [
    ...LESSON.map(ride),
    ...ORDER_IDS.map(orderOf).map(({ listenFor, hint, reply }) => ({ listenFor, hint, roman: reply.roman })),
  ];
  const taught = new Set<string>();
  for (const round of rounds) {
    const words = toTeach(events, [], round);
    assert.ok(words.length <= 4, words.join());
    for (const word of words) taught.add(word);
    for (const word of idsIn(round.roman)) assert.ok(taught.has(word), `${round.roman} ${word}`);
    events = [...events, ...say(round.roman)];
  }
});

test("every line they can pick from the menu is taught too, and the coffee stall works before any ride", () => {
  for (const { intent, roman } of PHRASES) assert.deepEqual(toTeach([], [], { ...ride(intent), listenFor: [] }), idsIn(roman), roman);
  const { listenFor, hint, reply } = orderOf("sugar");
  assert.deepEqual(toTeach([], [], { listenFor, hint, roman: reply.roman }).sort(), ["haaki", "kadime", "sakkare", "swalpa"]);
});

test("next time nothing they know is taught again, but what they never got to say is", () => {
  const first = [...hear("Heli, ellige hogbeku?"), ...say("Koramangala-kke hogbeku."), ...hear("Tumba jaasti aaytu!")];
  assert.deepEqual(toTeach(first, first, yoursFor(guide(NEW_GAME))), []);
  assert.deepEqual(toTeach(first, first, ride("too_costly")), ["tumba", "jaasti", "aaytu"]);
  // They say it their own way, without the last word. One look at that was enough.
  const own = [...first, ...say("tumba jaasti")];
  assert.deepEqual(toTeach(own, own, ride("too_costly")), []);
});
