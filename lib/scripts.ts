// The letters Kannada is written in. This is the learner's own choice, apart from the language it's explained in:
// someone can read Hindi meanings and still want the Kannada in English letters, or in Kannada itself.

import { inDevanagari } from "./devanagari.ts";
import type { TextId } from "./explain.ts";
import { inMalayalam, inTamil, inTelugu, SOFT } from "./indic.ts";

/**
 * spell writes Kannada in these letters. Null means the English spelling every line already has.
 * lang is who reads these letters, so a screen reader picks a voice that can.
 */
export const SCRIPTS = {
  latin: { name: "letters-latin", lang: "en", spell: null },
  devanagari: { name: "letters-devanagari", lang: "hi", spell: inDevanagari },
  tamil: { name: "letters-tamil", lang: "ta", spell: inTamil },
  telugu: { name: "letters-telugu", lang: "te", spell: inTelugu },
  malayalam: { name: "letters-malayalam", lang: "ml", spell: inMalayalam },
  kannada: { name: "letters-kannada", lang: "kn", spell: (text: string) => text },
} satisfies Record<string, { name: TextId; lang: string; spell: ((text: string) => string) | null }>;
export type Script = keyof typeof SCRIPTS;
export const isScript = (value: unknown): value is Script =>
  typeof value === "string" && Object.hasOwn(SCRIPTS, value);

/** English letters fill in when there's no Kannada to go by. */
export function spelled({ roman, kannada }: { roman: string; kannada: string }, script: Script): string {
  const { spell } = SCRIPTS[script];
  return spell && /\p{Script=Kannada}/u.test(kannada) ? spell(kannada) : roman;
}

/** Whether any of this has the small mark that Tamil letters need, so it can be explained. */
export const hasSoftMarks = (lines: { roman: string; kannada: string }[], script: Script): boolean =>
  lines.some((line) => spelled(line, script).includes(SOFT));

/** What to offer: English letters, the ones they read already, and Kannada. Never hides the one in use. */
export const scriptsFor = (own: Script, current: Script): Script[] =>
  [...new Set<Script>(["latin", own, current, "kannada"])].sort((a, b) => Number(a === "kannada") - Number(b === "kannada"));
