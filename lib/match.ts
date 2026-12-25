// Spots an expected phrase in a transcript, even when it was heard slightly wrong:
// a short "haaki" comes back as "hockey".

import type { Line } from "./scene.ts";

export function matchPhrase<T extends Line>(transcript: string, phrases: T[]): T | null {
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
  const exact = [...heard, ...expected].some((word) => /nur|\d/.test(word));
  return expected.every(
    (word, i) => slips(heard[i], word) <= (exact ? 0 : Math.floor(word.length / 4)),
  );
}

/** One spelling for the many ways to write a Kannada sound in English letters. */
function soundsOf(text: string): string[] {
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
