"use client";

import { useContext } from "react";
import type { Playback, Result } from "../lib/talk.ts";
import { quoting } from "../lib/words.ts";
import { Icon } from "./Icon.tsx";
import { Kannada } from "./Kannada.tsx";
import { ScriptContext, useExplain, useSpell, useText } from "./useExplain.ts";

/** One short line about your last answer, next to whoever heard it. When their face or the fare already says it, nothing. */
export function Feedback({ result, play }: { result: Result; play: Playback["play"] }) {
  const { kind, isQuiet, said, line, fix, pattern } = result;
  const explain = useExplain();
  const t = useText();
  const spell = useSpell();
  const script = useContext(ScriptContext);
  if (isQuiet && !line && !pattern) return <p className="sr-only">{explain(result.text)}</p>;
  return (
    <div className={`how ${kind}`}>
      <Icon name={kind === "wrong" ? "close" : kind === "unheard" ? "again" : "check"} />
      <div>
        {/* One thing to read at a time: what they can learn from it comes first. */}
        <p className={isQuiet || fix || pattern ? "sr-only" : undefined}>{explain(result.text)}</p>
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
