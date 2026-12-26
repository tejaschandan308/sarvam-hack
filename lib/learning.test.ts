import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { examplesOf, placeFor } from "./examples.ts";
import { finish, finishedScenes, hear, progress, say, see, visit } from "./learning.ts";
import { finishedBefore, finishing, learned, nextScene, parse, parseFinished } from "./progress.ts";
import { idsIn } from "./words.ts";

const KEY = "swalpa:learning:v1";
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
  assert.deepEqual([placeFor("kadime"), placeFor("maadi")], ["coffee", "auto"]);
});

test("the street starts at the auto, then the coffee, then whichever was longest ago", () => {
  assert.equal(nextScene([]), "auto");
  assert.equal(nextScene(["auto"]), "coffee");
  assert.equal(nextScene(["coffee"]), "auto");
  assert.equal(nextScene(["auto", "coffee"]), "auto");
  assert.deepEqual(finishing(["auto", "coffee"], "auto"), ["coffee", "auto"]);
  assert.deepEqual(finishing(["auto"], "auto"), ["auto"]);
});

test("damaged progress on the street never breaks it", () => {
  assert.equal(parseFinished(null), null);
  assert.deepEqual(parseFinished('["coffee","auto"]'), ["coffee", "auto"]);
  assert.deepEqual(parseFinished('["bus","coffee","coffee",3]'), ["coffee"]);
  for (const damaged of ["{", "{}", "null", ""]) assert.deepEqual(parseFinished(damaged), []);
});

test("a ride or an order finished before this was saved still counts, and half of one doesn't", () => {
  const orders = 3;
  visit("auto");
  say("Koramangalakke hogbeku.");
  say("Swalpa kadime maadi.");
  visit("coffee");
  say("Ondu coffee kodi.");
  say("Sakkare swalpa kadime haaki.");
  assert.deepEqual(finishedBefore(progress(), orders), []);
  say("Eshtaaytu?");
  assert.deepEqual(finishedBefore(progress(), orders), ["coffee"]);
  visit("auto");
  say("Sari, hogona.");
  assert.deepEqual(finishedBefore(progress(), orders), ["auto", "coffee"]);
});

test("half a visit is never taken for a finished one", () => {
  visit("coffee");
  say("Ondu coffee kodi.");
  say("Sakkare swalpa kadime haaki.");
  say("Swalpa.", { isDone: false });
  assert.deepEqual(finishedScenes(), []);
});

test("finishing is saved once, and carries on when the browser won't save", () => {
  store.set("swalpa:finished:v1", "[]");
  finish("coffee");
  finish("coffee");
  assert.equal(store.get("swalpa:finished:v1"), '["coffee"]');
  isBlocked = true;
  finish("auto");
  assert.deepEqual(finishedScenes(), ["coffee", "auto"]);
});

test("a reply that got nowhere is noted, and what was on screen still counts afterwards", () => {
  visit("coffee");
  see(["sakkare", "swalpa"]);
  say("Sakkare beda.", { isDone: false });
  assert.deepEqual(levels(), { sakkare: "practised", beda: "recalled" });
  say("Sakkare swalpa kadime haaki.");
  assert.equal(levels().swalpa, "practised");
});
