import assert from "node:assert/strict";
import { test } from "node:test";
import { createChime, createReplyGate } from "../app/replyCue.ts";
import { NO_DEAL } from "../lib/deal.ts";
import type { Result, Stage } from "../lib/talk.ts";
import { REACT_MS } from "../lib/reactions.ts";

const reply = (patch: Partial<Stage> = {}, kind: Result["kind"] = "correct") => ({
  stage: {
    session: 1, turn: 1, scene: "fruit", round: "count", phase: "accepted", reply: "apple",
    input: "voice", isHelped: false, deal: NO_DEAL, money: null, ...patch,
  } satisfies Stage,
  result: { kind, text: {} }, speaking: null, mic: { state: "idle" as const },
  reaction: { first: "listen", then: "listen" } as const,
  task: { cards: null },
});

test("count an answer once even after a retry, a replay or a change of scene on an errand", () => {
  const take = createReplyGate();
  assert.equal(take(reply({ turn: 0, phase: "asking" }), true), null);
  assert.equal(take(reply(), true)?.cue, "solo");
  for (const phase of ["retry", "unheard", "accepted", "complete"] as const) {
    assert.equal(take(reply({ phase, scene: "shop" }), true), null);
  }
  assert.equal(take(reply({ turn: 2, scene: "shop" }), true)?.cue, "solo");
  assert.equal(take(reply({ session: 2 }), true)?.cue, "solo");
  take(null, true);
  assert.equal(take(reply({ session: 2, scene: "auto" }), true)?.cue, "solo");
});

test("cards and hints are guided, never independent recall", () => {
  assert.equal(createReplyGate()(reply({ input: "cards" }), true)?.cue, "guided");
  assert.equal(createReplyGate()(reply({ isHelped: true }), true)?.cue, "guided");
});

test("silence stays silent when the user unmutes, closes the menu or stops a voice", () => {
  const take = createReplyGate();
  assert.equal(take(reply(), false), null);
  assert.equal(take(reply(), true), null);
  assert.equal(take({ ...reply({ turn: 2 }), speaking: "ಹೌದು" }, true), null);
  assert.equal(take(reply({ turn: 2 }), true), null);
});

test("the microphone and checking take priority, including on the final reply", () => {
  const take = createReplyGate();
  for (const phase of ["checking", "listening", "retry", "unheard"] as const) {
    assert.equal(take(reply({ phase }), true), null);
  }
  const end = reply({ phase: "complete" });
  for (const state of ["starting", "recording", "thinking"] as const) {
    assert.equal(take({ ...end, mic: { state } }, true), null);
  }
  assert.equal(take(end, true)?.cue, "finish");
  assert.equal(take(end, true), null);
});

test("no victory on a failed ride, a correction, a retry or a missed recording", () => {
  for (const kind of ["better", "wrong", "unheard"] as const) {
    assert.equal(createReplyGate()(reply({ phase: "complete" }, kind), true), null);
  }
  const auto = { phase: "complete", scene: "auto" } as const;
  assert.equal(createReplyGate()(reply(auto), true), null);
  assert.equal(createReplyGate()(reply({ ...auto, deal: { ...NO_DEAL, paid: 200 } }), true)?.cue, "finish");
});

test("two wrong guesses on the same turn each get one retry cue, then a fresh success", () => {
  const take = createReplyGate();
  const guess = () => reply({ turn: 0, phase: "retry" }, "wrong");
  const first = guess();
  const a = take(first, true);
  assert.equal(a?.cue, "retry");
  assert.equal(take({ ...first }, true), null);
  const b = take(guess(), true);
  assert.equal(b?.cue, "retry");
  assert.notEqual(a?.id, b?.id);
  assert.equal(take(reply(), true)?.cue, "solo");
});

test("card mistakes get feedback even when the lesson still holds the last correct answer", () => {
  const take = createReplyGate();
  const last = reply({ input: "cards" });
  assert.equal(take(last, true)?.cue, "guided");
  const bad = { ...reply({ input: "cards", phase: "retry" }), task: { cards: { wrong: [0] } } };
  assert.equal(take(bad, true)?.cue, "retry");
  assert.equal(take(bad, true), null);
  assert.equal(take(last, true), null);
  const first = { ...bad, result: null, reaction: { ...bad.reaction }, stage: { ...bad.stage, turn: 0, session: 2 } };
  assert.equal(take(first, true)?.cue, "retry");
});

test("no late retry after muted sound, playback, a mic error or an unreadable answer", () => {
  for (const state of ["muted", "speaking", "unheard"] as const) {
    const take = createReplyGate();
    const bad = reply({ phase: "retry" }, "wrong");
    const attempt = state === "unheard" ? reply({ phase: "unheard" }, "unheard") : bad;
    assert.equal(take({ ...attempt, speaking: state === "speaking" ? "voice" : null }, state !== "muted"), null);
    assert.equal(take(attempt, true), null);
  }
  const take = createReplyGate();
  const bad = reply({ phase: "retry" }, "wrong");
  assert.equal(take(bad, true)?.cue, "retry");
  assert.equal(take({ ...bad, mic: { state: "recording" } }, true), null);
  assert.equal(take({ ...bad, result: null, stage: { ...bad.stage, phase: "unheard" } }, true), null);
  assert.equal(take(bad, true), null);
});

test("success rises and retry falls, with all sound cut before speech or on a new tap", (t) => {
  const stops: number[] = [];
  const pitches: number[] = [];
  let cuts = 0;
  const gain = { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} };
  class Context {
    state = "running";
    currentTime = 10;
    createGain() { return { gain, connect() {}, disconnect() { cuts++; } }; }
    createOscillator() {
      const frequency = { setValueAtTime() {}, exponentialRampToValueAtTime(hz: number) { pitches.push(hz); } };
      return { frequency, connect: (node: GainNode) => node, start() {}, stop: (end: number) => stops.push(end) };
    }
    async close() {}
  }
  const prior = Object.getOwnPropertyDescriptor(globalThis, "AudioContext");
  t.after(() => prior ? Object.defineProperty(globalThis, "AudioContext", prior) : Reflect.deleteProperty(globalThis, "AudioContext"));
  Object.defineProperty(globalThis, "AudioContext", { configurable: true, value: Context });
  const chime = createChime();
  chime.play("solo");
  assert.equal(stops.length, 0);
  chime.prepare();
  for (const cue of ["guided", "solo", "finish", "retry"] as const) {
    pitches.length = stops.length = 0;
    chime.play(cue);
    const notes = pitches.filter((_, i) => i % 3 === 0);
    assert.ok(notes.length >= 2);
    assert.ok(notes.slice(1).every((hz, i) => cue === "retry" ? hz < notes[i] : hz > notes[i]));
    assert.ok((Math.max(...stops) - 10) * 1000 < REACT_MS);
  }
  chime.stop();
  chime.close();
  assert.equal(cuts, 4);
});
