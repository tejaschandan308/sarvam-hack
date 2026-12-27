"use client";

import { useContext, useState } from "react";
import { prefersStill } from "../lib/prefersStill.ts";
import { hasSoftMarks } from "../lib/scripts.ts";
import type { Bank, Talk } from "../lib/talk.ts";
import { Icon } from "./Icon.tsx";
import { Kannada } from "./Kannada.tsx";
import { Bars, MicButton } from "./MicButton.tsx";
import { Sentence } from "./Sentence.tsx";
import { ScriptContext, useExplain, useSpell, useText } from "./useExplain.ts";

/** Your side of the round: what to do, as much of the line as you need, and the microphone. */
export function Reply({ talk, showMeanings }: {
  talk: Talk;
  /** What each word means, under your line. */
  showMeanings: boolean;
}) {
  const { task, bank, mic, speaking, play } = talk;
  const { goal, status, line, parts, isFamiliar, isFirst } = task;
  const explain = useExplain();
  const t = useText();
  const spell = useSpell();
  const script = useContext(ScriptContext);
  const isListening = line !== null && speaking === line.kannada;
  const isIdle = mic.state === "idle";
  // With nothing else to read, what to do is the headline.
  const isBare = !line && !parts;

  return (
    <>
      <p className={isBare ? "goal alone" : "goal"}>
        {explain(goal)}
        {status && <small> · {explain(status)}</small>}
      </p>
      <p className="sr-only" role="status">{mic.state === "recording" && t("recording")}</p>
      {line && (
        <div className="mine" key={line.kannada}>
          <Sentence line={line} play={play} withMeanings={showMeanings} />
          <button
            className={isListening ? "play on" : "play"}
            onClick={talk.hearLine}
            disabled={!isIdle}
            aria-label={isListening ? t("stop") : t("hear-line", { line: spell(line) })}
          >
            {isListening ? <Bars /> : <Icon name="speaker" />}
          </button>
        </div>
      )}
      {parts && (
        <div className="mine">
          <Sentence parts={parts} onReveal={talk.getHelp} play={play} withMeanings={showMeanings} />
          <button className="show" onClick={talk.showLine} disabled={!isIdle}><Icon name="speaker" /> {t("show-me")}</button>
        </div>
      )}
      {isBare && <p className="mine"><button className="gap" onClick={talk.getHelp}><Icon name="bulb" /> {t("give-hint")}</button></p>}
      {isFamiliar && <p className="fine">{t("used-with-manju")}</p>}
      {bank.words && <WordBank words={bank.words} pick={bank.pick} />}
      {isFirst && line && hasSoftMarks([line], script) && <p className="fine">{t("soft-letters")}</p>}
      <div className="answer">
        <MicButton mic={mic} />
        {bank.isReady ? (
          <button className="other" onClick={bank.send} disabled={!isIdle}><Icon name="arrow" /> {t("send")}</button>
        ) : (
          <button className="other" onClick={bank.toggle} disabled={!isIdle} aria-expanded={bank.words !== null} aria-label={t("pick-words")}>
            <Icon name={bank.words ? "close" : "keyboard"} /> {t("words")}
          </button>
        )}
      </div>
      {isFirst && <p className="fine note">{t(mic.state === "starting" ? "allow-mic" : "privacy")}</p>}
    </>
  );
}

const NO = [{ translate: "0" }, { translate: "-6px" }, { translate: "5px" }, { translate: "-3px" }, { translate: "0" }];

/** The missing words, among a few others. Picking the wrong one costs nothing. */
function WordBank({ words, pick }: { words: NonNullable<Bank["words"]>; pick: Bank["pick"] }) {
  const [isWrong, setIsWrong] = useState(false);
  const t = useText();
  return (
    <div className="bank">
      <ul>
        {words.map((word) => (
          <li key={word.id}>
            <button
              onClick={({ currentTarget }) => {
                const isRight = pick(word.id!);
                setIsWrong(!isRight);
                if (!isRight && !prefersStill()) currentTarget.animate(NO, 300);
              }}
            >
              <Kannada line={word} />
            </button>
          </li>
        ))}
      </ul>
      <p className="fine" role="status">{isWrong && t("try-another")}</p>
    </div>
  );
}
