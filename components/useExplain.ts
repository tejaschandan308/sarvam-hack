"use client";

import { createContext, useContext } from "react";
import { explain, text, type Language, type Meaning } from "../lib/explain.ts";

/** The language the learner reads. */
export const LanguageContext = createContext<Language>("en");

/** The only way a meaning should get onto the screen. */
export function useExplain(): (meaning: Meaning) => string {
  const language = useContext(LanguageContext);
  return (meaning) => explain(meaning, language);
}

/** The app's own words, in the learner's language. */
export function useText() {
  const explain = useExplain();
  return (...what: Parameters<typeof text>) => explain(text(...what));
}
