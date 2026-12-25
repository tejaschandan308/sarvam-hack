import assert from "node:assert/strict";
import { test } from "node:test";
import { matchPhrase } from "./match.ts";
import { PHRASES } from "./scene.ts";

const heard = (transcript: string) => matchPhrase(transcript, PHRASES)?.intent ?? null;
const line = (roman: string) => ({ roman, kannada: "", english: "" });

test("a phrase heard slightly wrong still counts", () => {
  for (const said of ["Meter haaki.", "Meter hockey.", "Meter Haki", "Peter Haki."]) {
    assert.equal(heard(said), "meter", said);
  }
  assert.equal(heard("Tumba jaasti aaytu."), "too_costly");
  assert.equal(heard("Swalpa kadime maadi."), "ask_reduce");
  assert.equal(heard("Beda bidi, bere auto nodthini."), "walk_away");
});

test("something else is not forced into a phrase", () => {
  for (const said of ["", "Hockey.", "Haaki.", "Mr. Hockey.", "How much for Koramangala?", "Meter beda."]) {
    assert.equal(heard(said), null, said);
  }
});

test("opposites and different prices never match", () => {
  assert.equal(matchPhrase("Vijayanagar hogbeda", [line("Vijayanagar hogbeku")]), null);
  assert.equal(matchPhrase("Vijayanagar barteera", [line("Vijayanagar barteeni")]), null);
  assert.equal(matchPhrase("Meter illa", [line("Meter ille")]), null);
  assert.equal(matchPhrase("Nooraaruvattu kodteeni", [line("Nooraivattu kodteeni")]), null);
  assert.ok(matchPhrase("Nooraivattu kodthini", [line("Nooraivattu kodteeni")]));
});
