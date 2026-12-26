import type { Intent, Phrase } from "../lib/scene.ts";
import { useSeen } from "../lib/learning.ts";
import { idsIn } from "../lib/words.ts";
import { InScript, Kannada } from "./Kannada.tsx";
import { Play, type Playback } from "./Play.tsx";
import { useExplain, useText } from "./useExplain.ts";

export function PhraseList({ phrases, used = [], showEnglish = true, ...playback }: {
  phrases: Phrase[];
  used?: Intent[];
  showEnglish?: boolean;
} & Playback) {
  const explain = useExplain();
  const t = useText();
  useSeen(phrases.flatMap(({ roman }) => idsIn(roman)));
  return (
    <ul className="phrases">
      {phrases.map((phrase) => (
        <li key={phrase.intent} className={used.includes(phrase.intent) ? "used" : undefined}>
          <div>
            <Kannada as="p" className="roman" line={phrase} />
            <InScript as="p" className="kannada">{phrase.kannada}</InScript>
            {showEnglish && <p className="english">{explain(phrase.meaning)}</p>}
            {used.includes(phrase.intent) && <p className="tried">{t("already-used")}</p>}
          </div>
          <Play line={phrase} voice="tutor" {...playback} />
        </li>
      ))}
    </ul>
  );
}
