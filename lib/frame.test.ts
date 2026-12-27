import assert from "node:assert/strict";
import { test } from "node:test";
import { ORDER_IDS, orderOf } from "./coffee.ts";
import { LANGUAGES } from "./explain.ts";
import { bankFor, clueOf, frameOf, isGap, meaningOfPart, missingIn, partnersOf, type Part } from "./frame.ts";
import { choices, driverLine, hintFor, negotiate, NEW_GAME, type GameState } from "./negotiate.ts";
import { NEW_RIDE, pickedIn, type Ride } from "./ride.ts";
import { OPENING_LINE, PHRASES } from "./scene.ts";
import { SCRIPTS, spelled, type Script } from "./scripts.ts";
import { idsIn } from "./words.ts";

const show = (parts: Part[]) => parts.map((part) => (isGap(part) ? [...part.filled.map(({ roman }) => roman), part.left > 0 && `[${part.meaning.en}]`].filter(Boolean).join(" ") : part.roman)).join(" ");
const sugar = orderOf("sugar");
const rounds = [
  // Asking the price is only ever in the list of phrases.
  ...PHRASES.filter(({ intent }) => intent !== "ask_price").map((phrase) => ({ line: phrase, hint: hintFor(phrase), theirs: phrase.intent === "destination" ? OPENING_LINE : driverLine("drop", 200) })),
  ...ORDER_IDS.map(orderOf).map(({ reply, hint, says }) => ({ line: reply, hint, theirs: says })),
];

test("words that belong together are one gap, and come back one at a time", () => {
  assert.equal(show(frameOf(sugar.reply, ["swalpa", "kadime"])), "Sakkare [a little less] haaki.");
  assert.equal(show(frameOf(sugar.reply, ["swalpa", "kadime"], { picked: 1 })), "Sakkare swalpa [a little less] haaki.");
  assert.equal(show(frameOf(sugar.reply, ["swalpa", "kadime"], { picked: 2 })), sugar.reply.roman);
  // A word they've never met stays in.
  assert.equal(show(frameOf(sugar.reply, ["kadime"])), "Sakkare swalpa [less] haaki.");
});

test("every line has something missing, something to read, and a meaning for the gap in every language", () => {
  for (const { line, hint } of rounds) {
    const missing = missingIn(line, hint);
    const parts = frameOf(line, missing);
    const gaps = parts.filter(isGap);
    assert.ok(gaps.length > 0, line.roman);
    // One of them is a single word, so there the gap is all of it.
    assert.ok(parts.length > gaps.length || parts.length === 1, line.roman);
    for (const { meaning } of gaps) for (const language of Object.keys(LANGUAGES)) assert.ok(meaning[language as keyof typeof meaning], `${language} ${line.roman}`);
    // Whatever is shown must not have the missing words in it.
    const shown = parts.flatMap((part) => (isGap(part) ? [] : idsIn(part.roman)));
    assert.ok(missing.every((id) => !shown.includes(id)), line.roman);
    assert.equal(show(frameOf(line, missing, { picked: missing.length })), line.roman);
  }
});

test("the words to pick from have the missing ones, and some that don't belong", () => {
  for (const { line, hint, theirs } of rounds) {
    const missing = missingIn(line, hint);
    const bank = bankFor(line, missing, theirs);
    assert.ok(missing.every((id) => bank.includes(id)), line.roman);
    assert.ok(bank.length > missing.length, line.roman);
    assert.equal(new Set(bank).size, bank.length, line.roman);
    assert.deepEqual(bank, bank.toSorted());
  }
});

test("a word knows what it's said with", () => {
  assert.deepEqual([partnersOf("kadime"), partnersOf("haaki")], [["swalpa", "kadime"], ["haaki"]]);
  assert.equal(meaningOfPart(["haaki"]).en, meaningOfPart(partnersOf("haaki")).en);
});

test("picking words follows the same bargaining rules as saying them", () => {
  let ride: Ride = NEW_RIDE;
  for (let i = 0; i < 5; i++) {
    const turn = pickedIn(ride);
    const { driver, feedback, state } = turn;
    assert.ok(driver);
    assert.equal(feedback.kind, "unchecked");
    assert.equal(state.repliesLeft, ride.game.repliesLeft - 1);
    ride = { ...ride, game: state };
  }
  assert.equal(ride.game.status, "deal");
});

test("whatever they choose from the menu can be picked too", () => {
  const priced: GameState = negotiate(NEW_GAME, { intent: "destination", offer: null, inKannada: true }).state;
  for (const { phrase } of choices(priced)) {
    const { state, move, driver } = pickedIn({ ...NEW_RIDE, game: priced, chosen: phrase });
    assert.ok(driver && move !== "unclear" && move !== "not_kannada", phrase.roman);
    assert.ok(state.status === "deal" || state.fare! < priced.fare!, phrase.roman);
  }
});

test("a clue is only how a word starts", () => {
  const starts = { "Koramangala-kke": "Kora…", swalpa: "swa…", kadime: "ka…", "haaki.": "haa…", "kodi.": "ko…", "hogona.": "ho…", "Eshtaaytu?": "Eshtaa…", "ಕೋರಮಂಗಲಕ್ಕೆ": "ಕೋರ…", "ಸ್ವಲ್ಪ": "ಸ್ವ…", "ಎಷ್ಟಾಯ್ತು?": "ಎಷ್ಟಾ…" };
  for (const [word, start] of Object.entries(starts)) assert.equal(clueOf(word), start);
});

test("in every script, a clue starts like the word does and leaves some of it out", () => {
  for (const { line, hint } of rounds) {
    assert.ok(frameOf(line, missingIn(line, hint)).every((part) => !isGap(part) || part.clue.length === 0));
    for (const gap of frameOf(line, missingIn(line, hint), { hasClue: true }).filter(isGap)) {
      for (const piece of gap.clue) for (const script of Object.keys(SCRIPTS) as Script[]) {
        const whole = spelled(piece, script).replace(/[.,!?।]+$/, "");
        const clue = clueOf(whole).slice(0, -1);
        assert.ok(clue && whole.startsWith(clue) && clue.length < whole.length, `${script} ${whole} ${clue}`);
      }
    }
  }
});
