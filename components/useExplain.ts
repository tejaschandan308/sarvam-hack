"use client";

import { createContext, useContext } from "react";
import { explain, text, type Language, type Meaning } from "../lib/explain.ts";
import { spelled, type Script } from "../lib/scripts.ts";

/** The language the learner reads. */
export const LanguageContext = createContext<Language>("en");

/** The letters they read Kannada in, whatever language they read. */
export const ScriptContext = createContext<Script>("latin");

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

/** Kannada in the letters they picked. The only way it should get onto the screen. */
export function useSpell() {
  const script = useContext(ScriptContext);
  return (line: { roman: string; kannada: string }) => spelled(line, script);
}
