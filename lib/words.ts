// The words in the lines, for the dotted words you can tap, the words taught before a round and My Kannada.
// What they mean is in content/meanings, once per language. Have a native speaker check any change.

import { meaningOf, type Meaning } from "./explain.ts";
import { spelled, type Script } from "./scripts.ts";
import { soundsOf } from "./match.ts";
import { fareText, PRICES } from "./scene.ts";

/** id is null for a price: it can be tapped, but it isn't a word to collect. */
export type Word = { id: string | null; roman: string; kannada: string; meaning: Meaning };

/**
 * Every word in a hand-written line, by its id. Progress is saved under these ids, so don't rename one.
 * After a colon is a second meaning of the same word.
 */
const WORDS: Record<string, string> = {
  aagalla: "ಆಗಲ್ಲ",
  aagutte: "ಆಗುತ್ತೆ",
  aaytu: "ಆಯ್ತು",
  "aaytu:okay": "ಆಯ್ತು",
  adanne: "ಅದನ್ನೇ",
  adella: "ಅದೆಲ್ಲ",
  adirli: "ಅದಿರ್ಲಿ",
  akki: "ಅಕ್ಕಿ",
  ardha: "ಅರ್ಧ",
  ashtakke: "ಅಷ್ಟಕ್ಕೆ",
  auto: "ಆಟೋ",
  baalehannu: "ಬಾಳೆಹಣ್ಣು",
  balakkaa: "ಬಲಕ್ಕಾ",
  balakke: "ಬಲಕ್ಕೆ",
  bandaaga: "ಬಂದಾಗ",
  banni: "ಬನ್ನಿ",
  bantu: "ಬಂತು",
  barli: "ಬರ್ಲಿ",
  barteeni: "ಬರ್ತೀನಿ",
  beda: "ಬೇಡ",
  bedvaa: "ಬೇಡ್ವಾ",
  bekaa: "ಬೇಕಾ",
  beku: "ಬೇಕು",
  bere: "ಬೇರೆ",
  bidi: "ಬಿಡಿ",
  bisi: "ಬಿಸಿ",
  cheela: "ಚೀಲ",
  chillare: "ಚಿಲ್ಲರೆ",
  coffee: "ಕಾಫಿ",
  cover: "ಕವರ್",
  daari: "ದಾರಿ",
  "daari-li": "ದಾರೀಲಿ",
  dhanyavaada: "ಧನ್ಯವಾದ",
  dina: "ದಿನಾ",
  duddu: "ದುಡ್ಡು",
  edakkaa: "ಎಡಕ್ಕಾ",
  edakke: "ಎಡಕ್ಕೆ",
  eega: "ಈಗ",
  ella: "ಎಲ್ಲಾ",
  elli: "ಎಲ್ಲಿ",
  ellige: "ಎಲ್ಲಿಗೆ",
  enandri: "ಏನಂದ್ರಿ",
  entu: "ಎಂಟು",
  enu: "ಏನು",
  eradu: "ಎರಡು",
  eshtaaytu: "ಎಷ್ಟಾಯ್ತು",
  eshtu: "ಎಷ್ಟು",
  famous: "ಫೇಮಸ್",
  gantege: "ಗಂಟೆಗೆ",
  gudisi: "ಗುಡಿಸಿ",
  haaki: "ಹಾಕಿ",
  haakli: "ಹಾಕ್ಲಿ",
  haalu: "ಹಾಲು",
  hatti: "ಹತ್ತಿ",
  heli: "ಹೇಳಿ",
  helteera: "ಹೇಳ್ತೀರಾ",
  hogbeku: "ಹೋಗ್ಬೇಕು",
  hogi: "ಹೋಗಿ",
  hogona: "ಹೋಗೋಣ",
  hogteeni: "ಹೋಗ್ತೀನಿ",
  hogutta: "ಹೋಗುತ್ತಾ",
  hogutte: "ಹೋಗುತ್ತೆ",
  horate: "ಹೊರಟೆ",
  ide: "ಇದೇ",
  "ide:is": "ಇದೆ",
  ideyaa: "ಇದೆಯಾ",
  idu: "ಇದು",
  iliri: "ಇಳೀರಿ",
  illa: "ಇಲ್ಲ",
  illi: "ಇಲ್ಲಿ",
  innond: "ಇನ್ನೊಂದ್",
  innu: "ಇನ್ನೂ",
  ippattu: "ಇಪ್ಪತ್ತು",
  ivattu: "ಇವತ್ತು",
  jaasti: "ಜಾಸ್ತಿ",
  jaastina: "ಜಾಸ್ತಿನಾ",
  kade: "ಕಡೆ",
  kadime: "ಕಡಿಮೆ",
  kahi: "ಕಹಿ",
  "kannada-dalli": "ಕನ್ನಡದಲ್ಲಿ",
  kilo: "ಕಿಲೋ",
  kittale: "ಕಿತ್ತಳೆ",
  kodi: "ಕೊಡಿ",
  kodteeni: "ಕೊಡ್ತೀನಿ",
  kodteera: "ಕೊಡ್ತೀರಾ",
  kone: "ಕೊನೆ",
  kootkolli: "ಕೂತ್ಕೊಳ್ಳಿ",
  "koramangala-kka": "ಕೋರಮಂಗಲಕ್ಕಾ",
  "koramangala-kke": "ಕೋರಮಂಗಲಕ್ಕೆ",
  kottilla: "ಕೊಟ್ಟಿಲ್ಲ",
  maadi: "ಮಾಡಿ",
  maadla: "ಮಾಡ್ಲಾ",
  maadli: "ಮಾಡ್ಲಿ",
  majestic: "ಮೆಜೆಸ್ಟಿಕ್",
  mane: "ಮನೆ",
  matte: "ಮತ್ತೆ",
  meter: "ಮೀಟರ್",
  mosaru: "ಮೊಸರು",
  munde: "ಮುಂದೆ",
  mundenaa: "ಮುಂದೆನಾ",
  naadiddu: "ನಾಡಿದ್ದು",
  naale: "ನಾಳೆ",
  naanu: "ನಾನು",
  nam: "ನಮ್",
  namaskara: "ನಮಸ್ಕಾರ",
  nillisi: "ನಿಲ್ಲಿಸಿ",
  nillislaa: "ನಿಲ್ಲಿಸ್ಲಾ",
  nillisli: "ನಿಲ್ಲಿಸ್ಲಿ",
  nodteeni: "ನೋಡ್ತೀನಿ",
  ondu: "ಒಂದು",
  oresi: "ಒರೆಸಿ",
  packet: "ಪ್ಯಾಕೆಟ್",
  paravaagilla: "ಪರವಾಗಿಲ್ಲ",
  raja: "ರಜಾ",
  "rate-u": "ರೇಟು",
  rupaayi: "ರೂಪಾಯಿ",
  saaku: "ಸಾಕು",
  sakkare: "ಸಕ್ಕರೆ",
  sakkarene: "ಸಕ್ಕರೆನೇ",
  sala: "ಸಲ",
  sari: "ಸರಿ",
  sebu: "ಸೇಬು",
  seeda: "ಸೀದಾ",
  seri: "ಸೇರಿ",
  sigona: "ಸಿಗೋಣ",
  sihi: "ಸಿಹಿ",
  swalpa: "ಸ್ವಲ್ಪ",
  ticket: "ಟಿಕೆಟ್",
  tirugi: "ತಿರುಗಿ",
  togolli: "ತಗೊಳ್ಳಿ",
  tumba: "ತುಂಬಾ",
  upi: "ಯುಪಿಐ",
  yaava: "ಯಾವ",
  yaavaaga: "ಯಾವಾಗ",
};

/** Other ways a word gets written, in the lines or when Sarvam hears it. */
const SPELLINGS: Record<string, string> = {
  // On its own at the start of a line, it agrees.
  "aaytu,": "aaytu:okay",
  "ಆಯ್ತು,": "aaytu:okay",
  // "This very road" is another word that sounds the same, and it never ends a sentence.
  "ide.": "ide:is",
  kannadadalli: "kannada-dalli",
  aayitu: "aaytu",
  eshtaayitu: "eshtaaytu",
  hogabeku: "hogbeku",
};

/** You knew these before you came, so there's nothing to collect. */
const BORROWED = ["auto", "coffee", "cover", "famous", "kilo", "majestic", "meter", "packet", "ticket", "upi"];

export const word = (id: string): Word => ({
  id,
  roman: id.split(":")[0],
  kannada: WORDS[id],
  meaning: meaningOf("words", id),
});

export const isWord = (id: string) => Object.hasOwn(WORDS, id);

const NUMBERS = new Map(
  PRICES.flatMap((fare) => {
    const { kannada, roman } = fareText(fare);
    const number: Word = { id: null, kannada, roman, meaning: { en: String(fare) } };
    return [[roman, number], [kannada, number]];
  }),
);
const BY_KANNADA = new Map(Object.keys(WORDS).reverse().map((id) => [WORDS[id], id]));
const letters = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{M}\s-]/gu, "");

function idOf(text: string): string | undefined {
  for (const each of [text.toLowerCase(), letters(text)]) {
    if (Object.hasOwn(SPELLINGS, each)) return SPELLINGS[each];
    if (isWord(each)) return each;
  }
  return BY_KANNADA.get(letters(text));
}

/**
 * Splits a line into its words, in English letters or in Kannada. A price stays in one piece,
 * and a word we can't explain has no meaning.
 */
export function wordsIn(line: string): { text: string; word: Word | null }[] {
  const texts = line.split(" ");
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
    const id = idOf(text);
    found.push({ text, word: id ? { ...word(id), roman: letters(text) } : (NUMBERS.get(letters(text)) ?? null) });
  }
  return found;
}

/** Words that are best learned together. */
const TOGETHER = [["swalpa", "kadime"], ["tumba", "jaasti"]];

/** The words that belong with this one, itself included. */
export const partnersOf = (id: string): string[] => TOGETHER.find((ids) => ids.includes(id)) ?? [id];

/** One word of a line as it's written there, in both spellings. */
export type Piece = { roman: string; kannada: string; word: Word | null };

/** Both spellings have the same words, in the same order. */
export function piecesOf({ roman, kannada }: { roman: string; kannada: string }): Piece[] {
  const written = wordsIn(kannada);
  return wordsIn(roman).map(({ text, word }, i) => ({ roman: text, kannada: written[i]?.text ?? "", word }));
}

/** The words in a line that are worth collecting. */
export const idsIn = (line: string): string[] => [
  ...new Set(wordsIn(line).flatMap(({ word }) => (word?.id && !BORROWED.includes(word.id) ? word.id : []))),
];

const joined = (text: string) => soundsOf(text.replaceAll("-", "")).join("");
const BY_SOUND = new Map(
  [
    ...Object.entries(SPELLINGS).filter(([text]) => /^[a-z]+$/.test(text)),
    ...Object.keys(WORDS).filter((id) => !id.includes(":")).map((id) => [id, id]),
  ].map(([text, id]) => [joined(text), id]),
);

/** The words someone really said. A sentence can be right without the word you expected, so only these count. */
export const idsHeard = (transcript: string): string[] =>
  idsIn(transcript.replace(/\bide\b(?!\s+daari)/gi, "ide.").split(/\s+/).map((text) => BY_SOUND.get(joined(text)) ?? text).join(" "));

/** Notes quote Kannada as [Meter haaki], so it can follow the letters the learner reads. */
export const quoting = (note: string, script: Script): string =>
  note.replace(/\[([^\]]+)\]/g, (_, roman: string) =>
    spelled({ roman, kannada: roman.toLowerCase().split(" ").map((id) => WORDS[id]).join(" ") }, script));
