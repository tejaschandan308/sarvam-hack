// Keeps the blanks, such as {fare}, safe while Sarvam translates a line.

/** Stand in for {fare} and the rest, so a sentence reads naturally to the translator. */
const SAMPLES: Record<string, string> = {
  fare: "₹150", before: "₹250", left: "₹380", count: "7", total: "8",
  line: "Meter haaki", meaning: "less", reason: "That was English", language: "English",
  speaker: "Manju", word: "Hogteeni", alone: "3", practise: "2", place: "Darshini", hear: "Hear it", speak: "Tap to speak", finish: "Tap to finish", button: "Can't speak now", n: "1", next: "2",
};
const BLANKS = /\{(\w+)\}/g;
/** Kannada quoted in a note, such as [Meter haaki]. It has to come back as it was. */
const QUOTES = /\[[^\]]+\]/g;
const RUPEES = "रुपये|रुपए|ரூபாய்|రూపాయలు|രൂപ";

export const withSamples = (text: string): string => text.replace(BLANKS, (_, name) => SAMPLES[name]);

/** Puts {fare} and the rest back where their stand-ins ended up. */
export function restore(original: string, translated: string): string {
  return [...original.matchAll(BLANKS)].reduce((text, [blank, name]) => {
    const amount = SAMPLES[name].match(/^₹(\d+)$/)?.[1];
    return amount
      ? text.replace(new RegExp(`₹\\s?${amount}(?!\\d)|(?<!\\d)${amount} (?:${RUPEES})(?![\\p{L}\\p{M}])|(?:${RUPEES}) ${amount}(?!\\d)`, "u"), blank)
      : text.replace(SAMPLES[name], blank);
  }, translated);
}

const count = (all: string[], one: string) => all.filter((each) => each === one).length;

/**
 * What a translation got wrong that would show a learner something untrue: a blank or a quote that went missing, or
 * a number the original doesn't have, such as a sample fare that would then show whatever the real fare was.
 */
export function problems(original: string, translated: string): string[] {
  const kept = (text: string): string[] => [...(text.match(BLANKS) ?? []), ...(text.match(QUOTES) ?? [])];
  const numbers = (text: string): string[] => text.match(/\p{Nd}+/gu) ?? [];
  const before = kept(original);
  const after = kept(translated);
  return [
    ...new Set([
      ...before.filter((each) => count(after, each) < count(before, each)).map((each) => `lost ${each}`),
      ...after.filter((each) => count(after, each) > count(before, each)).map((each) => `added ${each}`),
      ...numbers(translated).filter((each) => !numbers(original).includes(each)).map((each) => `added ${each}`),
    ]),
  ];
}
