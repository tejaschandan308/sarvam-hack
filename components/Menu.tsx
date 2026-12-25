import type { Line } from "../lib/scene.ts";
import type { Voice } from "../lib/sarvam.ts";
import { Icon, Play, type Playback } from "./Play.tsx";

export type MenuView = "original" | "phrases" | "chat" | "help";

/** Everything you might want, kept off the screen until you ask. None of it uses up a reply. */
export function Menu({ views, showEnglish, onRepeat, onOpen, onToggleEnglish }: {
  views: [MenuView, string][];
  showEnglish: boolean;
  onRepeat: () => void;
  onOpen: (view: MenuView) => void;
  onToggleEnglish: () => void;
}) {
  return (
    <ul className="menu">
      <li><button onClick={onRepeat}>Repeat their question</button></li>
      {views.map(([view, label]) => (
        <li key={view}>
          <button onClick={() => onOpen(view)}>{label} <Icon path="M9.5 5.5 16 12l-6.5 6.5" /></button>
        </li>
      ))}
      <li>
        <button onClick={onToggleEnglish} aria-pressed={showEnglish}>
          Language <span>{showEnglish ? "English on" : "English off"}</span>
        </button>
      </li>
    </ul>
  );
}

/** A line written all three ways. */
export function Original({ title, line, voice, ...playback }: { title: string; line: Line; voice: Voice } & Playback) {
  return (
    <section className="original">
      <div>
        <h3>{title}</h3>
        <dl>
          <dt>Kannada</dt><dd className="kannada" lang="kn">{line.kannada}</dd>
          <dt>In English letters</dt><dd className="roman">{line.roman}</dd>
          <dt>Meaning</dt><dd>{line.english}</dd>
        </dl>
      </div>
      <Play line={line} voice={voice} {...playback} />
    </section>
  );
}
