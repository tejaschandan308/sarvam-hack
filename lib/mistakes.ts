// The one thing to change when he understood you but there's a better way to say it. It only compares the two
// sentences, so it can't invent a grammar rule. When they differ in more than one way, the better line is enough.

import type { TextId } from "./explain.ts";
import { soundsOf } from "./match.ts";
import type { Line } from "./scene.ts";

type Spellings = Pick<Line, "roman" | "kannada">;
/** word is what to say, never what they got wrong. */
export type Fix = { text: Extract<TextId, `fix-${string}`>; word?: Spellings };

const inKannada = (text: string) => text.replace(/[^\p{L}\p{M}\s]/gu, "").split(/\s+/).filter(Boolean);

function sharedStart(a: string, b: string): number {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return i;
}

/** said is Kannada script when we have it, because that keeps their mistakes. Otherwise English letters. */
export function fixFor(said: string, better: Spellings): Fix | null {
  // An amount in digits has no words to compare.
  if (/\p{Nd}/u.test(said)) return null;
  const isScript = /\p{Script=Kannada}/u.test(said);
  const split = isScript ? inKannada : soundsOf;
  const theirs = split(said);
  const right = split(isScript ? better.kannada : better.roman);
  const romans = better.roman.split(/\s+/).filter(Boolean);
  const kannadas = better.kannada.split(/\s+/).filter(Boolean);
  // Without a spelling in both for each word, there's no way to show just one.
  if (romans.length !== right.length || kannadas.length !== right.length) return null;
  const bare = (text: string) => text.replace(/[^\p{L}\p{M}-]/gu, "");
  const wordAt = (i: number): Spellings => ({ roman: bare(romans[i]).toLowerCase(), kannada: bare(kannadas[i]) });

  if (theirs.length === right.length) {
    const wrong = right.flatMap((word, i) => (word === theirs[i] ? [] : i));
    if (wrong.length === 1) {
      const [i] = wrong;
      const shared = sharedStart(theirs[i], right[i]);
      const isEnding = shared >= 2 && shared >= Math.min(theirs[i].length, right[i].length) / 2;
      return { text: isEnding ? "fix-ending" : "fix-word", word: wordAt(i) };
    }
    const isSameWords = [...theirs].sort().join(" ") === [...right].sort().join(" ");
    return wrong.length > 1 && isSameWords ? { text: "fix-order" } : null;
  }
  if (theirs.length === right.length - 1) {
    const at = right.findIndex((word, i) => word !== theirs[i]);
    const rest = right.filter((_, i) => i !== at);
    if (rest.every((word, i) => word === theirs[i])) return { text: "fix-missing", word: wordAt(at) };
  }
  return null;
}
