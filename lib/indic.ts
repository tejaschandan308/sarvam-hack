// Kannada in the letters of other Indian languages. Most of these scripts were given the same layout in Unicode,
// so a letter only has to move over. The rest is about how someone who reads that language would say the result.

const KANNADA = 0x0c80;
/** Where each script starts. */
export const BLOCK = { devanagari: 0x0900, tamil: 0x0b80, telugu: 0x0c00, malayalam: 0x0d00 };

/** The letters of one script in the same place of another. */
export const moved = (word: string, to: number): string =>
  [...word].map((letter) => String.fromCodePoint(letter.codePointAt(0)! - KANNADA + to)).join("");

/** known has the words a language already has its own spelling for. */
export const writer = (known: Record<string, string>, respell: (word: string) => string) => (text: string): string =>
  text
    .normalize("NFC")
    .replace(/[\u200c\u200d]/g, "")
    .replace(/[೦-೯]/g, (digit) => String(digit.codePointAt(0)! - 0x0ce6))
    .replace(/\p{Script=Kannada}+/gu, (word) => known[word] ?? respell(word));

/**
 * Malayalam and Tamil readers soften a single stop after a vowel: "beku" would come out as "begu".
 * They write a hard one twice, the way Baku and hockey are written.
 */
const hardened = (word: string) => word.replace(/(?<=[^್ಂ])[ಕಚಟತಪ](?!್)/gu, (stop) => `${stop}್${stop}`);

export const inTelugu = writer({ ಕಾಫಿ: "కాఫీ" }, (word) => moved(word, BLOCK.telugu));

const CHILLU: Record<string, string> = { ന: "ൻ", ര: "ർ", ല: "ൽ", ള: "ൾ", ണ: "ൺ" };

export const inMalayalam = writer({ ಆಟೋ: "ഓട്ടോ", ಮೀಟರ್: "മീറ്റർ", ರೂಪಾಯಿ: "രൂപായി" }, (word) =>
  moved(hardened(word), BLOCK.malayalam)
    .replace(/ൌ/g, "ൗ")
    // The dot is read as "m", so other sounds need their own letter: "ondu", not "omdu".
    .replace(/ം(?=[തഥദധന])/g, "ന്")
    .replace(/ം(?=[ടഠഡഢ])/g, "ണ്")
    .replace(/ം(?=[ചഛജഝ])/g, "ഞ്")
    // Malayalam has its own letters for a consonant that ends a syllable.
    .replace(/മ്$/, "ം")
    .replace(/([രള])്(?!\1|[യവ]|$)/g, (_, letter) => CHILLU[letter])
    .replace(/([നരലളണ])്$/, (_, letter) => CHILLU[letter]));

/** Tamil writes a whole row of sounds with one letter, and where it stands tells you which. */
const TAMIL: Record<string, string> = Object.fromEntries(
  Object.entries({
    ಕಖಗಘ: "க", ಚಛ: "ச", ಜಝ: "ஜ", ಟಠಡಢ: "ட", ತಥದಧ: "த", ಪಬಭ: "ப", ಫ: "ஃப", ಶ: "ஷ", "ೃ": "்ரு", "ಃ": "",
  }).flatMap(([letters, tamil]) => [...letters].map((letter) => [letter, tamil])),
);
const NASAL: Record<string, string> = { க: "ங்", ச: "ஞ்", ஜ: "ஞ்", ட: "ண்", த: "ந்", ப: "ம்" };
/** What Tamil books use where a letter would be read hard but is soft: ப³ is "b". Without it, "banni" is a pig. */
export const SOFT = "³";

/** Soft at the start of a word, before another consonant, and after another stop. Anywhere else Tamil softens it anyway. */
const marked = (word: string) =>
  word
    .replace(/^([ಗಘಡಢದಧಬಭ][ಾ-ೌ್]?)/u, `$1${SOFT}`)
    .replace(/(?<=[^ಂ].*|^.)([ಗಘಡಢದಧಬಭ]್)(?=\p{L})/gu, (stop, _, at) => (word[at - 1] === "ಂ" ? stop : stop + SOFT))
    .replace(/([ಕ-ನಪ-ಭ])್(³?)([ಗಘಡಢದಧಬಭ])([ಾ-ೌ]?)/gu, (all, first, mark, second, vowel) =>
      first === second ? all : `${first}್${mark}${second}${vowel}${SOFT}`);

export const inTamil = writer({ ಕಾಫಿ: "காபி" }, (word) =>
  [...marked(hardened(word).replace(/(?<=[ಯರಳ]್)ತ(?!್)/gu, "ತ್ತ"))]
    .map((letter) => (letter === SOFT ? letter : TAMIL[letter] ?? moved(letter, BLOCK.tamil)))
    .join("")
    .replace(/ஂ(.?)/gu, (_, next) => (NASAL[next] ?? "ம்") + next)
    // Tamil has two letters for "n". The first is only for the start of a word and before "t" or "d".
    .replace(/(?<=.)ந(?!்த)/gu, "ன"));
