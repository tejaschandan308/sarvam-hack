import { useContext } from "react";
import type { Line } from "../lib/scene.ts";
import type { Voice } from "../lib/sarvam.ts";
import { LANGUAGES, type Language } from "../lib/explain.ts";
import { useSeen } from "../lib/learning.ts";
import { idsIn } from "../lib/words.ts";
import { CHECK, Icon, Play, type Playback } from "./Play.tsx";
import { LanguageContext, useExplain } from "./useExplain.ts";

export type MenuView = "choices" | "original" | "phrases" | "chat" | "help" | "language";

/** Everything you might want, kept off the screen until you ask. None of it uses up a reply. */
export function Menu({ views, onOpen }: { views: [MenuView, string][]; onOpen: (view: MenuView) => void }) {
  const { name } = LANGUAGES[useContext(LanguageContext)];
  return (
    <ul className="menu">
      {views.map(([view, label]) => (
        <li key={view}>
          <button onClick={() => onOpen(view)}>
            {label} {view === "language" && <span className="now">{name}</span>} <Icon path="M9.5 5.5 16 12l-6.5 6.5" />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Which language explains the Kannada, and whether to show it under your line. */
export function Languages({ onPick, showEnglish, onToggleEnglish }: {
  onPick: (language: Language) => void;
  showEnglish: boolean;
  onToggleEnglish: () => void;
}) {
  const current = useContext(LanguageContext);
  return (
    <ul className="menu">
      {(Object.keys(LANGUAGES) as Language[]).map((language) => (
        <li key={language}>
          <button onClick={() => onPick(language)} aria-pressed={language === current} lang={language}>
            {LANGUAGES[language].name} {language === current && <span><Icon path={CHECK} /></span>}
          </button>
        </li>
      ))}
      <li>
        <button onClick={onToggleEnglish} aria-pressed={showEnglish}>
          Meaning under your line <span>{showEnglish ? "On" : "Off"}</span>
        </button>
      </li>
    </ul>
  );
}

/** A line written all three ways. */
export function Original({ title, line, voice, ...playback }: { title: string; line: Line; voice: Voice } & Playback) {
  const explain = useExplain();
  useSeen(idsIn(line.roman));
  return (
    <section className="original">
      <div>
        <h3>{title}</h3>
        <dl>
          <dt>Kannada</dt><dd className="kannada" lang="kn">{line.kannada}</dd>
          <dt>In English letters</dt><dd className="roman">{line.roman}</dd>
          <dt>Meaning</dt><dd>{explain(line.meaning)}</dd>
        </dl>
      </div>
      <Play line={line} voice={voice} {...playback} />
    </section>
  );
}
