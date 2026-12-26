"use client";

import type { TextId } from "../lib/explain.ts";
import type { How, Place, Recap as Said } from "../lib/journey.ts";
import type { Scene } from "../lib/scene.ts";
import { Action, ARROW } from "./Action.tsx";
import { Kannada } from "./Kannada.tsx";
import { useExplain, useText } from "./useExplain.ts";

const HOW: Record<How, { label: TextId; look: string }> = {
  read: { label: "how-read", look: "heard" },
  hint: { label: "how-hint", look: "practised" },
  memory: { label: "how-memory", look: "recalled" },
};

export const PLACE: Record<Scene, TextId> = { auto: "get-an-auto", coffee: "order-coffee" };

/** What they'll do there now, such as "2 · With hints", and how much of it is behind them. */
export function StageName({ place: { stage, number, count, total, isDone } }: { place: Place }) {
  const t = useText();
  if (isDone) return <small>{t("practise-again")}</small>;
  return <small>{number} · {t(`stage-${stage}`)}{count > 0 && ` · ${count}/${total}`}</small>;
}

/** What they said in a conversation, how they said it, and what that means for next time. */
export function Recap({ said, ahead }: Said) {
  const explain = useExplain();
  const t = useText();
  return (
    <>
      {said.length > 0 && (
        <ul className="recap" aria-label={t("you-said")}>
          {said.map(({ line, how }) => (
            <li key={line.roman}>
              <Kannada as="b" line={line} />
              <span className={`level ${HOW[how].look}`}>{t(HOW[how].label)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="ahead">{explain(ahead)}</p>
    </>
  );
}

/** Straight on to the next place, with what to expect there. */
export function NextPlace({ scene, place, go }: { scene: Scene; place: Place; go: () => void }) {
  const t = useText();
  return (
    <Action icon={ARROW} onClick={go}>
      <span>{t(PLACE[scene])} <StageName place={place} /></span>
    </Action>
  );
}

/** Everything else they could do after a conversation. */
export function Links({ onStreet, onWords, onReview }: { onStreet: () => void; onWords: () => void; onReview: () => void }) {
  const t = useText();
  return (
    <p className="links">
      <button className="link" onClick={onStreet}>{t("back-to-street")}</button>
      <button className="link" onClick={onWords}>{t("my-words")}</button>
      <button className="link" onClick={onReview}>{t("review")}</button>
    </p>
  );
}
