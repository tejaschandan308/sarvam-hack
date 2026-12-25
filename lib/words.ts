// What each word means, for the dotted words you can tap and the words taught before a round.
// Every word in a hand-written line must be here. Have a native speaker check any change.

import { FARES, fareText, type Intent } from "./scene.ts";

export type Word = { roman: string; kannada: string; english: string };

/** By how it's written in the lines, in small letters: the Kannada, then what it means there. */
const MEANINGS: Record<string, [kannada: string, english: string]> = {
  aagalla: ["ಆಗಲ್ಲ", "not possible"],
  aagutte: ["ಆಗುತ್ತೆ", "it will be"],
  aaytu: ["ಆಯ್ತು", "it has become"],
  // On its own at the start of a line, it agrees.
  "aaytu,": ["ಆಯ್ತು", "okay, done"],
  adanne: ["ಅದನ್ನೇ", "that same thing"],
  adella: ["ಅದೆಲ್ಲ", "all that"],
  adirli: ["ಅದಿರ್ಲಿ", "leave that aside"],
  ashtakke: ["ಅಷ್ಟಕ್ಕೆ", "for that much"],
  auto: ["ಆಟೋ", "auto"],
  banni: ["ಬನ್ನಿ", "come"],
  beda: ["ಬೇಡ", "don't want it"],
  bedvaa: ["ಬೇಡ್ವಾ", "don't you want it?"],
  bekaa: ["ಬೇಕಾ", "do you want?"],
  beku: ["ಬೇಕು", "want, need"],
  bere: ["ಬೇರೆ", "another"],
  bidi: ["ಬಿಡಿ", "leave it, never mind"],
  bisi: ["ಬಿಸಿ", "hot"],
  coffee: ["ಕಾಫಿ", "coffee"],
  "daari-li": ["ದಾರೀಲಿ", "on the road"],
  dhanyavaada: ["ಧನ್ಯವಾದ", "thank you"],
  dina: ["ದಿನಾ", "every day"],
  duddu: ["ದುಡ್ಡು", "money"],
  ellige: ["ಎಲ್ಲಿಗೆ", "where to"],
  enandri: ["ಏನಂದ್ರಿ", "what did you say?"],
  enu: ["ಏನು", "what"],
  eshtaaytu: ["ಎಷ್ಟಾಯ್ತು", "how much is it?"],
  eshtu: ["ಎಷ್ಟು", "how much, how many"],
  famous: ["ಫೇಮಸ್", "famous"],
  haaki: ["ಹಾಕಿ", "put, add"],
  haakli: ["ಹಾಕ್ಲಿ", "shall I add"],
  heli: ["ಹೇಳಿ", "tell me, say it"],
  helteera: ["ಹೇಳ್ತೀರಾ", "will you say"],
  hogbeku: ["ಹೋಗ್ಬೇಕು", "need to go"],
  hogona: ["ಹೋಗೋಣ", "let's go"],
  hogteeni: ["ಹೋಗ್ತೀನಿ", "I go"],
  horate: ["ಹೊರಟೆ", "I'm off"],
  ide: ["ಇದೇ", "this very"],
  innond: ["ಇನ್ನೊಂದ್", "one more"],
  innu: ["ಇನ್ನೂ", "even more"],
  ippattu: ["ಇಪ್ಪತ್ತು", "20"],
  jaasti: ["ಜಾಸ್ತಿ", "a lot, too much"],
  jaastina: ["ಜಾಸ್ತಿನಾ", "more?"],
  kadime: ["ಕಡಿಮೆ", "less"],
  kahi: ["ಕಹಿ", "bitter"],
  "kannada-dalli": ["ಕನ್ನಡದಲ್ಲಿ", "in Kannada"],
  kannadadalli: ["ಕನ್ನಡದಲ್ಲಿ", "in Kannada"],
  kodi: ["ಕೊಡಿ", "give"],
  kodteeni: ["ಕೊಡ್ತೀನಿ", "I'll give"],
  kone: ["ಕೊನೆ", "last"],
  kootkolli: ["ಕೂತ್ಕೊಳ್ಳಿ", "sit down"],
  "koramangala-kka": ["ಕೋರಮಂಗಲಕ್ಕಾ", "to Koramangala?"],
  "koramangala-kke": ["ಕೋರಮಂಗಲಕ್ಕೆ", "to Koramangala"],
  kottilla: ["ಕೊಟ್ಟಿಲ್ಲ", "haven't given"],
  maadi: ["ಮಾಡಿ", "make it, do it"],
  matte: ["ಮತ್ತೆ", "again"],
  meter: ["ಮೀಟರ್", "the fare meter"],
  naanu: ["ನಾನು", "I"],
  nam: ["ನಮ್", "our"],
  nodteeni: ["ನೋಡ್ತೀನಿ", "I'll look for"],
  ondu: ["ಒಂದು", "one"],
  "rate-u": ["ರೇಟು", "price"],
  rupaayi: ["ರೂಪಾಯಿ", "rupees"],
  saaku: ["ಸಾಕು", "is enough"],
  sakkare: ["ಸಕ್ಕರೆ", "sugar"],
  sakkarene: ["ಸಕ್ಕರೆನೇ", "sugar at all"],
  sala: ["ಸಲ", "times"],
  sari: ["ಸರಿ", "okay"],
  sihi: ["ಸಿಹಿ", "sweet"],
  swalpa: ["ಸ್ವಲ್ಪ", "a little"],
  togolli: ["ತಗೊಳ್ಳಿ", "take it, here you go"],
  tumba: ["ತುಂಬಾ", "very"],
};

/** New words for each round of the ride, so you meet them before you need them. */
const TEACHES: Partial<Record<Intent, string[]>> = {
  destination: ["ellige", "hogbeku"],
  too_costly: ["aagutte", "tumba", "jaasti"],
  ask_reduce: ["swalpa", "kadime", "maadi"],
  meter: ["kodi", "haaki"],
  accept: ["sari", "hogona"],
};

export function word(roman: string): Word {
  const [kannada, english] = MEANINGS[roman];
  return { roman, kannada, english };
}

export const wordsFor = (intent: Intent): Word[] => (TEACHES[intent] ?? []).map(word);

const NUMBERS = new Map(
  FARES.map((fare) => {
    const { kannada, roman } = fareText(fare);
    return [roman, { kannada, roman, english: String(fare) }];
  }),
);
const letters = (text: string) => text.toLowerCase().replace(/[^\p{L}\s-]/gu, "");

/** Splits a line into its words. A price stays in one piece, and a word we can't explain has no meaning. */
export function wordsIn(roman: string): { text: string; word: Word | null }[] {
  const texts = roman.split(" ");
  const found = [];
  for (let i = 0; i < texts.length; i++) {
    const pair = texts.slice(i, i + 2).join(" ");
    const number = NUMBERS.get(letters(pair));
    if (number && i + 1 < texts.length) {
      found.push({ text: pair, word: number });
      i++;
      continue;
    }
    const text = texts[i];
    const key = [text.toLowerCase(), letters(text)].find((each) => Object.hasOwn(MEANINGS, each));
    found.push({ text, word: key ? { ...word(key), roman: letters(text) } : (NUMBERS.get(letters(text)) ?? null) });
  }
  return found;
}
