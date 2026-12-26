import assert from "node:assert/strict";
import { test } from "node:test";
import { countsOf, detailOf, notebookOf } from "./notebook.ts";
import { dayOf, type Event } from "./progress.ts";

const now = Date.now();
const event = (word: string, kind: "heard" | "none" | "shown", turn: string, time = now): Event => ({
  word, scene: "auto", turn, date: dayOf(time), time, ...(kind === "heard" ? { kind } : { kind: "said" as const, help: kind }),
});

test("needing help twice in a row asks for another go, and never takes the level away", () => {
  const recalled = [event("kadime", "none", "a-1")];
  const once = [...recalled, event("kadime", "shown", "b-1")];
  const twice = [...once, event("kadime", "shown", "c-1")];
  const entry = (events: Event[]) => notebookOf(events).words[0];
  assert.deepEqual([entry(once).level, entry(once).needsRevision], ["recalled", false]);
  assert.deepEqual([entry(twice).level, entry(twice).needsRevision], ["recalled", true]);
  assert.equal(entry([...twice, event("kadime", "none", "d-1")]).needsRevision, false);
});

test("the counts say what they can do alone and what to go over", () => {
  const { words, today } = notebookOf([
    event("sari", "heard", "a-1"),
    event("swalpa", "shown", "a-2"),
    event("hogona", "none", "a-3", now - 3 * 86_400_000),
    event("kadime", "none", "a-1"), event("kadime", "shown", "b-1"), event("kadime", "shown", "c-1"),
    event("gone", "none", "a-1"),
  ]);
  assert.deepEqual(words.map(({ id }) => id).sort(), ["hogona", "kadime", "sari", "swalpa"]);
  assert.deepEqual(countsOf(words), { alone: 1, practise: 2 });
  assert.deepEqual(countsOf(today), { alone: 0, practise: 2 });
});

test("everything on a word's page counts as just read", () => {
  const { shown } = detailOf("kadime", [event("kadime", "shown", "a-1")]);
  for (const word of ["kadime", "swalpa", "maadi"]) assert.ok(shown.includes(word), word);
});
