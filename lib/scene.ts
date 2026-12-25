// Everything written by hand for the auto driver scene.
// The Kannada here is what learners copy, so have a native speaker check any change.

export const OPENING_FARE = 250;
export const LOCAL_FARE = 120;
export const MAX_REPLIES = 8;
/** What you have on you at the start of each ride. */
export const START_MONEY = 500;

export type Line = { kannada: string; roman: string; english: string };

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
    english: "I need to go to Koramangala.",
  },
  {
    intent: "ask_price",
    kannada: "ಕೋರಮಂಗಲಕ್ಕೆ ಎಷ್ಟು ಆಗುತ್ತೆ?",
    roman: "Koramangala-kke eshtu aagutte?",
    english: "How much to Koramangala?",
  },
  {
    intent: "too_costly",
    kannada: "ತುಂಬಾ ಜಾಸ್ತಿ ಆಯ್ತು!",
    roman: "Tumba jaasti aaytu!",
    english: "That's too much!",
  },
  {
    intent: "ask_reduce",
    kannada: "ಸ್ವಲ್ಪ ಕಡಿಮೆ ಮಾಡಿ.",
    roman: "Swalpa kadime maadi.",
    english: "Bring it down a little.",
  },
  {
    intent: "meter",
    kannada: "ಮೀಟರ್ ಹಾಕಿ.",
    roman: "Meter haaki.",
    english: "Put the meter on.",
  },
  {
    intent: "local",
    kannada: "ದಿನಾ ಇದೇ ದಾರೀಲಿ ಹೋಗ್ತೀನಿ.",
    roman: "Dina ide daari-li hogteeni.",
    english: "I go this way every day.",
  },
  {
    intent: "offer",
    kannada: "ನೂರಾ ಐವತ್ತು ರೂಪಾಯಿ ಕೊಡ್ತೀನಿ.",
    roman: "Noora aivattu rupaayi kodteeni.",
    english: "I'll give you 150 rupees.",
  },
  {
    intent: "walk_away",
    kannada: "ಬೇಡ ಬಿಡಿ, ಬೇರೆ ಆಟೋ ನೋಡ್ತೀನಿ.",
    roman: "Beda bidi, bere auto nodteeni.",
    english: "Forget it, I'll find another auto.",
  },
  {
    intent: "accept",
    kannada: "ಸರಿ, ಹೋಗೋಣ.",
    roman: "Sari, hogona.",
    english: "Okay, let's go.",
  },
];

export const OPENING_LINE: Line = {
  kannada: "ಹೇಳಿ, ಎಲ್ಲಿಗೆ ಹೋಗ್ಬೇಕು?",
  roman: "Heli, ellige hogbeku?",
  english: "Tell me, where do you want to go?",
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

export const FARES = Object.keys(FARE_WORDS).map(Number);

export function isFare(value: unknown): value is number {
  return typeof value === "number" && value in FARE_WORDS;
}

/** How a fare appears in each version of a line, so the screen can point it out. */
export function fareText(fare: number): Line {
  const [kannada, roman] = FARE_WORDS[fare];
  return { kannada, roman, english: `₹${fare}` };
}

/** Put a real fare where a line says {fare}. */
export function fillFare(line: Line, fare: number): Line {
  const { kannada, roman, english } = fareText(fare);
  return {
    kannada: line.kannada.replaceAll("{fare}", kannada),
    roman: line.roman.replaceAll("{fare}", roman),
    english: line.english.replace(/\{fare\}( rupees)?/g, english),
  };
}
