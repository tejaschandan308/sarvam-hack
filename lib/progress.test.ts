import assert from "node:assert/strict";
import { test } from "node:test";
import { add, dayOf, learned, parse, type Event } from "./progress.ts";

const at = (day: number, hour = 12) => new Date(2026, 11, day, hour).getTime();
const event = (word: string, about: Partial<Event>, time = at(25)): Event =>
  ({ word, scene: "auto", turn: "a-1", date: dayOf(time), time, kind: "heard", ...about }) as Event;
const heard = (word: string, time?: number, scene: Event["scene"] = "auto") => event(word, { scene }, time);
const said = (word: string, help: "none" | "shown", turn = "a-1", time?: number) => event(word, { kind: "said", help, turn } as Partial<Event>, time);
const levelOf = (events: Event[], word: string) => learned(events).find((each) => each.word === word)?.level;

test("help on screen makes it practised, and memory makes it recalled", () => {
  assert.equal(levelOf([heard("kadime")], "kadime"), "heard");
  assert.equal(levelOf([heard("kadime"), said("kadime", "shown")], "kadime"), "practised");
  assert.equal(levelOf([said("kadime", "none")], "kadime"), "recalled");
});

test("needing help later never takes a level away", () => {
  assert.equal(levelOf([said("kadime", "none"), said("kadime", "shown", "b-1", at(26)), heard("kadime", at(27))], "kadime"), "recalled");
});

test("a word is saved once a day for each place, and a repeated callback changes nothing", () => {
  let events = add([], [heard("eshtu"), heard("eshtu", at(25, 13)), heard("eshtu", at(25), "coffee")]);
  assert.equal(events.length, 2);
  assert.equal(learned(events)[0].time, at(25, 13));
  events = add(events, [said("eshtu", "shown")]);
  assert.deepEqual(add(events, [said("eshtu", "none")]), events);
  assert.equal(add(events, [heard("eshtu", at(26))]).length, 4);
});

test("the day changes at midnight on this device", () => {
  assert.equal(dayOf(new Date(2026, 11, 25, 23, 59).getTime()), "2026-12-25");
  assert.equal(dayOf(new Date(2026, 11, 26, 0, 0).getTime()), "2026-12-26");
  const words = learned([heard("sari", at(25, 23)), heard("banni", at(26, 0))]);
  assert.deepEqual(words.map(({ word, date }) => [word, date]), [["banni", "2026-12-26"], ["sari", "2026-12-25"]]);
});

test("what was saved survives a round trip, and damage only loses the damaged part", () => {
  const events = [heard("sari"), said("hogona", "shown")];
  assert.deepEqual(parse(JSON.stringify(events)), events);
  assert.deepEqual(parse(JSON.stringify([...events, null, 3, { word: "x" }, { ...events[1], help: "maybe" }])), events);
  for (const broken of [null, "", "{", "{}", "7"]) assert.deepEqual(parse(broken), []);
});
