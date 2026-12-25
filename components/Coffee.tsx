"use client";

import { useEffect, useState } from "react";
import type { CoffeeResult } from "../app/api/coffee/route.ts";
import { ANSWERS, HINT_WORDS, LESS_SUGAR, QUESTION, type Outcome } from "../lib/coffee.ts";
import { useLesson } from "../lib/useLesson.ts";
import { useMic } from "../lib/useMic.ts";
import { loadClip, type useVoice } from "../lib/useVoice.ts";
import { word } from "../lib/words.ts";
import { Action, ARROW } from "./Action.tsx";
import { Conversation, YourTurn } from "./Conversation.tsx";
import { WHO, type Message } from "./Message.tsx";
import { art } from "./World.tsx";

const MISSED: Record<Exclude<Outcome, "less">, string> = {
  none: "That means no sugar at all",
  more: "That means more sugar",
  other: "He's asking about the sugar",
  unclear: "He didn't catch that",
  english: "That wasn't Kannada",
};

/** One round at the coffee stall: ask for less sugar, with a phrase you may know from bargaining. */
export function Coffee({ knowsPhrase, showEnglish, voice, onMessages, onLine, onBack, onMenu, onReview }: {
  /** They used most of this phrase with Manju, so let them try before showing it. */
  knowsPhrase: boolean;
  showEnglish: boolean;
  voice: ReturnType<typeof useVoice>;
  onMessages: (messages: Message[]) => void;
  /** The line to copy, once it has been shown. */
  onLine: () => void;
  onBack: () => void;
  onMenu: () => void;
  onReview: () => void;
}) {
  const lesson = useLesson(voice, "seller");
  const [isDone, setIsDone] = useState(false);
  // 0 is only the task, 1 the words to use, 2 the whole line.
  const [hint, setHint] = useState(knowsPhrase ? 0 : 2);
  const mic = useMic<CoffeeResult>({ url: "/api/coffee", onStart: voice.stop, onAnswer });

  useEffect(() => {
    // Saved files, so he can answer the moment we know what you said.
    for (const line of Object.values(ANSWERS)) loadClip(line.kannada, "seller").catch(() => {});
    lesson.begin({
      words: (knowsPhrase ? ["sakkare", "eshtu"] : ["sakkare", "swalpa", "kadime"]).map(word),
      line: QUESTION,
    });
  }, []);

  useEffect(() => {
    if (hint === 2) onLine();
  }, [hint]);

  function onAnswer(result: CoffeeResult) {
    if (result.heard === null) return;
    const got = result.outcome;
    const isRight = got === "less";
    const nextHint = isRight ? hint : Math.min(hint + 1, 2);
    setHint(nextHint);
    setIsDone(isRight);
    const needsWork = isRight ? result.mistake : nextHint === 2;
    onMessages([
      {
        from: "you",
        scene: "coffee",
        line: { roman: result.heard, kannada: "", english: "" },
        reason: isRight ? undefined : `${MISSED[got]}.`,
        feedback: needsWork
          ? { kind: isRight ? "better" : "retry", line: LESS_SUGAR }
          // Don't give the line away in the chat while they're still working it out.
          : { kind: isRight ? "correct" : "unchecked" },
      },
      { from: "them", scene: "coffee", line: ANSWERS[got], fare: null },
    ]);
    lesson.finish({
      kind: isRight ? (needsWork ? "better" : "correct") : "wrong",
      title: isRight ? (needsWork ? "He understood you" : "Correct!") : MISSED[got],
      note: isRight ? "Less sugar in your coffee." : "Ask for a little less sugar.",
      said: result.heard,
      line: needsWork ? LESS_SUGAR : undefined,
      next: { words: [], line: ANSWERS[got], isLast: isRight },
    });
  }

  return (
    <Conversation
      {...WHO.coffee}
      portrait={<img src={art("coffee")} alt="" className="shown stall" />}
      lesson={lesson}
      voice={voice}
      done={isDone ? 1 : 0}
      total={1}
      busy={mic.state !== "idle"}
      onBack={onBack}
      onMenu={onMenu}
    >
      {lesson.step === "done" ? (
        <>
          <p className="says">You ordered coffee in Kannada.</p>
          <Action tone="done" icon={ARROW} onClick={onBack}>Back to the street</Action>
          <button className="link" onClick={onReview}>Review</button>
        </>
      ) : (
        <YourTurn
          mic={mic}
          voice={voice}
          example={hint === 2 ? LESS_SUGAR : null}
          showEnglish={showEnglish}
          isFirst={false}
        >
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
        </YourTurn>
      )}
    </Conversation>
  );
}
