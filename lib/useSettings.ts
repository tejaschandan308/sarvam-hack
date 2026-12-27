"use client";

import { useEffect, useState } from "react";
import { isLanguage, LANGUAGES, type Language } from "./explain.ts";
import { isScript, type Script } from "./scripts.ts";
import { read, write } from "./store.ts";

const SHOW_MEANINGS = "swalpa:meanings:v1";
export const LANGUAGE = "swalpa:language:v1";
const SCRIPT = "swalpa:script:v1";

/** What the learner picked, kept on this device. */
export function useSettings() {
  const [showMeanings, setShowMeanings] = useState(false);
  const [language, setLanguage] = useState<Language>("en");
  /** Null until they pick, so it starts in letters their language uses. */
  const [picked, setPicked] = useState<Script | null>(null);

  // After the first render, because the server doesn't know any of it.
  useEffect(() => {
    if (read(SHOW_MEANINGS)) setShowMeanings(true);
    const savedLanguage = read(LANGUAGE);
    if (isLanguage(savedLanguage)) setLanguage(savedLanguage);
    const savedScript = read(SCRIPT);
    if (isScript(savedScript)) setPicked(savedScript);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return {
    /** Everything is explained in this. */
    language,
    /** Kannada is written in these letters. */
    script: picked ?? LANGUAGES[language].script,
    /** What each word means, under your line. Off until they want it, because a word explains itself when tapped. */
    showMeanings,
    pickLanguage(next: Language) {
      write(LANGUAGE, next);
      setLanguage(next);
    },
    pickScript(next: Script) {
      write(SCRIPT, next);
      setPicked(next);
    },
    toggleMeanings() {
      write(SHOW_MEANINGS, showMeanings ? null : "yes");
      setShowMeanings(!showMeanings);
    },
  };
}
