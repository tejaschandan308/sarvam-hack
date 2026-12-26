import type { Phrase } from "../lib/scene.ts";
import type { Playback } from "../lib/talk.ts";
import { InScript, Kannada } from "./Kannada.tsx";
import { Play } from "./Play.tsx";
import { useExplain, useText } from "./useExplain.ts";

export function PhraseList({ phrases, showEnglish = true, ...playback }: {
  /** isUsed: it has already brought the fare down. */
  phrases: (Phrase & { isUsed: boolean })[];
  showEnglish?: boolean;
} & Playback) {
  const explain = useExplain();
  const t = useText();
  return (
    <ul className="phrases">
      {phrases.map((phrase) => (
        <li key={phrase.intent} className={phrase.isUsed ? "used" : undefined}>
          <div>
            <Kannada as="p" className="roman" line={phrase} />
            <InScript as="p" className="kannada">{phrase.kannada}</InScript>
            {showEnglish && <p className="english">{explain(phrase.meaning)}</p>}
            {phrase.isUsed && <p className="tried">{t("already-used")}</p>}
          </div>
          <Play line={phrase} voice="tutor" {...playback} />
        </li>
      ))}
    </ul>
  );
}
