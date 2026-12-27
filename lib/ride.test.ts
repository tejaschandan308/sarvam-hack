import assert from "node:assert/strict";
import { test } from "node:test";
import { driverLine, isFree, negotiate, whyHeLeft, type Heard } from "./negotiate.ts";
import type { Event } from "./progress.ts";
import type { Feedback, TurnResult } from "./results.ts";
import { answerRide, forgiven, NEW_RIDE, outcomeOfRide, rideTask, scoreOf, type Ride } from "./ride.ts";
import { PHRASES, type Intent } from "./scene.ts";

const phrase = (intent: Intent) => PHRASES.find((each) => each.intent === intent)!;

/** What the server would send back for this line. isLearning: at the first two levels. */
function say(ride: Ride, intent: Intent, { feedback = { kind: "correct" } as Feedback, inKannada = true, spoken = "", before = [] as Event[], isLearning = false } = {}) {
  const heard: Heard = { intent, offer: null, inKannada };
  const { state, move } = negotiate(ride.game, heard);
  const turn: Exclude<TurnResult, { heard: null }> = {
    heard: intent === "other" ? { kannada: "ಏನೋ", roman: "eno", meaning: {} } : phrase(intent),
    spoken,
    isGuess: false,
    inKannada,
    feedback,
    driver: isFree(move) ? null : driverLine(move, state.fare),
    state,
    move,
    exit: whyHeLeft(ride.game, heard, state),
  };
  return answerRide(ride, isLearning ? forgiven(ride, turn) : turn, before);
}

test("a whole ride: every line moves it on, and accepting finishes it", () => {
  let ride = NEW_RIDE;
  const messages = [];
  for (const intent of ["destination", "too_costly", "ask_reduce", "meter"] as const) {
    assert.equal(rideTask(ride).id, intent);
    const answer = say(ride, intent);
    assert.deepEqual([answer.isDone, answer.did, answer.needsHelp, answer.result.kind], [true, intent, false, "correct"]);
    messages.push(...answer.messages);
    ride = answer.ride;
  }
  assert.equal(ride.game.fare, 180);
  const last = say(ride, "accept");
  messages.push(...last.messages);
  assert.deepEqual([last.isDone, last.did, last.next?.isLast], [true, "accept", true]);
  assert.deepEqual(outcomeOfRide(last.ride), { fare: 180, saved: 70, exit: null });
  assert.deepEqual(scoreOf(last.ride.game, messages), { fare: 180, stars: 2, correct: 5, checked: 5, moneyLeft: 320, target: 140 });
});

test("English and mumbling cost nothing, note nothing, and bring help", () => {
  const { ride } = say(NEW_RIDE, "destination");
  for (const answer of [say(ride, "too_costly", { inKannada: false }), say(ride, "other")]) {
    assert.equal(answer.ride.game.repliesLeft, ride.game.repliesLeft);
    assert.deepEqual([answer.next, answer.understood, answer.isDone, answer.needsHelp, answer.result.kind], [null, null, false, true, "unheard"]);
    assert.equal(scoreOf(answer.ride.game, answer.messages)!.checked, 0);
  }
});

test("a reply that got nowhere still counts for the words in it, but doesn't end the round", () => {
  const { ride } = say(say(NEW_RIDE, "destination").ride, "too_costly");
  const again = say(ride, "too_costly");
  assert.equal(again.result.kind, "wrong");
  assert.deepEqual([again.isDone, again.did], [false, null]);
  assert.match(again.understood!.transcript, /jaasti/);
});

test("a better way comes with the one thing to change, and without a pattern", () => {
  const { ride } = say(NEW_RIDE, "destination");
  const better = phrase("ask_reduce");
  const { result } = say(ride, "ask_reduce", { feedback: { kind: "better", line: better }, spoken: "ಸ್ವಲ್ಪ ಕಡಿಮೆ ಮಾಡು" });
  assert.equal(result.kind, "better");
  assert.deepEqual(result.fix, { text: "fix-ending", word: { roman: "maadi", kannada: "ಮಾಡಿ" } });
  assert.equal(result.pattern, null);
  assert.ok(say(ride, "ask_reduce").result.pattern);
});

test("a line they picked stays until it works, unless only agreeing helps", () => {
  const { ride } = say(NEW_RIDE, "destination");
  const chosen: Ride = { ...ride, chosen: phrase("local") };
  assert.equal(rideTask(chosen).id, "local");
  assert.equal(rideTask(say(chosen, "other").ride).id, "local");
  assert.equal(say(chosen, "local").ride.chosen, null);
  assert.equal(rideTask({ ...chosen, game: { ...chosen.game, repliesLeft: 1 } }).id, "accept");
});

test("saying something else that works counts as that line, not the one you were given", () => {
  const { ride } = say(NEW_RIDE, "destination");
  assert.equal(rideTask(ride).id, "too_costly");
  assert.equal(say(ride, "meter").did, "meter");
  assert.equal(say(ride, "accept").did, "accept");
});

test("while they're learning the lines, only a reply that worked uses one up", () => {
  const { ride } = say(say(NEW_RIDE, "destination").ride, "too_costly");
  assert.equal(say(ride, "too_costly").ride.game.repliesLeft, ride.game.repliesLeft - 1);
  const again = say(ride, "too_costly", { isLearning: true });
  assert.deepEqual([again.ride.game, again.result.kind], [ride.game, "wrong"]);
  assert.equal(say(ride, "meter", { isLearning: true }).ride.game.repliesLeft, ride.game.repliesLeft - 1);
});
