"use client";

import { useContext } from "react";
import { hasSoftMarks } from "../lib/scripts.ts";
import type { Cards, Talk } from "../lib/talk.ts";
import { Action } from "./Action.tsx";
import { Icon } from "./Icon.tsx";
import { Kannada } from "./Kannada.tsx";
import { Bars, MicButton } from "./MicButton.tsx";
import { Sentence } from "./Sentence.tsx";
import { ScriptContext, useExplain, useSpell, useText } from "./useExplain.ts";

/** Your side of the round: what to do, the line or its words, and the way to answer. */
export function Reply({ talk, showMeanings }: {
  talk: Talk;
  /** What each word means, under your line. */
  showMeanings: boolean;
}) {
  const { task, mic, speaking, play, getHelp, goOn } = talk;
  const { goal, status, line, cards, words, isFirst, needsTip } = task;
  const explain = useExplain();
  const t = useText();
  const spell = useSpell();
  const script = useContext(ScriptContext);
  const isListening = line !== null && speaking === line.kannada;
  const isIdle = mic.state === "idle";

  return (
    <>
      <div className="aim">
        {/* With nothing else to read, what to do is the headline. */}
        <p className={line || cards || words ? "goal" : "goal alone"}>
          {explain(goal)}
          {status && <small> · {explain(status)}</small>}
        </p>
        {line && (
          <button
            className={isListening ? "play on" : "play"}
            onClick={talk.hearLine}
            disabled={!isIdle}
            aria-label={isListening ? t("stop") : t("hear-line", { line: spell(line) })}
          >
            {isListening ? <Bars /> : <Icon name="speaker" />}
          </button>
        )}
        {getHelp && <button className="hint" onClick={getHelp} disabled={!isIdle}><Icon name="bulb" /> {t("hint")}</button>}
      </div>
      <p className="sr-only" role="status">{mic.state === "recording" && t("recording")}</p>
      {line && (
        <div className="mine" key={line.kannada}>
          <Sentence line={line} play={play} onWord={talk.onWord} withMeanings={showMeanings} />
        </div>
      )}
      {line && needsTip && !showMeanings && <p className="fine">{t("tap-a-word")}</p>}
      {cards && <Build cards={cards} isIdle={isIdle} />}
      {words && (
        <ul className="words-hint">
          {words.map((word) => (
            <li key={word.kannada}>
              <button onClick={() => void play(word, "tutor")} disabled={!isIdle}>
                <Kannada line={word} as="b" />
                <small>{explain(word.meaning)}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
      {isFirst && line && hasSoftMarks([line], script) && <p className="fine">{t("soft-letters")}</p>}
      <div className="answer">
        {/* With cards there are two ways to answer: say it, or put it together and check it. Never one after the other. */}
        {cards?.check && isIdle
          ? <Action onClick={cards.check}>{t("check")}</Action>
          : <MicButton mic={mic} tone={cards ? "soft" : "go"} />}
        {goOn && <button className="later" onClick={goOn} disabled={!isIdle}>{t("cant-speak")}</button>}
      </div>
      {isFirst && <p className="fine note">{t(mic.state === "starting" ? "allow-mic" : "privacy")}</p>}
    </>
  );
}

/** The line with its blanks, and the words to fill them from. Tap one to put it in, and again to take it out. */
function Build({ cards: { slots, words, placed, wrong, clues, gone, pick, takeBack }, isIdle }: { cards: Cards; isIdle: boolean }) {
  const t = useText();
  const spell = useSpell();
  const explain = useExplain();
  // None while a wrong one is still there.
  const next = wrong.length > 0 ? -1 : placed.indexOf(null);
  return (
    <>
      <p className="slots">
        {slots.map(({ piece, blank }, i) => {
          if (blank === null) return <Kannada key={i} line={piece} />;
          const word = words.find(({ id }) => id !== null && id === placed[blank]);
          if (!word) {
            return (
              <span key={i} className={clues && blank === next ? "blank next" : "blank"}>
                <span className="sr-only">{t("missing-word")} </span>
                {clues && <i>{explain(clues[blank])}</i>}
              </span>
            );
          }
          return (
            <button key={i} className={wrong.includes(blank) ? "wrong" : undefined} onClick={() => takeBack(blank)} disabled={!isIdle} aria-label={t("put-back", { word: spell(word) })}>
              <Kannada line={i === 0 ? { ...word, roman: word.roman[0].toUpperCase() + word.roman.slice(1) } : word} />
            </button>
          );
        })}
      </p>
      <p className="sr-only" role="status">{wrong.length > 0 && t("try-another")}</p>
      <ul className="cards">
        {words.map((word) => {
          const isUsed = word.id === gone || placed.includes(word.id);
          return (
            <li key={word.id}>
              <button onClick={() => pick(word.id!)} disabled={!isIdle || isUsed} data-used={isUsed || undefined}>
                <Kannada line={word} />
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
