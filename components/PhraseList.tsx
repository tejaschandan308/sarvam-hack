import type { Intent, Phrase } from "../lib/scene.ts";
import { useSeen } from "../lib/learning.ts";
import { idsIn } from "../lib/words.ts";
import { Play, type Playback } from "./Play.tsx";
import { useExplain, useSpell, useText } from "./useExplain.ts";

export function PhraseList({ phrases, used = [], showEnglish = true, ...playback }: {
  phrases: Phrase[];
  used?: Intent[];
  showEnglish?: boolean;
} & Playback) {
  const explain = useExplain();
  const t = useText();
  const spell = useSpell();
  useSeen(phrases.flatMap(({ roman }) => idsIn(roman)));
  return (
    <ul className="phrases">
      {phrases.map((phrase) => (
        <li key={phrase.intent} className={used.includes(phrase.intent) ? "used" : undefined}>
          <div>
            <p className="roman">{spell(phrase)}</p>
            <p className="kannada" lang="kn">{phrase.kannada}</p>
            {showEnglish && <p className="english">{explain(phrase.meaning)}</p>}
            {used.includes(phrase.intent) && <p className="tried">{t("already-used")}</p>}
          </div>
          <Play line={phrase} voice="tutor" {...playback} />
        </li>
      ))}
    </ul>
  );
}
