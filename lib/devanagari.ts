// Kannada in Hindi letters, for learners who read Hindi. Both scripts were given the same layout in Unicode,
// so a letter only has to move over. The rest is about how a Hindi reader would say the result.

const APART = 0x0c80 - 0x0900;

/** Words Hindi already has its own spelling for. */
const KNOWN: Record<string, string> = { ಆಟೋ: "ऑटो", ಕಾಫಿ: "कॉफ़ी", ಫೇಮಸ್: "फ़ेमस" };

/** Hindi has no letters for these, so use the nearest. */
const NEAREST: Record<string, string> = { "ऎ": "ए", "ॆ": "े", "ऒ": "ओ", "ॊ": "ो", "ळ": "ल" };

export const inDevanagari = (text: string): string =>
  text
    .normalize("NFC")
    .replace(/[\u200c\u200d]/g, "")
    .replace(/(\p{Script=Kannada})\.(?=\s|$)/gu, "$1।")
    .replace(/\p{Script=Kannada}+/gu, (word) => KNOWN[word] ?? respell(word));

function respell(word: string): string {
  const moved = [...word].map((letter) => {
    const same = String.fromCodePoint(letter.codePointAt(0)! - APART);
    return NEAREST[same] ?? same;
  }).join("");
  // Hindi drops the "a" at the end of a word, so "beda" would be read as "bed". Write it out.
  if (/[क-ह]़?$/.test(moved)) return `${moved}ा`;
  // For the same reason, a word that really ends in a consonant doesn't need the mark that says so.
  return moved.replace(/्$/, "");
}
