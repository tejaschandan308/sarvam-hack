// What Kannada means, and the words on the screen, in whichever language the learner reads. Each language
// is one file in content/meanings with the same ids, so adding one is a new file and a line in LANGUAGES.

import en from "../content/meanings/en.json" with { type: "json" };
import hi from "../content/meanings/hi.json" with { type: "json" };
import ml from "../content/meanings/ml.json" with { type: "json" };
import ta from "../content/meanings/ta.json" with { type: "json" };
import te from "../content/meanings/te.json" with { type: "json" };
import type { Script } from "./scripts.ts";

type Kind = "words" | "lines" | "tasks" | "notes" | "patterns" | "screen";
type Meanings = Record<Kind, Record<string, string>>;

/**
 * name is what its readers call it. english is for telling the AI which language to answer in.
 * script is the letters they read it in, which Kannada starts in too until they pick others.
 */
export const LANGUAGES = {
  en: { name: "English", english: "English", script: "latin", meanings: en as Meanings },
  hi: { name: "हिन्दी", english: "Hindi, in Devanagari", script: "devanagari", meanings: hi as Meanings },
  ta: { name: "தமிழ்", english: "Tamil, in Tamil script", script: "tamil", meanings: ta as Meanings },
  te: { name: "తెలుగు", english: "Telugu, in Telugu script", script: "telugu", meanings: te as Meanings },
  ml: { name: "മലയാളം", english: "Malayalam, in Malayalam script", script: "malayalam", meanings: ml as Meanings },
} satisfies Record<string, { name: string; english: string; script: Script; meanings: Meanings }>;
export type Language = keyof typeof LANGUAGES;
export const isLanguage = (value: unknown): value is Language =>
  typeof value === "string" && Object.hasOwn(LANGUAGES, value);

/** The same meaning in every language we have it in. Empty when there is nothing to explain. */
export type Meaning = Partial<Record<Language, string>>;

export function meaningOf(kind: Kind, id: string): Meaning {
  const found = Object.entries(LANGUAGES).filter(([, { meanings }]) => Object.hasOwn(meanings[kind], id));
  return Object.fromEntries(found.map(([language, { meanings }]) => [language, meanings[kind][id]]));
}

/** A button, a heading, or anything else the app itself says. */
export type TextId = keyof typeof en.screen;

/** Fills in blanks such as {fare}. It stays in every language, so it can be kept and shown later. */
export function text(id: TextId, blanks: Record<string, string | number> = {}): Meaning {
  const fill = (words: string) => words.replace(/\{(\w+)\}/g, (blank, name) => String(blanks[name] ?? blank));
  return Object.fromEntries(Object.entries(meaningOf("screen", id)).map(([language, words]) => [language, fill(words)]));
}

/** Only the first of a word's meanings, for when there's no room for more. The one our lines use is written first. */
export const shortOf = (meaning: Meaning): Meaning =>
  Object.fromEntries(Object.entries(meaning).map(([language, words]) => [language, words.split(", ")[0]]));

/** English fills in for anything a language doesn't have yet. */
export const explain = (meaning: Meaning, language: Language): string => meaning[language] ?? meaning.en ?? "";
