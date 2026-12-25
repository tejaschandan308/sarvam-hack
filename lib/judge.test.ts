import assert from "node:assert/strict";
import { test } from "node:test";
import type { Beat } from "./beat.ts";
import { decide, type Meaning, type Speech } from "./judge.ts";
import { amountIn } from "./match.ts";

const beat: Beat = {
  character: { kn: "ನೂರ ಎಂಬತ್ತು ಕೊಡಿ.", latin: "Nooraenbattu kodi.", en: "Give 180." },
  replies: [
    { id: "offer", intent: "offer", latin: "Nooraivattu kodthini", kn: "ನೂರೈವತ್ತು ಕೊಡ್ತೀನಿ", en: "I'll give 150", fareDelta: -30 },
    { id: "meter", intent: "meter", latin: "Meter haaki", kn: "ಮೀಟರ್ ಹಾಕಿ", en: "Put the meter on" },
  ],
  reactionHints: [],
};
const meaning = (reply: string, more: Partial<Meaning> = {}): Meaning => ({
  reply, understood: true, emotion: "none", reaction: "ಅಯ್ಯೋ, ಅದು ಆಗಲ್ಲ ಸಾರ್.", ...more,
});
const speech = (kannada: Speech["kannada"], soundsLike = "none"): Speech => ({ kannada, soundsLike });

test("reads the amount someone names", () => {
  const amounts = {
    Nooru: 100, Nooraivattu: 150, "Noora aivattu": 150, Nooraippattu: 120, Nooraaruvattu: 160, Nooraembattu: 180,
    Innooru: 200, Innooraivattu: 250, "One fifty kodteeni": 150, "150 kodteeni": 150, "Sari, nooru": 100,
  };
  for (const [text, amount] of Object.entries(amounts)) assert.equal(amountIn(text), amount, text);
  for (const text of ["Meter haaki", "Naanu bere auto nodteeni"]) assert.equal(amountIn(text), null, text);
});

test("the fare change comes from the scene file", () => {
  const verdict = decide(beat, "Naanu nooraivattu kodteeni", meaning("offer"), speech("correct"));
  assert.equal(verdict.matchedReplyId, "offer");
  assert.equal(verdict.fareDelta, -30);
  assert.equal(verdict.kannadaToRepeat, null);
});

test("a different price never counts as the offer", () => {
  for (const said of ["Nooru kodteeni", "Nooraippattu kodteeni"]) {
    const verdict = decide(beat, said, meaning("offer"), speech("correct", "offer"));
    assert.equal(verdict.matchedReplyId, null, said);
    assert.equal(verdict.fareDelta, 0, said);
    assert.equal(verdict.patienceDelta, 0, said);
  }
});

test("refusing the meter doesn't count as asking for it", () => {
  const verdict = decide(beat, "Meter beda", meaning("meter"), speech("correct", "meter"));
  assert.equal(verdict.matchedReplyId, null);
  assert.equal(verdict.understood, true);
});

test("a grammar mistake counts, and shows the better way", () => {
  const verdict = decide(beat, "Nooraivattu kodtaane naanu", meaning("offer"), speech("wrong"));
  assert.equal(verdict.fareDelta, -30);
  assert.equal(verdict.kannadaToRepeat?.latin, "Nooraivattu kodthini");
});

test("English costs patience and teaches the line they meant", () => {
  const verdict = decide(beat, "Put the meter on", meaning("meter"), speech("none"));
  assert.equal(verdict.understood, false);
  assert.equal(verdict.patienceDelta, -1);
  assert.equal(verdict.kannadaToRepeat?.latin, "Meter haaki");
});

test("a misheard reply counts as what it sounds like", () => {
  const verdict = decide(beat, "Meet Rocky", meaning("none", { understood: false }), speech("none", "meter"));
  assert.equal(verdict.matchedReplyId, "meter");
  assert.equal(verdict.kannadaToRepeat, null);
});

test("his reaction is dropped if it names a price or isn't in Kannada script", () => {
  for (const reaction of ["ನೂರ ಎಂಬತ್ತು ಕೊಡಿ", "Sari saar", "200 ಕೊಡಿ", ""]) {
    assert.equal(decide(beat, "Oota aayta", meaning("none", { reaction }), speech("correct")).reaction, null, reaction);
  }
  assert.ok(decide(beat, "Oota aayta", meaning("none"), speech("correct")).reaction);
});
