"use client";

import { useContext, useEffect, useState } from "react";
import type { CoffeeResult } from "../app/api/coffee/route.ts";
import { GOODBYE, HINT_WORDS, ORDER_IDS, orderOf } from "../lib/coffee.ts";
import { text } from "../lib/explain.ts";
import { finish, say, useSeen } from "../lib/learning.ts";
import type { Line } from "../lib/scene.ts";
import { useLesson, type Round } from "../lib/useLesson.ts";
import { useMic } from "../lib/useMic.ts";
import { loadClip, type useVoice } from "../lib/useVoice.ts";
import { word } from "../lib/words.ts";
import { Action, ARROW } from "./Action.tsx";
import { Conversation, YourTurn } from "./Conversation.tsx";
import { Kannada } from "./Kannada.tsx";
import { WHO, type Message } from "./Message.tsx";
import { ScriptContext, useExplain, useText } from "./useExplain.ts";
import { art } from "./World.tsx";

const roundOf = (at: number): Round => {
  const { words, says } = orderOf(ORDER_IDS[at]);
  return { words: words.map(word), line: says };
};

/** Order a coffee, say how you like it, and pay. The sugar round uses a phrase you may know from bargaining. */
export function Coffee({ knowsPhrase, showEnglish, voice, onMessages, onLine, onBack, onMenu, onReview, onWords }: {
  /** They've already used most of the sugar phrase, so let them try before showing it. */
  knowsPhrase: boolean;
  showEnglish: boolean;
  voice: ReturnType<typeof useVoice>;
  onMessages: (messages: Message[]) => void;
  /** The line to say, or null while it's still hidden. */
  onLine: (line: Line | null) => void;
  onBack: () => void;
  onMenu: () => void;
  onReview: () => void;
  onWords: () => void;
}) {
  const lesson = useLesson(voice, "seller");
  const [done, setDone] = useState(0);
  // The next order starts once you've seen how this one went.
  const at = lesson.step === "result" && lesson.result!.kind !== "wrong" ? done - 1 : Math.min(done, ORDER_IDS.length - 1);
  const id = ORDER_IDS[at];
  const { task, reply, done: gained, missed } = orderOf(id);
  // For the sugar: 0 is only the task, 1 the words to use, 2 the whole line.
  const [sugarHint, setSugarHint] = useState(knowsPhrase ? 0 : 2);
  const hint = id === "sugar" ? sugarHint : 2;
  const explain = useExplain();
  const t = useText();
  const script = useContext(ScriptContext);
  useSeen(hint === 1 ? HINT_WORDS : []);
  const mic = useMic<CoffeeResult>({ url: "/api/coffee", fields: { order: id, script }, onStart: voice.stop, onAnswer });

  useEffect(() => {
    lesson.begin(roundOf(0));
  }, []);

  useEffect(() => {
    // Saved files, so he can answer the moment we know what you said.
    for (const { answer } of Object.values(missed)) loadClip(answer.kannada, "seller").catch(() => {});
  }, [id]);

  useEffect(() => onLine(hint === 2 ? reply : null), [id, hint]);

  function onAnswer(result: CoffeeResult) {
    if (result.heard === null) return;
    const { heard, outcome } = result;
    const said = { roman: heard, kannada: result.spoken };
    if (outcome === "right") say(heard);
    const miss = outcome === "right" ? null : missed[outcome]!;
    const nextHint = miss ? Math.min(hint + 1, 2) : hint;
    if (id === "sugar") setSugarHint(nextHint);
    const isOver = !miss && at === ORDER_IDS.length - 1;
    if (isOver) finish("coffee");
    const next: Round = miss
      ? { words: [], line: miss.answer }
      : isOver ? { words: [], line: GOODBYE, isLast: true } : roundOf(at + 1);
    // Don't give the line away while they're still working it out.
    const line = (miss ? nextHint === 2 : result.mistake) ? reply : undefined;
    const title = miss ? miss.title : text(line ? "understood" : "correct");
    onMessages([
      {
        from: "you",
        scene: "coffee",
        line: { ...said, meaning: {} },
        reason: miss ? title : undefined,
        feedback: line ? { kind: miss ? "retry" : "better", line } : { kind: miss ? "unchecked" : "correct" },
      },
      { from: "them", scene: "coffee", line: next.line, fare: null },
    ]);
    if (!miss) setDone(done + 1);
    lesson.finish({
      kind: miss ? "wrong" : line ? "better" : "correct",
      title,
      note: miss ? (miss.saysTask || line ? undefined : task) : gained,
      said,
      line,
      next,
    });
  }

  return (
    <Conversation
      {...WHO.coffee}
      portrait={<img src={art("coffee")} alt="" className="shown stall" />}
      lesson={lesson}
      voice={voice}
      done={done}
      total={ORDER_IDS.length}
      busy={mic.state !== "idle"}
      onBack={onBack}
      onMenu={onMenu}
    >
      {lesson.step === "done" ? (
        <>
          <p className="says">{t("stall-done")}</p>
          <Action tone="done" icon={ARROW} onClick={onBack}>{t("back-to-street")}</Action>
          <p className="links">
            <button className="link" onClick={onWords}>{t("my-words")}</button>
            <button className="link" onClick={onReview}>{t("review")}</button>
          </p>
        </>
      ) : (
        <YourTurn
          mic={mic}
          voice={voice}
          example={hint === 2 ? reply : null}
          showEnglish={showEnglish}
          isFirst={false}
        >
          <p className="says">{explain(task)}</p>
          {hint === 1 && (
            <dl className="words-hint">
              {HINT_WORDS.map(word).map((each) => (
                <div key={each.id}><Kannada as="dt" line={each} /><dd>{explain(each.meaning)}</dd></div>
              ))}
            </dl>
          )}
          <button className={mic.state === "idle" ? "link" : "link away"} onClick={() => setSugarHint(hint + 1)}>
            {t(hint === 0 ? "give-hint" : "show-line")}
          </button>
        </YourTurn>
      )}
    </Conversation>
  );
}
