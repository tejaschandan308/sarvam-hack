// The bargaining rules. Plain code decides the fare; the AI only voices it.

import { meaningOf, text, type Meaning } from "./explain.ts";
import {
  fillFare,
  LOCAL_FARE,
  MAX_REPLIES,
  OPENING_FARE,
  PHRASES,
  type Intent,
  type Line,
  type Phrase,
} from "./scene.ts";
import { idsIn } from "./words.ts";

export type GameState = {
  /** null until the driver has named a price */
  fare: number | null;
  /** tactics that have already moved him; each works once */
  used: Intent[];
  repliesLeft: number;
  status: "playing" | "deal" | "left";
};

export type Move =
  | "quote"
  | "drop"
  | "hold"
  | "repeat"
  | "lowball"
  | "last_price"
  | "not_kannada"
  | "unclear"
  | "ask_destination"
  | "deal"
  | "leave";

/** The ones he has something to say to. */
export type Said = Exclude<Move, "unclear">;

export type Heard = { intent: Intent; offer: number | null; inKannada: boolean };

export const NEW_GAME: GameState = {
  fare: null,
  used: [],
  repliesLeft: MAX_REPLIES,
  status: "playing",
};

/** He's still waiting for an answer, so these don't use up a reply. It may be the microphone's fault, not theirs. */
export const isFree = (move: Move): move is "not_kannada" | "unclear" => move === "not_kannada" || move === "unclear";

const DROPS: Partial<Record<Intent, number>> = {
  too_costly: 30,
  ask_reduce: 20,
  meter: 20,
  local: 20,
  walk_away: 30,
};

const roundUpToTen = (n: number) => Math.ceil(n / 10) * 10;

export function negotiate(state: GameState, heard: Heard): { state: GameState; move: Move } {
  const repliesLeft = state.repliesLeft - 1;
  const { fare, used } = state;

  const stay = (move: Move): { state: GameState; move: Move } =>
    repliesLeft > 0
      ? { state: { ...state, repliesLeft }, move }
      : { state: { ...state, repliesLeft, status: "left" }, move: "leave" };

  const deal = (at: number): { state: GameState; move: Move } => ({
    state: { ...state, fare: at, repliesLeft, status: "deal" },
    move: "deal",
  });

  const comeDownTo = (target: number): { state: GameState; move: Move } => {
    if (repliesLeft <= 0) return stay("leave");
    const next = Math.max(LOCAL_FARE, target);
    return {
      state: { ...state, fare: next, used: [...used, heard.intent], repliesLeft },
      move: next === LOCAL_FARE ? "last_price" : "drop",
    };
  };

  if (!heard.inKannada) return { state, move: "not_kannada" };
  if (heard.intent === "other" || (heard.intent === "offer" && heard.offer === null)) return { state, move: "unclear" };

  if (fare === null) {
    if (heard.intent === "greeting") return stay("ask_destination");
    return { state: { ...state, fare: OPENING_FARE, repliesLeft }, move: "quote" };
  }

  if (heard.intent === "accept") return deal(fare);

  if (heard.intent === "offer" && heard.offer !== null) {
    const offer = roundUpToTen(heard.offer);
    if (offer >= fare) return deal(fare);
    if (offer < LOCAL_FARE) return stay("lowball");
    if (fare - offer <= 20) return deal(offer);
    if (used.includes("offer")) return stay("repeat");
    return comeDownTo(roundUpToTen((fare + offer) / 2));
  }

  // Bluffing about leaving works once. The second time he believes you.
  if (heard.intent === "walk_away" && used.includes("walk_away")) {
    return { state: { ...state, repliesLeft, status: "left" }, move: "leave" };
  }

  // Asking the price or naming the place again just gets the same fare back.
  if (heard.intent === "ask_price" || heard.intent === "destination") return stay("quote");

  const drop = DROPS[heard.intent];
  if (drop === undefined) return stay("hold");
  if (fare === LOCAL_FARE) return stay("last_price");
  if (used.includes(heard.intent)) return stay("repeat");
  return comeDownTo(fare - drop);
}

/** Why he drove off, read from the state before the last reply, because the state after it can't tell. */
export type Exit = "bluff" | "replies";
export function whyHeLeft(before: GameState, heard: Heard, after: GameState): Exit | null {
  if (after.status !== "left") return null;
  const bluffedAgain =
    before.fare !== null && heard.intent === "walk_away" && before.used.includes("walk_away");
  return bluffedAgain ? "bluff" : "replies";
}

/** Three stars need a local's price and mostly correct Kannada. */
export function stars(fare: number, correct: number, checked: number): 1 | 2 | 3 {
  const share = checked === 0 ? 1 : correct / checked;
  if (fare <= LOCAL_FARE + 20 && share >= 0.75) return 3;
  if (fare <= 180 && share >= 0.5) return 2;
  return 1;
}

/** The rounds of a ride, in order: name the place, bring the price down three ways, then agree. */
export const LESSON: Intent[] = ["destination", "too_costly", "ask_reduce", "meter", "accept"];

/** The words that give each line away, which are left out of it once they've said it. See Help. */
const HINTS: Partial<Record<Intent, string[]>> = {
  destination: ["koramangala-kke"],
  too_costly: ["tumba", "jaasti"],
  ask_reduce: ["swalpa", "kadime"],
  meter: ["haaki"],
  local: ["dina", "hogteeni"],
  offer: ["kodteeni"],
  walk_away: ["beda", "bere"],
  accept: ["hogona"],
};

export const hintFor = ({ intent, roman }: Phrase): string[] => HINTS[intent] ?? idsIn(roman);

/** What a line is for, in the learner's language, so they can say it without seeing it. */
export function goalOf(intent: Intent, fare: number | null): Meaning {
  const goals: Partial<Record<Intent, Meaning>> = {
    destination: meaningOf("tasks", "destination"),
    too_costly: text("choice-too_costly"),
    ask_reduce: text("choice-ask_reduce"),
    meter: text("choice-meter"),
    local: text("choice-local"),
    offer: text("choice-offer", { fare: "₹150" }),
    walk_away: text("choice-walk_away"),
    accept: text("choice-accept", { fare: `₹${fare}` }),
  };
  return goals[intent] ?? {};
}

/** What this round is for. A way that has already worked is skipped, and near the end you agree. */
export function guide({ fare, used, repliesLeft }: GameState): Phrase {
  const intent =
    fare === null
      ? "destination"
      : fare === LOCAL_FARE || repliesLeft === 1
        ? "accept"
        : LESSON.slice(1).find((each) => !used.includes(each))!;
  return PHRASES.find((phrase) => phrase.intent === intent)!;
}

/** How many of the rounds are behind you. */
export function roundsDone({ fare, used, status }: GameState): number {
  if (status === "deal") return LESSON.length;
  return fare === null ? 0 : 1 + LESSON.filter((intent) => used.includes(intent) && intent !== "destination").length;
}

export type Choice = { label: Meaning; phrase: Phrase };

/** Everything else worth trying once he has named a price, by what it does. */
export function choices({ fare, used }: GameState): Choice[] {
  if (fare === null) return [];
  return PHRASES.flatMap((phrase) => {
    const label = goalOf(phrase.intent, fare);
    if (phrase.intent === "accept") return { label, phrase };
    if (["destination", "ask_price"].includes(phrase.intent) || (phrase.intent === "offer" && fare <= 150)) return [];
    // He only listens to each of these once, and at his last price only yes or no is left.
    if (fare === LOCAL_FARE && phrase.intent !== "walk_away") return [];
    if (!used.includes(phrase.intent)) return { label, phrase };
    return phrase.intent === "walk_away" ? { label: text("choice-walk_away-again"), phrase } : [];
  });
}

/** All he ever says. Written by hand, so every word can be taught first and explained when you tap it. */
export const DRIVER_LINES: Record<Said, Line> = {
  quote: {
    kannada: "ಕೋರಮಂಗಲಕ್ಕಾ? {fare} ರೂಪಾಯಿ ಆಗುತ್ತೆ.",
    roman: "Koramangala-kka? {fare} rupaayi aagutte.",
    meaning: meaningOf("lines", "auto/quote"),
  },
  drop: {
    kannada: "ಸರಿ ಬಿಡಿ, {fare} ರೂಪಾಯಿ ಕೊಡಿ.",
    roman: "Sari bidi, {fare} rupaayi kodi.",
    meaning: meaningOf("lines", "auto/drop"),
  },
  hold: {
    kannada: "ಅದೆಲ್ಲ ಸರಿ, {fare} ರೂಪಾಯಿ ಆಗುತ್ತೆ.",
    roman: "Adella sari, {fare} rupaayi aagutte.",
    meaning: meaningOf("lines", "auto/hold"),
  },
  repeat: {
    kannada: "ಅದನ್ನೇ ಎಷ್ಟು ಸಲ ಹೇಳ್ತೀರಾ? {fare} ರೂಪಾಯಿ ಆಗುತ್ತೆ.",
    roman: "Adanne eshtu sala helteera? {fare} rupaayi aagutte.",
    meaning: meaningOf("lines", "auto/repeat"),
  },
  lowball: {
    kannada: "ಅಷ್ಟಕ್ಕೆ ಆಗಲ್ಲ! {fare} ರೂಪಾಯಿ ಕೊಡಿ.",
    roman: "Ashtakke aagalla! {fare} rupaayi kodi.",
    meaning: meaningOf("lines", "auto/lowball"),
  },
  last_price: {
    kannada: "{fare} ರೂಪಾಯಿ, ಇದೇ ಕೊನೆ ರೇಟು.",
    roman: "{fare} rupaayi, ide kone rate-u.",
    meaning: meaningOf("lines", "auto/last_price"),
  },
  not_kannada: {
    kannada: "ಕನ್ನಡದಲ್ಲಿ ಹೇಳಿ, ಸ್ವಲ್ಪ ಸ್ವಲ್ಪ ಸಾಕು.",
    roman: "Kannada-dalli heli, swalpa swalpa saaku.",
    meaning: meaningOf("lines", "auto/not_kannada"),
  },
  ask_destination: {
    kannada: "ಸರಿ, ಎಲ್ಲಿಗೆ ಹೋಗ್ಬೇಕು ಹೇಳಿ.",
    roman: "Sari, ellige hogbeku heli.",
    meaning: meaningOf("lines", "auto/ask_destination"),
  },
  deal: {
    kannada: "ಆಯ್ತು, {fare} ರೂಪಾಯಿ. ಬನ್ನಿ, ಕೂತ್ಕೊಳ್ಳಿ!",
    roman: "Aaytu, {fare} rupaayi. Banni, kootkolli!",
    meaning: meaningOf("lines", "auto/deal"),
  },
  leave: {
    kannada: "ಆಗಲ್ಲ ಬಿಡಿ, ನಾನು ಹೊರಟೆ.",
    roman: "Aagalla bidi, naanu horate.",
    meaning: meaningOf("lines", "auto/leave"),
  },
};

export function driverLine(move: Said, fare: number | null): Line {
  return fare === null ? DRIVER_LINES[move] : fillFare(DRIVER_LINES[move], fare);
}
