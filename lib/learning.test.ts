import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { examplesOf, placeFor } from "./examples.ts";
import { achieve as achieveWith, bestSoFar, finishVisit, hear, parseVisits, progress, say, see, visit, visitsSoFar } from "./learning.ts";
import { learned, parse, parseFinished } from "./progress.ts";
import { cluesOf, type Level } from "./journey.ts";
import type { Scene } from "./scene.ts";
import { idsIn } from "./words.ts";

const KEY = "swalpa:learning:v1";
const LINES = "swalpa:lines:v1";
const store = new Map<string, string>();
let isBlocked = false;
const guard = () => {
  if (isBlocked) throw new Error("blocked");
};
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (key: string) => (guard(), store.get(key) ?? null),
    setItem: (key: string, value: string) => (guard(), void store.set(key, value)),
  },
});
/** The usual line, wherever it is. */
const achieve = (id: string, about: { level: Level; isOwn: boolean }) => {
  const scene: Scene = ["coffee", "sugar", "pay"].includes(id) ? "coffee" : "auto";
  return achieveWith(id, { ...about, clues: cluesOf(scene, id) });
};
const levels = () => Object.fromEntries(learned(parse(store.get(KEY) ?? null)).map(({ word, level }) => [word, level]));

beforeEach(() => {
  store.clear();
  isBlocked = false;
  visit(null);
});

test("nothing is noted outside a conversation", () => {
  hear("ಸರಿ, ಹೋಗೋಣ.");
  say("Sari, hogona.");
  assert.equal(store.size, 0);
});

test("a line that plays is heard, without its price or words you already knew", () => {
  visit("auto");
  hear("ಸರಿ ಬಿಡಿ, ಇನ್ನೂರ ಇಪ್ಪತ್ತು ರೂಪಾಯಿ ಕೊಡಿ.");
  hear("ಮೀಟರ್ ಹಾಕಿ.");
  assert.deepEqual(Object.keys(levels()).sort(), ["bidi", "haaki", "kodi", "rupaayi", "sari"]);
});

test("the sugar round from memory: his own word doesn't count, the borrowed phrase does", () => {
  visit("coffee");
  see(idsIn("Sakkare eshtu haakli?"));
  say("Sakkare swalpa kadime haaki.");
  assert.deepEqual(levels(), { sakkare: "practised", swalpa: "recalled", kadime: "recalled", haaki: "recalled" });
});

test("after a hint the same words are only practised, and the next round starts clean", () => {
  visit("coffee");
  see(["sakkare", "swalpa", "kadime"]);
  say("Sakkare swalpa kadime haaki.");
  assert.equal(levels().kadime, "practised");
  say("Swalpa kadime maadi.");
  assert.equal(levels().kadime, "recalled");
});

test("reading a word in My Kannada right before the visit is help too", () => {
  visit("coffee", ["swalpa", "kadime"]);
  say("Ondu coffee kodi.");
  say("Sakkare swalpa kadime haaki.");
  assert.deepEqual([levels().kadime, levels().haaki], ["practised", "recalled"]);
});

test("only the words they said count, however Sarvam spells them", () => {
  visit("coffee");
  say("Sakkare kammi maadi anna.");
  assert.deepEqual(Object.keys(levels()).sort(), ["maadi", "sakkare"]);
  visit("auto");
  say("Koramangala-ಕ್ಕೆ ಹೋಗ್ಬೇಕು. Koramangalakke hogabeku");
  say("tumba jasti aytu");
  say("Eshtaayitu?");
  for (const word of ["koramangala-kke", "hogbeku", "tumba", "jaasti", "aaytu", "eshtaaytu"]) assert.equal(levels()[word], "recalled", word);
});

test("a guess at a misheard phrase is never called recalled", () => {
  visit("auto");
  say("ಮೀಟರ್ ಹಾಕಿ. Meter haaki.", { isGuess: true });
  assert.deepEqual(levels(), { haaki: "practised" });
});

test("progress carries on when the browser won't save", () => {
  visit("auto");
  isBlocked = true;
  hear("ಸರಿ, ಹೋಗೋಣ.");
  assert.ok(progress().some(({ word }) => word === "hogona"));
});

test("examples only come from places they've met the word, and never give an answer away", () => {
  const romans = (word: string, scenes: any[], said: any[] = []) => examplesOf({ word, scenes, said }).map(({ line }) => line.roman);
  assert.deepEqual(romans("kadime", ["auto"], ["auto"]), ["Swalpa kadime maadi."]);
  assert.deepEqual(romans("kadime", ["auto", "coffee"], ["auto", "coffee"]), ["Swalpa kadime maadi.", "Sakkare swalpa kadime haaki."]);
  assert.deepEqual(romans("sakkare", ["coffee"]), ["Sakkare eshtu haakli?"]);
  assert.deepEqual([placeFor("kadime", ["auto", "coffee"]), placeFor("maadi", ["auto", "coffee"])], ["coffee", "auto"]);
  // Never somewhere that isn't open yet.
  assert.deepEqual([placeFor("kittale", ["auto", "coffee"]), placeFor("kittale", ["auto", "fruit"])], ["auto", "fruit"]);
});

test("damaged progress from before lines were saved never breaks it", () => {
  assert.equal(parseFinished(null), null);
  assert.deepEqual(parseFinished('["coffee","auto"]'), ["coffee", "auto"]);
  assert.deepEqual(parseFinished('["train","coffee","coffee",3]'), ["coffee"]);
  for (const damaged of ["{", "{}", "null", ""]) assert.deepEqual(parseFinished(damaged), []);
});

test("a reply that got nowhere is noted, and what was on screen still counts afterwards", () => {
  visit("coffee");
  see(["sakkare", "swalpa"]);
  say("Sakkare beda.", { isDone: false });
  assert.deepEqual(levels(), { sakkare: "practised", beda: "recalled" });
  say("Sakkare swalpa kadime haaki.");
  assert.equal(levels().swalpa, "practised");
});

test("a line counts for the level it was said at, and the last one takes saying it without reading it", () => {
  visit("coffee");
  assert.equal(achieve("coffee", { level: 1, isOwn: true }), "read");
  say("Ondu coffee kodi.");
  see(idsIn("Sakkare eshtu haakli?"));
  // His own word is always there, so it doesn't give the line away.
  assert.equal(achieve("sugar", { level: 3, isOwn: true }), "memory");
  say("Sakkare kammi maadi.");
  // Read in the menu.
  see(["eshtaaytu"]);
  assert.equal(achieve("pay", { level: 3, isOwn: true }), "hint");
  assert.deepEqual(Object.values(JSON.parse(store.get(LINES)!)).map(({ how }: any) => how), ["read", "memory", "hint"]);
});

test("cards are fine at the last level, but the words were still on the screen", () => {
  visit("auto");
  see(["swalpa", "kadime", "maadi", "rupaayi"], true);
  assert.equal(achieve("ask_reduce", { level: 3, isOwn: true }), "memory");
  say("Swalpa kadime maadi.");
  assert.equal(levels().kadime, "practised");
});

test("going on without speaking gets a line through the first two levels, and not the last", () => {
  visit("auto");
  assert.deepEqual(([1, 2, 3] as const).map((level) => achieve("meter", { level, isOwn: false })), ["read", "hint", "hint"]);
});

test("lines are remembered until you leave when the browser won't save", () => {
  visit("auto");
  isBlocked = true;
  achieve("accept", { level: 3, isOwn: true });
  assert.equal(bestSoFar()["auto/accept"].how, "memory");
});

test("anyone who had been somewhere before visits were counted gets something different the next time", () => {
  visit("coffee");
  achieve("coffee", { level: 1, isOwn: false });
  assert.equal(visitsSoFar().coffee, 1);
  finishVisit("coffee");
  finishVisit("errand");
  assert.deepEqual([visitsSoFar().coffee, visitsSoFar().errand], [2, 1]);
  // Somewhere new, the lines they've just said don't count as an earlier visit.
  visit("fruit");
  achieveWith("pick", { level: 1, isOwn: false, clues: [] });
  finishVisit("fruit");
  assert.equal(visitsSoFar().fruit, 1);
});

test("damaged visits are left out, and the good ones are kept", () => {
  assert.deepEqual(parseVisits('{"way":2,"fruit":-1,"shop":"3","bus":1.5,"errand":1}'), { way: 2, errand: 1 });
  for (const bad of [null, "", "{", "null", "[2]", "7"]) assert.deepEqual(parseVisits(bad), {});
});

test("fruit bought with cards counts for the first two levels, never as said on their own", () => {
  visit("fruit");
  const clues = ["baalehannu"];
  assert.deepEqual(([1, 2, 3] as const).map((level) => achieveWith("pick", { level, isOwn: false, clues })), ["read", "hint", "hint"]);
  assert.equal(achieveWith("pick", { level: 3, isOwn: true, clues }), "memory");
  // Doing it with cards again later takes nothing away.
  achieveWith("pick", { level: 1, isOwn: false, clues });
  assert.equal(bestSoFar()["fruit/pick"].how, "memory");
});
