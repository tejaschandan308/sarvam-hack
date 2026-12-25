"use client";

import { useEffect, useState } from "react";
import type { CoffeeResult } from "../app/api/coffee/route.ts";
import { ANSWERS, HINT_WORDS, LESS_SUGAR, type Outcome } from "../lib/coffee.ts";
import { useMic } from "../lib/useMic.ts";
import type { useTheirTurn } from "../lib/useTheirTurn.ts";
import { loadClip, type useVoice } from "../lib/useVoice.ts";
import { Action, ARROW } from "./Action.tsx";
import { Conversation, YourTurn } from "./Conversation.tsx";
import { WHO, type Message } from "./Message.tsx";
import { art } from "./World.tsx";

const MISSED: Record<Exclude<Outcome, "less">, string> = {
  none: "That means no sugar at all. Ask for a little less.",
  more: "That means more sugar. You want less.",
  other: "He got that, but he's asking about the sugar.",
  unclear: "He didn't catch that. Try again.",
  english: "That wasn't Kannada.",
};

/** One turn at the coffee stall: ask for less sugar, with a phrase you may know from bargaining. */
export function Coffee({ knowsPhrase, showEnglish, theirs, voice, onMessages, onLine, onBack, onMenu, onReview }: {
  /** They used most of this phrase with Manju, so let them try before showing it. */
  knowsPhrase: boolean;
  showEnglish: boolean;
  theirs: ReturnType<typeof useTheirTurn>;
  voice: ReturnType<typeof useVoice>;
  onMessages: (messages: Message[]) => void;
  /** The line to copy, once it has been shown. */
  onLine: () => void;
  onBack: () => void;
  onMenu: () => void;
  onReview: () => void;
}) {
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  // 0 is only the task, 1 the words to use, 2 the whole line.
  const [hint, setHint] = useState(knowsPhrase ? 0 : 2);
  const mic = useMic<CoffeeResult>({ url: "/api/coffee", onStart: voice.stop, onAnswer });

  useEffect(() => {
    // Saved files, so he can answer the moment we know what you said.
    for (const line of Object.values(ANSWERS)) loadClip(line.kannada, "seller").catch(() => {});
  }, []);

  useEffect(() => {
    if (hint === 2) onLine();
  }, [hint]);

  function onAnswer(result: CoffeeResult) {
    if (result.heard === null) return;
    const got = result.outcome;
    const nextHint = got === "less" ? hint : Math.min(hint + 1, 2);
    setOutcome(got);
    setHint(nextHint);
    onMessages([
      {
        from: "you",
        scene: "coffee",
        line: { roman: result.heard, kannada: "", english: "" },
        reason: got === "less" ? undefined : MISSED[got],
        feedback:
          got === "less"
            ? result.mistake ? { kind: "better", line: LESS_SUGAR } : { kind: "correct" }
            // Don't give the line away in the chat while they're still working it out.
            : nextHint === 2 ? { kind: "retry", line: LESS_SUGAR } : { kind: "unchecked" },
      },
      { from: "them", scene: "coffee", line: ANSWERS[got], fare: null },
    ]);
    void theirs.speak(ANSWERS[got], "seller");
  }

  const reason = mic.notice || (outcome && outcome !== "less" ? MISSED[outcome] : undefined);

  return (
    <Conversation
      {...WHO.coffee}
      portrait={<img src={art("coffee")} alt="" className="shown stall" />}
      theirs={theirs}
      isPlaying={voice.now?.state === "playing"}
      showEnglish={showEnglish}
      busy={mic.state !== "idle"}
      onBack={onBack}
      onMenu={onMenu}
    >
      {outcome === "less" ? (
        <>
          <p className="says">You ordered coffee in Kannada.</p>
          <Action tone="done" icon={ARROW} onClick={onBack}>Back to the street</Action>
          <div className="more"><button className="link" onClick={onReview}>Review</button></div>
        </>
      ) : (
        <YourTurn
          reason={reason}
          mic={mic}
          voice={voice}
          example={hint === 2 ? LESS_SUGAR : null}
          isFirst={false}
        >
          {hint === 2 ? (
            <>
              <p className="says">{LESS_SUGAR.roman}</p>
              {showEnglish && <p className="meaning">{LESS_SUGAR.english}</p>}
            </>
          ) : (
            <>
              <p className="says">Ask for less sugar</p>
              {hint === 1 && (
                <dl className="words-hint">
                  {HINT_WORDS.map(({ roman, english }) => (
                    <div key={roman}><dt>{roman}</dt><dd>{english}</dd></div>
                  ))}
                </dl>
              )}
              <button className={mic.state === "idle" ? "link" : "link away"} onClick={() => setHint(hint + 1)}>
                {hint === 0 ? "Give me a hint" : "Show me the line"}
              </button>
            </>
          )}
        </YourTurn>
      )}
    </Conversation>
  );
}
