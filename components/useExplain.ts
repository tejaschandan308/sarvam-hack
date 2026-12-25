"use client";

import { createContext, useContext } from "react";
import { explain, type Language, type Meaning } from "../lib/explain.ts";

/** The language the learner reads meanings in. */
export const LanguageContext = createContext<Language>("en");

/** The only way a meaning should get onto the screen. */
export function useExplain(): (meaning: Meaning) => string {
  const language = useContext(LanguageContext);
  return (meaning) => explain(meaning, language);
}
