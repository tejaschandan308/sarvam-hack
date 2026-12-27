import assert from "node:assert/strict";
import { test } from "node:test";
import { bestBefore, journeyOf, leftIn, levelEnd, levelFor, merged, parseBest, placeOf, takeawayOf, withGo, type Best, type How, type Level } from "./journey.ts";
import { hoodOf } from "./neighbourhoods.ts";
import { LESSON } from "./negotiate.ts";
import type { Event } from "./progress.ts";
import { SCENES } from "./progress.ts";
import { ROUNDS } from "./rounds.ts";
import type { Scene } from "./scene.ts";

const all: Record<Scene, readonly string[]> = { auto: LESSON, ...ROUNDS };
let time = 0;
const play = (best: Best, scene: Scene, how: How, ids: readonly string[] = all[scene]): Best => ids.reduce((so, id) => withGo(so, scene, id, how, ++time), best);
const at = (best: Best, scene: Scene) => {
  const { number, count, total, isDone } = placeOf(best, scene);
  return `${number}: ${count}/${total}${isDone ? " done" : ""}`;
};

test("the suggested path takes each neighbourhood through one level before the next, with the errand once in between", () => {
  let best: Best = {};
  let errands = 0;
  const path = [];
  for (let i = 0; i < 22; i++) {
    const { next, places } = journeyOf(best, errands);
    path.push(next === "errand" ? next : `${next} ${places[next].number}`);
    if (next === "errand") errands++;
    else best = play(best, next, (["read", "hint", "memory"] as const)[places[next].number - 1]);
  }
  const level = (n: number) => ["auto", "coffee", "way", "house", "fruit", "shop", "bus"].map((scene) => `${scene} ${n}`);
  assert.deepEqual(path, [...level(1), "errand", ...level(2), ...level(3)]);
  const { done, total, next } = journeyOf(best, errands);
  assert.deepEqual([done, total], [21, 21]);
  // Then whichever was longest ago.
  assert.equal(next, "auto");
  assert.equal(journeyOf(play(best, "auto", "read"), errands).next, "coffee");
});

test("Jayanagar opens after the four introductions, however they were done, and never closes", () => {
  let best: Best = {};
  for (const scene of ["house", "auto", "way"] as const) best = play(best, scene, "memory");
  assert.deepEqual([journeyOf(best).hoods, journeyOf(best).next], [["koramangala"], "coffee"]);
  // Half an introduction isn't one.
  best = play(best, "coffee", "read", ["coffee", "sugar"]);
  assert.deepEqual(journeyOf(best).hoods, ["koramangala"]);
  best = play(best, "coffee", "read", ["pay"]);
  const open = journeyOf(best);
  assert.deepEqual([open.hoods, open.next, open.isErrandOpen], [["koramangala", "jayanagar"], "fruit", false]);
  assert.deepEqual(journeyOf(play(best, "auto", "read")).hoods, ["koramangala", "jayanagar"]);
});

test("someone who had finished everything before Jayanagar was there keeps it all, and has it open", () => {
  let best: Best = {};
  for (const scene of ["auto", "coffee", "way", "house"] as const) best = play(best, scene, "memory");
  const saved = parseBest(JSON.stringify(best))!;
  assert.deepEqual(saved, best);
  const { hoods, next, places } = journeyOf(saved);
  assert.deepEqual([hoods.length, next], [2, "fruit"]);
  for (const scene of SCENES) assert.equal(places[scene].isDone, hoodOf(scene) === "koramangala", scene);
});

test("reading the lines out three times gets nobody past learning them", () => {
  let best: Best = {};
  for (let i = 0; i < 3; i++) best = play(best, "auto", "read");
  assert.equal(at(best, "auto"), "2: 0/5");
});

test("agreeing at once finishes the ride, but not the level", () => {
  const best = play({}, "auto", "read", ["destination", "accept"]);
  assert.equal(at(best, "auto"), "1: 2/5");
  assert.equal(journeyOf(best).next, "auto");
});

test("what they can already say on their own counts, and only what's left is asked of them", () => {
  const some = play(play({}, "coffee", "memory", ["sugar"]), "coffee", "read", ["coffee", "pay"]);
  assert.equal(at(some, "coffee"), "2: 1/3");
  assert.equal(at(play(some, "coffee", "memory", ["coffee", "pay"]), "coffee"), "3: 3/3 done");
});

test("needing help later never takes anything away", () => {
  const best = play({}, "auto", "memory");
  assert.equal(at(play(best, "auto", "read"), "auto"), "3: 5/5 done");
});

test("the coffee stall can come first", () => {
  const best = play({}, "coffee", "read");
  assert.deepEqual([at(best, "coffee"), journeyOf(best).next], ["2: 0/3", "auto"]);
});

test("a level opens once the one before it is done, and stays open", () => {
  const states = (best: Best) => placeOf(best, "auto").levels.map(({ state }) => state).join(" ");
  assert.equal(states({}), "now locked locked");
  assert.equal(states(play({}, "auto", "read", LESSON.slice(1))), "now locked locked");
  assert.equal(states(play({}, "auto", "read")), "done now locked");
  assert.equal(states(play({}, "auto", "hint")), "done done now");
  assert.equal(states(play(play({}, "auto", "memory"), "auto", "read")), "done done done");
});

test("a line is played at the level they picked, but one they've never said is shown first", () => {
  const best = play({}, "auto", "memory");
  assert.deepEqual(([1, 2, 3] as Level[]).map((level) => levelFor(best, "auto", "meter", level)), [1, 2, 3]);
  // From the menu, and in none of the levels.
  assert.equal(levelFor(best, "auto", "offer", 3), 1);
  assert.equal(levelFor(play(best, "auto", "read", ["offer"]), "auto", "offer", 3), 2);
});

test("the end of a level says it's done once, and otherwise what's left", () => {
  const learned = play({}, "auto", "read");
  assert.deepEqual(levelEnd("auto", 1, {}, learned), { number: 1, isNew: true, left: [] });
  assert.deepEqual(levelEnd("auto", 1, learned, learned), { number: 1, isNew: false, left: [] });
  const some = play(learned, "auto", "hint", ["destination", "too_costly", "ask_reduce", "accept"]);
  assert.deepEqual(leftIn(some, "auto", 2), ["meter"]);
  const { isNew, left } = levelEnd("auto", 2, learned, some);
  assert.deepEqual([isNew, left.map(({ en }) => en)], [false, ["Put the meter on."]]);
});

test("one thing to take away, only from what they said, and a different one each time", () => {
  const take = (best: Best, said: readonly string[], level: Level = 1) => takeawayOf("auto", [...said], level, best)?.line.roman;
  const learned = play({}, "auto", "read");
  assert.equal(take(learned, all.auto), "Swalpa kadime");
  assert.equal(take(play({}, "auto", "read", ["destination", "accept"]), ["destination", "accept"]), "Hogbeku");
  assert.equal(take({}, []), undefined);
  assert.equal(take(learned, all.auto, 2), "Haaki");
});

test("the takeaway never gives away a line they're about to say on their own", () => {
  // Next is the coffee stall, on their own, where less sugar takes the same words.
  const others = SCENES.filter((scene) => scene !== "coffee").reduce((so, scene) => play(so, scene, "memory"), {} as Best);
  const best = play(others, "coffee", "hint");
  const { next, places } = journeyOf(best, 1);
  assert.deepEqual([next, places.coffee.number], ["coffee", 3]);
  for (const level of [1, 2, 3] as const) {
    const { words } = takeawayOf("auto", [...all.auto], level, best, 1)!;
    assert.ok(!words.includes("swalpa") && !words.includes("kadime"));
  }
});

const said = (scene: Scene, turn: string, words: string[], help: "none" | "shown" = "shown"): Event[] =>
  words.map((word) => ({ kind: "said", help, word, scene, turn, date: "2026-12-26", time: ++time }));

test("earlier progress carries over, as far as they'd really got", () => {
  assert.deepEqual(bestBefore([], []), {});
  const ride = (visit: string, help: "none" | "shown") => [
    ...said("auto", `${visit}-1`, ["koramangala-kke", "hogbeku"], help), ...said("auto", `${visit}-2`, ["jaasti", "aaytu"], help),
    ...said("auto", `${visit}-3`, ["swalpa", "kadime", "maadi"], help), ...said("auto", `${visit}-4`, ["haaki"], help),
    ...said("auto", `${visit}-5`, ["sari", "hogona"], help),
  ];
  const once = ride("a", "shown");
  assert.equal(at(bestBefore(once, ["auto"]), "auto"), "2: 0/5");
  const twice = [...once, ...ride("b", "shown")];
  assert.equal(at(bestBefore(twice, ["auto"]), "auto"), "3: 0/5");
  assert.equal(at(bestBefore([...twice, ...ride("c", "none")], ["auto"]), "auto"), "3: 5/5 done");
});

test("orders finished in other words carry over too, and half a visit stays half", () => {
  const half = [...said("coffee", "a-1", ["beku"]), ...said("coffee", "a-2", ["swalpa", "kadime"], "none")];
  assert.equal(at(bestBefore(half, []), "coffee"), "1: 2/3");
  assert.equal(at(bestBefore([...half, ...said("coffee", "a-3", ["eshtu"])], ["coffee"]), "coffee"), "2: 1/3");
  assert.equal(at(bestBefore([], ["auto"]), "auto"), "1: 2/5");
});

test("two tabs keep whichever is further, and damage only loses the damaged part", () => {
  const both = merged(play({}, "auto", "read"), play({}, "auto", "memory", ["meter"]));
  assert.equal(both["auto/meter"].how, "memory");
  assert.equal(both["auto/accept"].how, "read");
  assert.equal(parseBest(null), null);
  assert.deepEqual(parseBest(JSON.stringify(both)), both);
  for (const damaged of ["{", "[]", "null", "3", '{"auto/meter":{"how":"well","time":1},"train/meter":{"how":"read","time":1},"coffee/toString":{"how":"read","time":1},"auto/accept":3}']) assert.deepEqual(parseBest(damaged), {});
});
