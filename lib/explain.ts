// What Kannada means, in whichever language the learner reads. Each language is one file in
// content/meanings with the same ids, so adding one is a new file and a line in LANGUAGES.

import en from "../content/meanings/en.json" with { type: "json" };

type Kind = "words" | "lines" | "notes";
type Meanings = Record<Kind, Record<string, string>>;

export const LANGUAGES = {
  en: { name: "English", meanings: en as Meanings },
};
export type Language = keyof typeof LANGUAGES;

/** The same meaning in every language we have it in. Empty when there is nothing to explain. */
export type Meaning = Partial<Record<Language, string>>;

export function meaningOf(kind: Kind, id: string): Meaning {
  const found = Object.entries(LANGUAGES).filter(([, { meanings }]) => Object.hasOwn(meanings[kind], id));
  return Object.fromEntries(found.map(([language, { meanings }]) => [language, meanings[kind][id]]));
}

/** English fills in for anything a language doesn't have yet. */
export const explain = (meaning: Meaning, language: Language): string => meaning[language] ?? meaning.en ?? "";
