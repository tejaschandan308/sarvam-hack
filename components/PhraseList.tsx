import type { Intent, Phrase } from "../lib/scene.ts";
import { Play, type Playback } from "./Play.tsx";

export function PhraseList({ phrases, used = [], ...playback }: {
  phrases: Phrase[];
  used?: Intent[];
} & Playback) {
  return (
    <ul className="phrases">
      {phrases.map((phrase) => (
        <li key={phrase.intent} className={used.includes(phrase.intent) ? "used" : undefined}>
          <div>
            <p className="english">
              {phrase.english}
              {used.includes(phrase.intent) && <span> Already used</span>}
            </p>
            <p className="roman">{phrase.roman}</p>
            <p className="kannada" lang="kn">{phrase.kannada}</p>
          </div>
          <Play line={phrase} voice="tutor" {...playback} />
        </li>
      ))}
    </ul>
  );
}
