// Kannada in Hindi letters, for learners who read Hindi.

import { BLOCK, moved, writer } from "./indic.ts";

/** Words Hindi already has its own spelling for. */
const KNOWN: Record<string, string> = { ಆಟೋ: "ऑटो", ಕಾಫಿ: "कॉफ़ी", ಫೇಮಸ್: "फ़ेमस" };

/** Hindi has no letters for these, so use the nearest. */
const NEAREST: Record<string, string> = { "ऎ": "ए", "ॆ": "े", "ऒ": "ओ", "ॊ": "ो", "ळ": "ल" };

const respelled = writer(KNOWN, (word) => {
  const near = moved(word, BLOCK.devanagari).replace(/./gu, (letter) => NEAREST[letter] ?? letter);
  // Hindi drops the "a" at the end of a word, so "beda" would be read as "bed". Write it out.
  if (/[क-ह]़?$/.test(near)) return `${near}ा`;
  // For the same reason, a word that really ends in a consonant doesn't need the mark that says so.
  return near.replace(/्$/, "");
});

/** Hindi ends a sentence with a bar, not a dot. */
export const inDevanagari = (text: string): string =>
  respelled(text.replace(/(\p{Script=Kannada})\.(?=\s|$)/gu, "$1।"));
