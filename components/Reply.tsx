"use client";

import { Fragment, useContext } from "react";
import { hasSoftMarks } from "../lib/scripts.ts";
import type { Cards, Talk } from "../lib/talk.ts";
import { Action } from "./Action.tsx";
import { Icon } from "./Icon.tsx";
import { Kannada } from "./Kannada.tsx";
import { Bars, MicButton } from "./MicButton.tsx";
import { TAP_IN_ORDER, USE_CARDS } from "./replyLabels.ts";
import { Sentence } from "./Sentence.tsx";
import { ScriptContext, useExplain, useSpell, useText } from "./useExplain.ts";

/** Your side of the round: what to do, the line or its words, and the way to answer. */
export function Reply({ talk, showMeanings, errors }: {
  errors: number[];
  talk: Talk;
  /** What each word means, under your line. */
  showMeanings: boolean;
}) {
  const { task, mic, speaking, play, getHelp, quiet } = talk;
  const { goal, status, line, cards, words, isFirst, needsTip } = task;
  const explain = useExplain();
  const t = useText();
  const spell = useSpell();
  const script = useContext(ScriptContext);
  const whole = line ?? cards?.whole;
  const isListening = Boolean(whole) && speaking === whole!.kannada;
  const isWrong = Boolean(cards?.wrong.length);
  const isIdle = mic.state === "idle";
  const offerCards = mic.notice && quiet && !quiet.isOn;

  return (
    <>
      <div className="aim">
        {/* With nothing else to read, what to do is the headline. */}
        <p className={line || cards || words ? "goal" : "goal alone"}>
          {explain(goal)}
          {status && <small> · {explain(status)}</small>}
        </p>
        {whole && (
          <button
            className={isListening ? "play on" : "play"}
            onClick={talk.hearLine}
            disabled={!isIdle}
            aria-label={isListening ? t("stop") : t("hear-line", { line: spell(whole) })}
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
      {cards && <Build errors={errors} cards={cards} isIdle={isIdle} talk={talk} showMeanings={showMeanings} />}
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
      {isFirst && whole && hasSoftMarks([whole], script) && <p className="fine">{t("soft-letters")}</p>}
      <div className="answer">
        {/* With cards there are two ways to answer: say it, or put it together and check it. Never one after the other. */}
        {isWrong
          ? <p className="action not-quite" aria-hidden="true"><Icon name="close" /> {t("not-quite")}</p>
          : cards && isIdle && (cards.check || quiet?.isOn)
            ? <Action tone={cards.check ? "go" : "off"} onClick={cards.check ?? (() => {})} disabled={!cards.check}>
                {cards.check ? t("check") : explain(TAP_IN_ORDER)}
              </Action>
            : <MicButton mic={mic} tone={cards ? "soft" : "go"} />}
        {quiet && (
          <button className={offerCards ? "later fallback" : "later"} onClick={quiet.toggle} disabled={!isIdle || isWrong}>
            {offerCards ? explain(USE_CARDS) : t(quiet.isOn ? "can-speak" : "cant-speak")}
          </button>
        )}
      </div>
      {isFirst && !quiet?.isOn && <p className="fine note">{t(mic.state === "starting" ? "allow-mic" : "privacy")}</p>}
    </>
  );
}

/** The line with its blanks, and the words to fill them from. Tap one to put it in, and again to take it out. */
function Build({ cards, errors, isIdle, talk, showMeanings }: { cards: Cards; errors: number[]; isIdle: boolean; talk: Talk; showMeanings: boolean }) {
  const { whole, slots, words, placed, wrong, clues, gone, pick, takeBack } = cards;
  const t = useText();
  const spell = useSpell();
  const explain = useExplain();
  // None while it's being shown what's wrong.
  const next = wrong.length > 0 ? -1 : placed.indexOf(null);

  const missing = slots.flatMap(({ piece, blank }) => (blank === null || placed[blank] ? [] : piece.word!.id!));

  /** The card in a blank, or null while it's empty. */
  function cardIn(place: number) {
    const { blank } = slots[place];
    const word = blank !== null && words.find(({ id }) => id !== null && id === placed[blank]);
    if (!word) return null;
    return (
      <button className={errors.includes(blank) ? "in wrong" : "in"} onClick={() => takeBack(blank)} disabled={!isIdle} aria-label={t("put-back", { word: spell(word) })}>
        <Kannada line={place === 0 ? { ...word, roman: word.roman[0].toUpperCase() + word.roman.slice(1) } : word} />
      </button>
    );
  }

  return (
    <>
      {whole ? (
        <div className="slots model"><Sentence line={whole} play={talk.play} onWord={talk.onWord} withMeanings={showMeanings} marked={missing} put={cardIn} /></div>
      ) : (
        <p className="slots">
          {slots.map(({ piece, blank }, i) => (
            <Fragment key={i}>
              {blank === null ? <Kannada line={piece} /> : cardIn(i) ?? (
                <span className={clues && blank === next ? "blank next" : "blank"}>
                  <span className="sr-only">{t("missing-word")} </span>
                  {clues && <i>{explain(clues[blank])}</i>}
                </span>
              )}
            </Fragment>
          ))}
        </p>
      )}
      <p className="sr-only" role="status">{wrong.length > 0 && t("not-quite")}</p>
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
