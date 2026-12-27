"use client";

import { useState } from "react";
import { WHO } from "../lib/results.ts";
import type { Round, Talk } from "../lib/talk.ts";
import { Icon } from "./Icon.tsx";
import { Sentence } from "./Sentence.tsx";
import { useExplain, useText } from "./useExplain.ts";

/** What they said. Hear it again, tap a word, or see what all of it means, which is hidden so you try the words first. */
export function Bubble({ talk, line }: { talk: Talk; line: Round["line"] }) {
  const [isShown, setIsShown] = useState(false);
  const explain = useExplain();
  const t = useText();
  const speaker = t(WHO[talk.scene].speaker);
  const isSpeaking = talk.speaking === line.kannada;
  return (
    <div className="bubble">
      <button
        className={isSpeaking ? "play on" : "play"}
        onClick={talk.hearThem}
        aria-label={isSpeaking ? t("stop") : t("hear-again", { speaker })}
      >
        <Icon name="speaker" />
      </button>
      <div>
        <span className="sr-only">{t("speaker-says", { speaker })}</span>
        <Sentence line={line} play={talk.play} onWord={talk.onWord} />
        {isShown && <p className="whole">{explain(line.meaning)}</p>}
        {talk.isSilent && <p className="whole" role="status">{t("sound-failed-read")}</p>}
      </div>
      <button className="translate" onClick={() => setIsShown(!isShown)} aria-expanded={isShown} aria-label={t("show-meaning")}>
        <Icon name="translate" />
      </button>
    </div>
  );
}
