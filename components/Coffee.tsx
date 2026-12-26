"use client";

import { useContext, useEffect, useState } from "react";
import type { CoffeeResult } from "../app/api/coffee/route.ts";
import { GOODBYE, ORDER_IDS, orderOf, REUSED } from "../lib/coffee.ts";
import { text } from "../lib/explain.ts";
import { helpFor } from "../lib/help.ts";
import { finish, say, useProgress } from "../lib/learning.ts";
import { learned } from "../lib/progress.ts";
import { gestureFor, REACT_MS, type Gesture } from "../lib/reactions.ts";
import type { Line } from "../lib/scene.ts";
import { useHelp } from "../lib/useHelp.ts";
import { useLesson, type Round } from "../lib/useLesson.ts";
import { useMic } from "../lib/useMic.ts";
import { loadClip, type useVoice } from "../lib/useVoice.ts";
import { word } from "../lib/words.ts";
import { Action, ARROW } from "./Action.tsx";
import { Character } from "./Character.tsx";
import { Conversation, YourTurn } from "./Conversation.tsx";
import { WHO, type Message } from "./Message.tsx";
import { ScriptContext, useSpell, useText } from "./useExplain.ts";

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
  const [reaction, setReaction] = useState<{ gesture?: Gesture }>({});
  const at = Math.min(done, ORDER_IDS.length - 1);
  const id = ORDER_IDS[at];
  const { task, reply, hint, done: gained, missed } = orderOf(id);
  // The sugar line borrows its phrase, so it can start from memory even the first time.
  const progress = useProgress();
  const { help, more } = useHelp(id, helpFor(progress, id === "sugar" && knowsPhrase ? [] : hint));
  const saidToManju = REUSED.every((id) => learned(progress).some(({ word, said }) => word === id && said.includes("auto")));
  const isNew = progress.every(({ kind }) => kind === "heard");
  const spell = useSpell();
  const t = useText();
  const script = useContext(ScriptContext);
  const mic = useMic<CoffeeResult>({ url: "/api/coffee", fields: { order: id, script }, onStart: lesson.hush, onAnswer });

  const roundOf = (at: number): Round => ({ line: orderOf(ORDER_IDS[at]).says });

  useEffect(() => {
    void lesson.begin(roundOf(0));
  }, []);

  useEffect(() => {
    // Saved files, so he can answer the moment we know what you said.
    for (const { answer } of Object.values(missed)) loadClip(answer.kannada, "seller").catch(() => {});
  }, [id]);

  useEffect(() => onLine(help === 2 ? reply : null), [id, help]);

  function onAnswer(result: CoffeeResult) {
    if (result.heard === null) return;
    const { heard, outcome } = result;
    const said = { roman: heard, kannada: result.spoken };
    setReaction({ gesture: gestureFor(outcome) });
    if (outcome === "right") say(heard);
    const miss = outcome === "right" ? null : missed[outcome]!;
    if (miss) more();
    const isOver = !miss && at === ORDER_IDS.length - 1;
    if (isOver) finish("coffee");
    const next: Round = miss
      ? { line: miss.answer }
      : isOver ? { line: GOODBYE, isLast: true } : roundOf(at + 1);
    // Don't give the line away while they're still working it out.
    const line = (miss ? help > 0 : result.mistake) ? reply : undefined;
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
    void lesson.begin(next, {
      kind: outcome === "unclear" || outcome === "english" ? "unheard" : miss ? "wrong" : line ? "better" : "correct",
      text: miss ? miss.title : gained,
      said: miss ? said : undefined,
      line: miss ? undefined : line,
    }, REACT_MS);
  }

  return (
    <Conversation
      {...WHO.coffee}
      portrait={
        <Character
          who="seller"
          face="smile"
          reaction={reaction}
          isListening={mic.state !== "idle"}
          isTalking={voice.now?.voice === "seller" && voice.now.state === "playing"}
        />
      }
      lesson={lesson}
      voice={voice}
      done={done}
      total={ORDER_IDS.length}
      mic={mic}
      isFirst={isNew}
      onBack={onBack}
      onMenu={onMenu}
    >
      {lesson.round?.isLast ? (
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
          line={reply}
          goal={task}
          hint={hint}
          help={help}
          onHelp={more}
          reminder={id === "sugar" && saidToManju ? t("said-to-manju", { line: REUSED.map((each) => spell(word(each))).join(" ") }) : undefined}
          showEnglish={showEnglish}
          isFirst={isNew}
        />
      )}
    </Conversation>
  );
}
