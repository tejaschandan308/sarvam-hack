"use client";

import { useEffect, useState } from "react";
import { isLanguage, LANGUAGES, type Language } from "./explain.ts";
import { isScript, type Script } from "./scripts.ts";
import { read, write } from "./store.ts";

const HIDE_ENGLISH = "hide-english";
export const LANGUAGE = "swalpa:language:v1";
const SCRIPT = "swalpa:script:v1";

/** What the learner picked, kept on this device. */
export function useSettings() {
  const [showEnglish, setShowEnglish] = useState(true);
  const [language, setLanguage] = useState<Language>("en");
  /** Null until they pick, so it starts in letters their language uses. */
  const [picked, setPicked] = useState<Script | null>(null);

  // After the first render, because the server doesn't know any of it.
  useEffect(() => {
    if (read(HIDE_ENGLISH)) setShowEnglish(false);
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
    /** Meanings under the lines. */
    showEnglish,
    pickLanguage(next: Language) {
      write(LANGUAGE, next);
      setLanguage(next);
    },
    pickScript(next: Script) {
      write(SCRIPT, next);
      setPicked(next);
    },
    toggleEnglish() {
      write(HIDE_ENGLISH, showEnglish ? "yes" : null);
      setShowEnglish(!showEnglish);
    },
  };
}
