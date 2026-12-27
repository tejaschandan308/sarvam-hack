// Spots an expected phrase in a transcript, even when it was heard slightly wrong:
// a short "haaki" comes back as "hockey".

export function matchPhrase<T extends { roman: string }>(transcript: string, phrases: T[]): T | null {
  const heard = soundsOf(transcript);
  return phrases.find((phrase) => sameSounds(heard, soundsOf(phrase.roman))) ?? null;
}

/**
 * Compares word by word. Kannada opposites can differ by one short word or ending
 * ("hogbeku", "hogbeda"), so each word only gets one slip for every four letters.
 */
function sameSounds(heard: string[], expected: string[]): boolean {
  if (heard.length !== expected.length) return false;
  // Two prices sound alike, and a wrong one costs money. They must match exactly.
  const exact = [...heard, ...expected].some((word) => /nur|\d/.test(word) || tensIn(word) !== null);
  return expected.every(
    (word, i) => slips(heard[i], word) <= (exact ? 0 : Math.floor(word.length / 4)),
  );
}

/** One spelling for the many ways to write a Kannada sound in English letters. */
export function soundsOf(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/ey\b|ee/g, "i")
    .replace(/oo/g, "u")
    .replace(/ck|c(?!h)/g, "k")
    .replace(/([td])h/g, "$1")
    .replace(/w/g, "v")
    .replace(/([a-z])\1+/g, "$1")
    .split(/\s+/)
    .filter(Boolean);
}

/** How many letters have to change to turn a into b (Levenshtein distance). */
function slips(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

const TENS: [RegExp, number][] = [
  [/tombat/, 90],
  [/[mn]bat/, 80],
  [/epat/, 70],
  [/ar[au]?vat/, 60],
  [/[iy]vat/, 50],
  [/nal[au]?vat/, 40],
  [/m[uo]vat/, 30],
  [/ipat/, 20],
  [/hat/, 10],
];

/** A whole word that's a number from 10 to 90, as in "aivattu". Part of one isn't enough: "hattira" means near. */
const tensIn = (word: string): number | null =>
  TENS.find(([sound]) => new RegExp(`^[aey]{0,2}(?:${sound.source})u?$`).test(word))?.[1] ?? null;

const ENGLISH_TENS = ["twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

/**
 * The amount someone names, as in "nooraivattu" (150), or null. Reads digits, Kannada numbers
 * from 10 to 390, and prices the way people say them in English, as in "one fifty".
 */
export function amountIn(text: string): number | null {
  const digits = text.match(/\d+/);
  if (digits) return Number(digits[0]);
  const english = text.toLowerCase().match(/\b(one|two|three)[\s-]+(\w+ty)\b/);
  const tens = english ? ENGLISH_TENS.indexOf(english[2]) : -1;
  if (english && tens >= 0) return ["one", "two", "three"].indexOf(english[1]) * 100 + 100 + (tens + 2) * 10;
  const alone = text.toLowerCase().match(/\b(ten|hundred|\w+ty)\b/)?.[1] ?? "";
  if (alone === "ten") return 10;
  if (alone === "hundred") return 100 + (amountIn(text.replace(/^.*?hundred( and)?/i, "")) ?? 0);
  if (ENGLISH_TENS.includes(alone)) return (ENGLISH_TENS.indexOf(alone) + 2) * 10;
  const words = soundsOf(text);
  // nooru, innooru and munnooru: 100, 200 and 300.
  const at = words.findIndex((word) => /^(i|mu)?nur/.test(word));
  if (at < 0) return words.map(tensIn).find((tens) => tens !== null) ?? null;
  const hundreds = words[at].startsWith("i") ? 200 : words[at].startsWith("mu") ? 300 : 100;
  // The rest can be the same word or the next one: "nooraivattu", "noora aivattu".
  const rest = words[at] + (words[at + 1] ?? "");
  return hundreds + (TENS.find(([sound]) => sound.test(rest))?.[1] ?? 0);
}
