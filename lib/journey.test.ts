import assert from "node:assert/strict";
import { test } from "node:test";
import { ORDER_IDS } from "./coffee.ts";
import { bestBefore, introTo, journeyOf, merged, parseBest, placeOf, recapOf, startingHelp, withGo, type Best, type How } from "./journey.ts";
import { LESSON } from "./negotiate.ts";
import type { Event } from "./progress.ts";
import type { Scene } from "./scene.ts";

const all = { auto: LESSON as string[], coffee: ORDER_IDS as string[] };
let time = 0;
const play = (best: Best, scene: Scene, how: How, ids = all[scene]): Best => ids.reduce((so, id) => withGo(so, scene, id, how, ++time), best);
const at = (best: Best, scene: Scene) => {
  const { stage, count, total, isDone } = placeOf(best, scene);
  return `${stage} ${count}/${total}${isDone ? " done" : ""}`;
};

test("the suggested path takes each place through one stage before the next, in six steps", () => {
  let best: Best = {};
  const path = [];
  for (const how of ["read", "hint", "memory"] as const) {
    for (let i = 0; i < 2; i++) {
      const { next, places, done, total } = journeyOf(best);
      path.push(`${done}/${total} ${next} ${places[next].stage}`);
      best = play(best, next, how);
    }
  }
  assert.deepEqual(path, ["0/6 auto learn", "1/6 coffee learn", "2/6 auto hints", "3/6 coffee hints", "4/6 auto alone", "5/6 coffee alone"]);
  assert.equal(journeyOf(best).done, 6);
  // Then whichever was longest ago.
  assert.equal(journeyOf(best).next, "auto");
  assert.equal(journeyOf(play(best, "auto", "read")).next, "coffee");
});

test("reading the lines out three times gets nobody past learning them", () => {
  let best: Best = {};
  for (let i = 0; i < 3; i++) best = play(best, "auto", "read");
  assert.equal(at(best, "auto"), "hints 0/5");
});

test("agreeing at once finishes the ride, but not the stage", () => {
  const best = play({}, "auto", "read", ["destination", "accept"]);
  assert.equal(at(best, "auto"), "learn 2/5");
  assert.equal(journeyOf(best).next, "auto");
});

test("what they can already do from memory counts, and only what's left is asked of them", () => {
  const some = play(play({}, "coffee", "memory", ["sugar"]), "coffee", "read", ["coffee", "pay"]);
  assert.equal(at(some, "coffee"), "hints 1/3");
  assert.equal(at(play(some, "coffee", "memory", ["coffee", "pay"]), "coffee"), "alone 3/3 done");
});

test("needing help later never takes anything away", () => {
  const best = play({}, "auto", "memory");
  assert.equal(at(play(best, "auto", "read"), "auto"), "alone 5/5 done");
});

test("the coffee stall can come first", () => {
  const best = play({}, "coffee", "read");
  assert.deepEqual([at(best, "coffee"), journeyOf(best).next], ["hints 0/3", "auto"]);
});

test("a line starts with the help its stage promises, and never more", () => {
  assert.deepEqual((["read", "hint", "memory"] as const).map((how) => startingHelp(play({}, "auto", how), "auto", "meter", 2)), [1, 0, 0]);
  // Until it's been said here, that depends on the words.
  assert.deepEqual([startingHelp({}, "coffee", "sugar", 0), startingHelp({}, "coffee", "pay", 2)], [0, 2]);
});

test("the start and the end say what changes", () => {
  const before = placeOf({}, "auto");
  const goes = LESSON.map((id) => ({ id, how: "read" as const }));
  assert.match(introTo(before, true).en!, /Tap a dotted word/);
  assert.match(introTo(before, false).en!, /learn the lines/);
  assert.match(introTo(placeOf(play({}, "auto", "read", ["accept"]), "auto"), false).en!, /only where it's new/);
  const some = recapOf("auto", goes.slice(0, 2), before, placeOf(play({}, "auto", "read", ["destination", "too_costly"]), "auto"));
  assert.deepEqual([some.said.map(({ line }) => line.roman), some.ahead.en], [["Koramangala-kke hogbeku.", "Tumba jaasti aaytu!"], "Lines still to learn: 3"]);
  const learned = placeOf(play({}, "auto", "read"), "auto");
  assert.match(recapOf("auto", goes, before, learned).ahead.en!, /only a hint/);
  assert.match(recapOf("auto", goes, learned, learned).ahead.en!, /only a hint: 5/);
  assert.match(recapOf("auto", goes, learned, placeOf(play({}, "auto", "hint"), "auto")).ahead.en!, /on your own/);
  assert.match(recapOf("auto", goes, learned, placeOf(play({}, "auto", "memory"), "auto")).ahead.en!, /every line/);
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
  assert.equal(at(bestBefore(once, ["auto"]), "auto"), "hints 0/5");
  const twice = [...once, ...ride("b", "shown")];
  assert.equal(at(bestBefore(twice, ["auto"]), "auto"), "alone 0/5");
  assert.equal(at(bestBefore([...twice, ...ride("c", "none")], ["auto"]), "auto"), "alone 5/5 done");
});

test("orders finished in other words carry over too, and half a visit stays half", () => {
  const half = [...said("coffee", "a-1", ["beku"]), ...said("coffee", "a-2", ["swalpa", "kadime"], "none")];
  assert.equal(at(bestBefore(half, []), "coffee"), "learn 2/3");
  assert.equal(at(bestBefore([...half, ...said("coffee", "a-3", ["eshtu"])], ["coffee"]), "coffee"), "hints 1/3");
  assert.equal(at(bestBefore([], ["auto"]), "auto"), "learn 2/5");
});

test("two tabs keep whichever is further, and damage only loses the damaged part", () => {
  const both = merged(play({}, "auto", "read"), play({}, "auto", "memory", ["meter"]));
  assert.equal(both["auto/meter"].how, "memory");
  assert.equal(both["auto/accept"].how, "read");
  assert.equal(parseBest(null), null);
  assert.deepEqual(parseBest(JSON.stringify(both)), both);
  for (const damaged of ["{", "[]", "null", "3", '{"auto/meter":{"how":"well","time":1},"bus/meter":{"how":"read","time":1},"coffee/toString":{"how":"read","time":1},"auto/accept":3}']) assert.deepEqual(parseBest(damaged), {});
});
