// The bargaining rules. Plain code decides the fare; the AI only voices it.

import {
  LOCAL_FARE,
  MAX_REPLIES,
  OPENING_FARE,
  PHRASES,
  type Intent,
  type Line,
  type Phrase,
} from "./scene.ts";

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
  | "ask_destination"
  | "deal"
  | "leave";

export type Heard = { intent: Intent; offer: number | null; inKannada: boolean };

export const NEW_GAME: GameState = {
  fare: null,
  used: [],
  repliesLeft: MAX_REPLIES,
  status: "playing",
};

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

  if (!heard.inKannada) return stay("not_kannada");

  if (fare === null) {
    if (heard.intent === "greeting" || heard.intent === "other") return stay("ask_destination");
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
    before.fare !== null && heard.inKannada && heard.intent === "walk_away" && before.used.includes("walk_away");
  return bluffedAgain ? "bluff" : "replies";
}

/** Three stars need a local's price and mostly correct Kannada. */
export function stars(fare: number, correct: number, checked: number): 1 | 2 | 3 {
  const share = checked === 0 ? 1 : correct / checked;
  if (fare <= LOCAL_FARE + 20 && share >= 0.75) return 3;
  if (fare <= 180 && share >= 0.5) return 2;
  return 1;
}

/** The two or three phrases that make sense to say next. */
export function suggest(state: GameState): Phrase[] {
  const phrase = (intent: Intent) => PHRASES.find((p) => p.intent === intent)!;
  if (state.fare === null) return [phrase("destination"), phrase("ask_price")];
  if (state.fare === LOCAL_FARE) return [phrase("accept")];

  const tactics: Intent[] = ["too_costly", "ask_reduce", "meter", "local", "offer", "walk_away"];
  const next = tactics
    .filter((intent) => !state.used.includes(intent))
    // The written offer is ₹150, which is no use once he is nearly there.
    .filter((intent) => intent !== "offer" || state.fare! > 170)
    .slice(0, 2)
    .map(phrase);
  return state.fare <= 180 || state.repliesLeft <= 2 ? [...next, phrase("accept")] : next;
}

/** The one phrase to put in front of a beginner. missed is what would have worked last time. */
export function guide(state: GameState, missed: Line | null): Line {
  // One reply left and a price on the table: agreeing is the only way to get the ride.
  if (state.fare !== null && state.repliesLeft === 1) return PHRASES.find((p) => p.intent === "accept")!;
  return missed ?? suggest(state)[0];
}

export type Choice = { label: string; phrase: Phrase };

/** Everything else worth trying once he has named a price, by what it does. */
export function choices({ fare, used }: GameState): Choice[] {
  if (fare === null) return [];
  const labels: Partial<Record<Intent, string | false>> = {
    too_costly: "Say it's too much",
    ask_reduce: "Ask for a little less",
    meter: "Ask for the meter",
    local: "Say you're a regular",
    offer: fare > 150 && "Offer ₹150",
    walk_away: "Walk away",
  };
  return PHRASES.flatMap((phrase) => {
    if (phrase.intent === "accept") return { label: `Accept ₹${fare}`, phrase };
    const label = labels[phrase.intent];
    // He only listens to each of these once, and at his last price only yes or no is left.
    if (!label || (fare === LOCAL_FARE && phrase.intent !== "walk_away")) return [];
    if (!used.includes(phrase.intent)) return { label, phrase };
    return phrase.intent === "walk_away" ? { label: "Walk away for real", phrase } : [];
  });
}

/** Hand-written driver lines: examples for the AI, and what he says if the AI slips. */
export const DRIVER_LINES: Record<Move, Line & { direction: string }> = {
  quote: {
    direction: "Tell them the fare to Koramangala is {fare} rupees.",
    kannada: "ಕೋರಮಂಗಲಕ್ಕಾ? {fare} ರೂಪಾಯಿ ಆಗುತ್ತೆ.",
    roman: "Koramangala-kka? {fare} rupaayi aagutte.",
    english: "Koramangala? That'll be {fare}.",
  },
  drop: {
    direction: "Grumble a little, then come down to {fare} rupees.",
    kannada: "ಸರಿ ಬಿಡಿ, {fare} ರೂಪಾಯಿ ಕೊಡಿ.",
    roman: "Sari bidi, {fare} rupaayi kodi.",
    english: "Alright fine, give me {fare}.",
  },
  hold: {
    direction: "React to what they said, then say the fare is still {fare} rupees.",
    kannada: "ಅದೆಲ್ಲ ಸರಿ, {fare} ರೂಪಾಯಿ ಆಗುತ್ತೆ.",
    roman: "Adella sari, {fare} rupaayi aagutte.",
    english: "That's all fine, it's {fare}.",
  },
  repeat: {
    direction: "They already tried this. Tease them for repeating it. The fare stays at {fare} rupees.",
    kannada: "ಅದನ್ನೇ ಎಷ್ಟು ಸಲ ಹೇಳ್ತೀರಾ? {fare} ರೂಪಾಯಿ ಆಗುತ್ತೆ.",
    roman: "Adanne eshtu sala helteera? {fare} rupaayi aagutte.",
    english: "How many times will you say that? It's {fare}.",
  },
  lowball: {
    direction: "Laugh at how low their offer is. The fare stays at {fare} rupees.",
    kannada: "ಅಷ್ಟಕ್ಕೆ ಆಗಲ್ಲ! {fare} ರೂಪಾಯಿ ಕೊಡಿ.",
    roman: "Ashtakke aagalla! {fare} rupaayi kodi.",
    english: "Not for that much! Give me {fare}.",
  },
  last_price: {
    direction: "Say {fare} rupees is your last price, you cannot go lower.",
    kannada: "{fare} ರೂಪಾಯಿ, ಇದೇ ಕೊನೆ ರೇಟು.",
    roman: "{fare} rupaayi, ide kone rate-u.",
    english: "{fare}, that's my last price.",
  },
  not_kannada: {
    direction: "They did not speak Kannada. Ask them to say it in Kannada.",
    kannada: "ಕನ್ನಡದಲ್ಲಿ ಹೇಳಿ, ಸ್ವಲ್ಪ ಸ್ವಲ್ಪ ಸಾಕು.",
    roman: "Kannada-dalli heli, swalpa swalpa saaku.",
    english: "Say it in Kannada, even a little is enough.",
  },
  ask_destination: {
    direction: "You do not know where they are going yet. Reply to them, then ask where they want to go.",
    kannada: "ಸರಿ, ಎಲ್ಲಿಗೆ ಹೋಗ್ಬೇಕು ಹೇಳಿ.",
    roman: "Sari, ellige hogbeku heli.",
    english: "Okay, tell me where you want to go.",
  },
  deal: {
    direction: "Agree to {fare} rupees and tell them to get in.",
    kannada: "ಆಯ್ತು, {fare} ರೂಪಾಯಿ. ಬನ್ನಿ, ಕೂತ್ಕೊಳ್ಳಿ!",
    roman: "Aaytu, {fare} rupaayi. Banni, kootkolli!",
    english: "Okay, {fare}. Come, get in!",
  },
  leave: {
    direction: "You have had enough. Say no and drive off.",
    kannada: "ಆಗಲ್ಲ ಬಿಡಿ, ನಾನು ಹೊರಟೆ.",
    roman: "Aagalla bidi, naanu horate.",
    english: "Not possible, I'm off.",
  },
};
