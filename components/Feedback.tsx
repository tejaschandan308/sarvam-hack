"use client";

import { useContext } from "react";
import type { Pulse } from "../app/replyCue.ts";
import type { Playback, Result } from "../lib/talk.ts";
import { quoting } from "../lib/words.ts";
import { Icon } from "./Icon.tsx";
import { Kannada } from "./Kannada.tsx";
import { ScriptContext, useExplain, useSpell, useText } from "./useExplain.ts";

/** A visible result stays with the conversation after the sound and motion finish. */
export function Feedback({ result, play, pulse }: { result: Result; play: Playback["play"]; pulse: Pulse | null }) {
  const { kind, isQuiet, said, line, fix, pattern } = result;
  const explain = useExplain();
  const t = useText();
  const spell = useSpell();
  const script = useContext(ScriptContext);
  const icon = kind === "wrong" ? "close" : kind === "unheard" ? "again" : kind === "better" ? "bulb" : "check";
  return (
    <div className={`how ${kind}`}>
      <span className="verdict" aria-hidden="true">
        <Icon name={icon} />
        {pulse && <i key={pulse.id} className={pulse.cue} />}
      </span>
      <div>
        {/* One thing to read at a time: what they can learn from it comes first. */}
        <p className={isQuiet || fix || pattern ? "sr-only" : undefined}>{explain(result.text)}</p>
        {isQuiet && kind === "correct" && !pattern && <p aria-hidden="true">{t("correct")}</p>}
        {pattern && <p>{quoting(explain(pattern), script)}</p>}
        {fix && <p>{t(fix.text, { word: fix.word ? spell(fix.word) : "" })}</p>}
        {said && <p className="fine">{t("it-heard", { line: spell(said) })}</p>}
        {line && (
          <button onClick={() => void play(line, "tutor")} aria-label={t("hear-line", { line: spell(line) })}>
            {t("even-better")}: <Kannada as="b" line={line} /> <Icon name="speaker" />
          </button>
        )}
      </div>
    </div>
  );
}
