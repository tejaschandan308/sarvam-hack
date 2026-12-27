// The ride with Manju: what each answer does, and what to say next. The bargaining itself is in negotiate.ts.
// Nothing here touches the browser, so all of it can be tested.

import { NO_DEAL, type Deal } from "./deal.ts";
import { text, type Meaning, type TextId } from "./explain.ts";
import { fixFor } from "./mistakes.ts";
import { driverLine, goalOf, guide, hintFor, NEW_GAME, negotiate, stars, whyHeLeft, type Exit, type GameState, type Heard, type Move, type Said } from "./negotiate.ts";
import { patternFor } from "./patterns.ts";
import type { Event } from "./progress.ts";
import { reactionTo } from "./reactions.ts";
import type { Message, TurnResult } from "./results.ts";
import { LOCAL_FARE, MAX_REPLIES, OPENING_FARE, START_MONEY, type Intent, type Phrase } from "./scene.ts";
import type { Answer, Task } from "./talk.ts";
import { idsHeard } from "./words.ts";

export type Ride = {
  game: GameState;
  /** Picked from the menu. It only changes the line to say. */
  chosen: Phrase | null;
  exit: Exit | null;
};
export const NEW_RIDE: Ride = { game: NEW_GAME, chosen: null, exit: null };

const rupees = (fare: number | null) => `₹${fare}`;

/** The ride as a deal, like anywhere else. There's nothing to pick, only a fare. */
export const dealOf = ({ fare, status }: GameState): Deal => ({
  ...NO_DEAL,
  asked: fare === null ? null : OPENING_FARE,
  price: fare,
  paid: status === "deal" ? fare : null,
});

/** The line to say now. With one reply left, only agreeing helps. */
export const lineFor = ({ game, chosen }: Ride): Phrase => (chosen && game.repliesLeft > 1 ? chosen : guide(game));

export function rideTask(ride: Ride): Task {
  const { fare, repliesLeft } = ride.game;
  const line = lineFor(ride);
  return {
    id: line.intent,
    goal: fare !== null && repliesLeft === 1 ? text("last-chance", { fare: rupees(fare) }) : goalOf(line.intent, fare),
    status: repliesLeft <= 2 ? text(repliesLeft === 1 ? "reply-left" : "replies-left", { count: repliesLeft }) : null,
    line,
    hint: hintFor(line),
    isFirst: repliesLeft === MAX_REPLIES,
  };
}

type Turn = Exclude<TurnResult, { heard: null }>;

/** What it says in PHRASES. */
const OFFER = 150;

/** What picking the right words does. Nobody spoke, so there's nothing to check, but it's still a reply. */
export function pickedIn(ride: Ride): Turn {
  const { game } = ride;
  const line = lineFor(ride);
  const heard: Heard = { intent: line.intent, offer: line.intent === "offer" ? OFFER : null, inKannada: true };
  const { state, move } = negotiate(game, heard);
  return {
    heard: line,
    spoken: line.kannada,
    isGuess: false,
    inKannada: true,
    feedback: { kind: "unchecked" },
    driver: driverLine(move as Said, state.fare),
    state,
    move,
    exit: whyHeLeft(game, heard, state),
  };
}

/** While they're still learning the lines, a reply that got them nowhere doesn't use one up. */
export const forgiven = ({ game }: Ride, turn: Turn): Turn =>
  turn.state.status === "playing" && turn.state.fare === game.fare ? { ...turn, state: { ...turn.state, repliesLeft: game.repliesLeft } } : turn;

/** before is what they'd said up to now. */
export function answerRide(ride: Ride, turn: Turn, before: Event[]): Answer & { ride: Ride } {
  const { game } = ride;
  const { spoken, inKannada, isGuess, feedback, driver, state, move, exit } = turn;
  const heard = { ...turn.heard, kannada: spoken || turn.heard.kannada };
  const isRight = state.status === "deal" || state.fare !== game.fare;
  const better = isRight && feedback.kind === "better" ? feedback.line : undefined;
  const transcript = `${turn.heard.kannada} ${heard.roman}`;
  const next: Ride = { game: state, exit, chosen: isRight ? null : ride.chosen };
  const did = isRight ? whatWorked(game, state) : null;
  const title = text(!isRight ? missed(turn) : better ? "understood" : "correct");
  const messages: Message[] = [
    {
      from: "you",
      scene: "auto",
      // English said back in English isn't worth showing twice.
      line: inKannada ? heard : { ...heard, meaning: {} },
      feedback,
      reason: title,
      isFree: !driver,
    },
  ];
  if (driver) messages.push({ from: "them", scene: "auto", line: driver, fare: state.fare });

  return {
    ride: next,
    next: driver && { scene: "auto", line: driver, isLast: state.status !== "playing" },
    result: {
      kind: !driver ? "unheard" : !isRight ? "wrong" : better ? "better" : "correct",
      text: isRight ? gained(game, state) : title,
      // The fare next to him already shows it.
      isQuiet: isRight && game.fare !== null,
      said: isRight ? undefined : heard,
      line: better,
      fix: better && fixFor(spoken, better),
      pattern: did && !better ? patternFor(did, idsHeard(transcript), "auto", before) : null,
    },
    reaction: reactionTo(move, isRight, feedback.kind !== "better"),
    messages,
    isDone: isRight,
    did,
    // A reply that got them nowhere still shows which words they can say.
    understood: driver && inKannada ? { transcript, isGuess } : null,
    needsHelp: !isRight && lineFor(next).intent === lineFor(ride).intent,
  };
}

function whatWorked(before: GameState, after: GameState): Intent {
  if (before.fare === null) return "destination";
  // He agrees to your price, or you to his.
  if (after.status === "deal") return after.fare === before.fare ? "accept" : "offer";
  return after.used.find((intent) => !before.used.includes(intent))!;
}

/** Why the round isn't over yet. */
function missed({ move, inKannada }: { move: Move; inKannada: boolean }): TextId {
  if (!inKannada) return "not-kannada";
  if (move === "unclear") return "no-catch";
  if (move === "ask_destination") return "needs-destination";
  if (move === "repeat") return "already-tried";
  if (move === "lowball") return "too-low";
  if (move === "last_price") return "last-price";
  if (move === "leave") return "leaving";
  return "price-same";
}

function gained(before: GameState, after: GameState): Meaning {
  if (after.status === "deal") return text("agreed", { fare: rupees(after.fare) });
  if (before.fare === null) return text("knows-destination");
  return text("price-down", { before: rupees(before.fare), fare: rupees(after.fare) });
}

/** How it ended. fare is null if he drove off. */
export type Outcome = { fare: number | null; saved: number; exit: Exit | null };

export function outcomeOfRide({ game, exit }: Ride): Outcome {
  const fare = game.status === "deal" ? game.fare : null;
  return { fare, saved: OPENING_FARE - (fare ?? OPENING_FARE), exit };
}

export type Score = {
  /** Null if there was no deal. */
  fare: number | null;
  stars: 0 | 1 | 2 | 3;
  correct: number;
  checked: number;
  moneyLeft: number;
  /** What to pay, at most, for three stars. */
  target: number;
};

/** For the review. Null if they haven't taken a ride. */
export function scoreOf(game: GameState, messages: Message[]): Score | null {
  if (!messages.some(({ scene }) => scene === "auto")) return null;
  const checked = messages.flatMap((m) =>
    m.from === "you" && m.scene === "auto" && !m.isFree && m.feedback.kind !== "unchecked" ? [m.feedback.kind] : [],
  );
  const correct = checked.filter((kind) => kind === "correct").length;
  const fare = game.status === "deal" ? game.fare : null;
  return {
    fare,
    stars: fare === null ? 0 : stars(fare, correct, checked.length),
    correct,
    checked: checked.length,
    moneyLeft: START_MONEY - (fare ?? 0),
    target: LOCAL_FARE + 20,
  };
}
