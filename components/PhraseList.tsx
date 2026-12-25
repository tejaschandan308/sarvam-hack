import type { Intent, Phrase } from "../lib/scene.ts";
import { Play, type Playback } from "./Play.tsx";

export function PhraseList({ phrases, used = [], showEnglish = true, ...playback }: {
  phrases: Phrase[];
  used?: Intent[];
  showEnglish?: boolean;
} & Playback) {
  return (
    <ul className="phrases">
      {phrases.map((phrase) => (
        <li key={phrase.intent} className={used.includes(phrase.intent) ? "used" : undefined}>
          <div>
            <p className="roman">{phrase.roman}</p>
            <p className="kannada" lang="kn">{phrase.kannada}</p>
            {showEnglish && <p className="english">{phrase.english}</p>}
            {used.includes(phrase.intent) && <p className="tried">Already used</p>}
          </div>
          <Play line={phrase} voice="tutor" {...playback} />
        </li>
      ))}
    </ul>
  );
}
