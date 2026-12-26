// What Kannada means, and the words on the screen, in whichever language the learner reads. Each language
// is one file in content/meanings with the same ids, so adding one is a new file and a line in LANGUAGES.

import en from "../content/meanings/en.json" with { type: "json" };
import hi from "../content/meanings/hi.json" with { type: "json" };
import { inDevanagari } from "./devanagari.ts";

type Kind = "words" | "lines" | "tasks" | "notes" | "screen";
type Meanings = Record<Kind, Record<string, string>>;

/**
 * name is what its readers call it. english is for telling the AI which language to answer in.
 * spell writes Kannada in letters they can read. Without it, they get English letters.
 */
export const LANGUAGES = {
  en: { name: "English", english: "English", spell: null, meanings: en as Meanings },
  hi: { name: "हिन्दी", english: "Hindi, in Devanagari", spell: inDevanagari, meanings: hi as Meanings },
};
export type Language = keyof typeof LANGUAGES;
export const isLanguage = (value: unknown): value is Language =>
  typeof value === "string" && Object.hasOwn(LANGUAGES, value);

/** The same meaning in every language we have it in. Empty when there is nothing to explain. */
export type Meaning = Partial<Record<Language, string>>;

export function meaningOf(kind: Kind, id: string): Meaning {
  const found = Object.entries(LANGUAGES).filter(([, { meanings }]) => Object.hasOwn(meanings[kind], id));
  return Object.fromEntries(found.map(([language, { meanings }]) => [language, meanings[kind][id]]));
}

/** Kannada in letters the learner can read. */
export function spelled({ roman, kannada }: { roman: string; kannada: string }, language: Language): string {
  const { spell } = LANGUAGES[language];
  return spell && /\p{Script=Kannada}/u.test(kannada) ? spell(kannada) : roman;
}

/** A button, a heading, or anything else the app itself says. */
export type TextId = keyof typeof en.screen;

/** Fills in blanks such as {fare}. It stays in every language, so it can be kept and shown later. */
export function text(id: TextId, blanks: Record<string, string | number> = {}): Meaning {
  const fill = (words: string) => words.replace(/\{(\w+)\}/g, (blank, name) => String(blanks[name] ?? blank));
  return Object.fromEntries(Object.entries(meaningOf("screen", id)).map(([language, words]) => [language, fill(words)]));
}

/** English fills in for anything a language doesn't have yet. */
export const explain = (meaning: Meaning, language: Language): string => meaning[language] ?? meaning.en ?? "";
