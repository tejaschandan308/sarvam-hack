"use client";

import { useEffect, useState } from "react";
import type { CoffeeResult } from "../app/api/coffee/route.ts";
import { ANSWERS, HINT_WORDS, LESS_SUGAR, QUESTION, type Outcome } from "../lib/coffee.ts";
import { useMic } from "../lib/useMic.ts";
import { loadClip } from "../lib/useVoice.ts";
import { BigButton, Hud } from "./Hud.tsx";
import { FeedbackView } from "./Message.tsx";
import { MicButton } from "./MicButton.tsx";
import { Icon, Play, type Playback } from "./Play.tsx";
import { art, World } from "./World.tsx";

type Answer = Extract<CoffeeResult, { heard: string }>;

const MISSED: Record<Exclude<Outcome, "less">, string> = {
  none: "That means no sugar at all. Ask for a little less.",
  more: "That means more sugar. You want less.",
  other: "He got that, but he's asking about the sugar.",
  unclear: "He didn't catch that.",
  english: "That wasn't Kannada.",
};

/** One turn at the coffee stall: ask for less sugar, with a phrase you may know from bargaining. */
export function Coffee({ money, knowsPhrase, showEnglish, onBack, onAgain, stopVoice, ...playback }: {
  money: number;
  /** They used most of this phrase with Manju, so let them try before showing it. */
  knowsPhrase: boolean;
  showEnglish: boolean;
  onBack: () => void;
  onAgain: () => void;
  stopVoice: () => void;
} & Playback) {
  const [answer, setAnswer] = useState<Answer | null>(null);
  // 0 is only the task, 1 the words to use, 2 the whole line.
  const [hint, setHint] = useState(knowsPhrase ? 0 : 2);
  const mic = useMic<CoffeeResult>({
    url: "/api/coffee",
    onStart: stopVoice,
    onAnswer: (result) => {
      if (result.heard === null) return;
      setAnswer(result);
      if (result.outcome !== "less") setHint((level) => Math.min(level + 1, 2));
      playback.play(ANSWERS[result.outcome], "seller");
    },
  });

  useEffect(() => {
    // Saved files, so he can answer the moment we know what you said.
    for (const line of Object.values(ANSWERS)) loadClip(line.kannada, "seller").catch(() => {});
  }, []);

  const his = answer ? ANSWERS[answer.outcome] : QUESTION;
  const isDone = answer?.outcome === "less";

  return (
    <>
      <World close />
      <Hud money={money}>
        <button className="clay pill back" onClick={onBack} aria-label="Leave the coffee stall and go back to the street">
          <Icon path="M14.5 5.5 8 12l6.5 6.5" /> Darshini
        </button>
      </Hud>

      <section className="clay bubble seller" aria-label="The coffee seller says">
        <div aria-live="polite">
          <p className="roman">{his.roman}</p>
          <p className="kannada" lang="kn">{his.kannada}</p>
          {showEnglish && <p className="english">{his.english}</p>}
        </div>
        <Play line={his} voice="seller" {...playback} />
      </section>

      <div className="portrait" aria-hidden="true">
        <img src={art("coffee")} alt="" className="shown stall" />
      </div>

      <section className="clay reply" aria-label="Your reply">
        <div className="last" role="status">
          {mic.notice ? (
            <p className="notice">{mic.notice}</p>
          ) : answer ? (
            <>
              <p className="you-said">You said “{answer.heard}”</p>
              {answer.outcome === "less" ? (
                <FeedbackView
                  feedback={answer.mistake ? { kind: "better", line: LESS_SUGAR } : { kind: "correct" }}
                  inKannada
                  {...playback}
                />
              ) : (
                <p className="missed">{MISSED[answer.outcome]}</p>
              )}
            </>
          ) : (
            <p className="fine">You got here. Now order your coffee.</p>
          )}
        </div>
        {isDone ? (
          <div className="served">
            <p className="over">Coffee, just how you like it</p>
            <BigButton eyebrow="Two chats in Kannada" title="Ride again" onClick={onAgain} />
          </div>
        ) : (
          <>
            <div className="try">
              {hint === 2 ? (
                <>
                  <div>
                    <small>Ask for less sugar</small>
                    <p className="roman">{LESS_SUGAR.roman}</p>
                    <p className="kannada" lang="kn">{LESS_SUGAR.kannada}</p>
                    {showEnglish && <p className="english">{LESS_SUGAR.english}</p>}
                  </div>
                  <Play line={LESS_SUGAR} voice="tutor" {...playback} />
                </>
              ) : (
                <div>
                  <p className="roman">Ask for less sugar</p>
                  {hint === 1 && (
                    <dl className="words-hint">
                      {HINT_WORDS.map(({ roman, english }) => (
                        <div key={roman}><dt>{roman}</dt><dd>{english}</dd></div>
                      ))}
                    </dl>
                  )}
                  <button className="link" onClick={() => setHint(hint + 1)}>
                    {hint === 0 ? "Tap for a hint" : "Show me the line"}
                  </button>
                </div>
              )}
            </div>
            <div className="controls">
              <span />
              <MicButton state={mic.state} recording={mic.recording} onClick={mic.press} />
              <span />
            </div>
          </>
        )}
      </section>
    </>
  );
}
