// Everything written by hand for the auto driver scene.
// The Kannada here is what learners copy, so have a native speaker check any change.

import { meaningOf, type Meaning } from "./explain.ts";

export const OPENING_FARE = 250;
export const LOCAL_FARE = 120;
export const MAX_REPLIES = 8;
/** What you have on you at the start of each ride. */
export const START_MONEY = 500;

/** Where a conversation happens. Progress is saved with these, so don't rename one. */
export type Scene = "auto" | "coffee" | "way" | "house" | "fruit" | "shop" | "bus";
/** All but the ride, which can go in any order. */
export type Stop = Exclude<Scene, "auto">;

export type Line = { kannada: string; roman: string; meaning: Meaning };

export const INTENTS = [
  "destination",
  "ask_price",
  "too_costly",
  "ask_reduce",
  "offer",
  "meter",
  "local",
  "walk_away",
  "accept",
  "greeting",
  "other",
] as const;
export type Intent = (typeof INTENTS)[number];

export type Phrase = Line & { intent: Intent };

export const PHRASES: Phrase[] = [
  {
    intent: "destination",
    kannada: "ಕೋರಮಂಗಲಕ್ಕೆ ಹೋಗ್ಬೇಕು.",
    roman: "Koramangala-kke hogbeku.",
    meaning: meaningOf("lines", "auto/reply-destination"),
  },
  {
    intent: "ask_price",
    kannada: "ಕೋರಮಂಗಲಕ್ಕೆ ಎಷ್ಟು ಆಗುತ್ತೆ?",
    roman: "Koramangala-kke eshtu aagutte?",
    meaning: meaningOf("lines", "auto/reply-ask_price"),
  },
  {
    intent: "too_costly",
    kannada: "ತುಂಬಾ ಜಾಸ್ತಿ ಆಯ್ತು!",
    roman: "Tumba jaasti aaytu!",
    meaning: meaningOf("lines", "auto/reply-too_costly"),
  },
  {
    intent: "ask_reduce",
    kannada: "ಸ್ವಲ್ಪ ಕಡಿಮೆ ಮಾಡಿ.",
    roman: "Swalpa kadime maadi.",
    meaning: meaningOf("lines", "auto/reply-ask_reduce"),
  },
  {
    intent: "meter",
    kannada: "ಮೀಟರ್ ಹಾಕಿ.",
    roman: "Meter haaki.",
    meaning: meaningOf("lines", "auto/reply-meter"),
  },
  {
    intent: "local",
    kannada: "ದಿನಾ ಇದೇ ದಾರೀಲಿ ಹೋಗ್ತೀನಿ.",
    roman: "Dina ide daari-li hogteeni.",
    meaning: meaningOf("lines", "auto/reply-local"),
  },
  {
    intent: "offer",
    kannada: "ನೂರಾ ಐವತ್ತು ರೂಪಾಯಿ ಕೊಡ್ತೀನಿ.",
    roman: "Noora aivattu rupaayi kodteeni.",
    meaning: meaningOf("lines", "auto/reply-offer"),
  },
  {
    intent: "walk_away",
    kannada: "ಬೇಡ ಬಿಡಿ, ಬೇರೆ ಆಟೋ ನೋಡ್ತೀನಿ.",
    roman: "Beda bidi, bere auto nodteeni.",
    meaning: meaningOf("lines", "auto/reply-walk_away"),
  },
  {
    intent: "accept",
    kannada: "ಸರಿ, ಹೋಗೋಣ.",
    roman: "Sari, hogona.",
    meaning: meaningOf("lines", "auto/reply-accept"),
  },
];

export const OPENING_LINE: Line = {
  kannada: "ಹೇಳಿ, ಎಲ್ಲಿಗೆ ಹೋಗ್ಬೇಕು?",
  roman: "Heli, ellige hogbeku?",
  meaning: meaningOf("lines", "auto/opening"),
};

// Sarvam's voice misreads some fares written as digits (250 came out as 200),
// so the driver's fares are always sent as words.
const FARE_WORDS: Record<number, [kannada: string, roman: string]> = {
  120: ["ನೂರಾ ಇಪ್ಪತ್ತು", "noora ippattu"],
  130: ["ನೂರಾ ಮೂವತ್ತು", "noora moovattu"],
  140: ["ನೂರಾ ನಲವತ್ತು", "noora nalavattu"],
  150: ["ನೂರಾ ಐವತ್ತು", "noora aivattu"],
  160: ["ನೂರಾ ಅರವತ್ತು", "noora aravattu"],
  170: ["ನೂರಾ ಎಪ್ಪತ್ತು", "noora eppattu"],
  180: ["ನೂರಾ ಎಂಬತ್ತು", "noora embattu"],
  190: ["ನೂರಾ ತೊಂಬತ್ತು", "noora tombattu"],
  200: ["ಇನ್ನೂರು", "innooru"],
  210: ["ಇನ್ನೂರ ಹತ್ತು", "innoora hattu"],
  220: ["ಇನ್ನೂರ ಇಪ್ಪತ್ತು", "innoora ippattu"],
  230: ["ಇನ್ನೂರ ಮೂವತ್ತು", "innoora moovattu"],
  240: ["ಇನ್ನೂರ ನಲವತ್ತು", "innoora nalavattu"],
  250: ["ಇನ್ನೂರ ಐವತ್ತು", "innoora aivattu"],
};

/** What everything else costs, up to where the fares start. */
const PRICE_WORDS: Record<number, [kannada: string, roman: string]> = {
  10: ["ಹತ್ತು", "hattu"],
  20: ["ಇಪ್ಪತ್ತು", "ippattu"],
  30: ["ಮೂವತ್ತು", "moovattu"],
  40: ["ನಲವತ್ತು", "nalavattu"],
  50: ["ಐವತ್ತು", "aivattu"],
  60: ["ಅರವತ್ತು", "aravattu"],
  70: ["ಎಪ್ಪತ್ತು", "eppattu"],
  80: ["ಎಂಬತ್ತು", "embattu"],
  90: ["ತೊಂಬತ್ತು", "tombattu"],
  100: ["ನೂರು", "nooru"],
  110: ["ನೂರಾ ಹತ್ತು", "noora hattu"],
};
/** Every price there are words for. */
export const PRICES = [PRICE_WORDS, FARE_WORDS].flatMap(Object.keys).map(Number);

export const FARES = Object.keys(FARE_WORDS).map(Number);

export function isFare(value: unknown): value is number {
  return typeof value === "number" && value in FARE_WORDS;
}

/** How a fare appears in each version of a line, so the screen can point it out. */
export function fareText(fare: number): { kannada: string; roman: string; figure: string } {
  const [kannada, roman] = FARE_WORDS[fare] ?? PRICE_WORDS[fare];
  return { kannada, roman, figure: `₹${fare}` };
}

/** Put a real fare where a line says {fare}. */
export function fillFare(line: Line, fare: number): Line {
  const { kannada, roman, figure } = fareText(fare);
  const meanings = Object.entries(line.meaning).map(([language, text]) => [language, text.replaceAll("{fare}", figure)]);
  return {
    kannada: line.kannada.replaceAll("{fare}", kannada),
    // It can be the first word.
    roman: line.roman.replace(/^\{fare\}/, roman[0].toUpperCase() + roman.slice(1)).replaceAll("{fare}", roman),
    meaning: Object.fromEntries(meanings),
  };
}
