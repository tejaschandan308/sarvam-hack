"use client";

import { useEffect, useState } from "react";
import { Action } from "../components/Action.tsx";
import { explain, isLanguage, text, type Language } from "../lib/explain.ts";
import { read } from "../lib/store.ts";
import { LANGUAGE } from "../lib/useSettings.ts";

/** Instead of a blank page if something breaks. Everything they've learned is saved as they go. */
export default function Crashed({ error }: { error: Error }) {
  const [language, setLanguage] = useState<Language>("en");
  useEffect(() => {
    console.error(error);
    const saved = read(LANGUAGE);
    if (isLanguage(saved)) setLanguage(saved);
  }, [error]);
  return (
    <main className="stage" lang={language}>
      <section className="crashed">
        <h2>{explain(text("crashed"), language)}</h2>
        <Action icon="again" onClick={() => location.reload()}>{explain(text("try-again"), language)}</Action>
      </section>
    </main>
  );
}
