"use client";

import { useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Meaning as Explained } from "../lib/explain.ts";
import { WHO } from "../lib/results.ts";
import { hasSoftMarks } from "../lib/scripts.ts";
import type { Playback, Result, Talk } from "../lib/talk.ts";
import { quoting } from "../lib/words.ts";
import { Kannada } from "./Kannada.tsx";
import { Bars, MicButton } from "./MicButton.tsx";
import { AGAIN, CHECK, CROSS, Icon, SPEAKER } from "./Play.tsx";
import { Sentence } from "./Sentence.tsx";
import { ScriptContext, useExplain, useSpell, useText } from "./useExplain.ts";

/** One person above. Below, what they said and your turn to answer, on one screen. */
export function Conversation({ talk, portrait, showEnglish, onBack, onMenu, children }: {
  talk: Talk;
  portrait: ReactNode;
  /** What each word means, under your line. */
  showEnglish: boolean;
  onBack: () => void;
  onMenu: () => void;
  /** What's next, once they've said goodbye. */
  children: ReactNode;
}) {
  const { round, result, mic, done, total, speaking, play } = talk;
  const { place, speaker } = WHO[talk.scene];
  const t = useText();
  const explain = useExplain();
  const panel = useRef<HTMLElement>(null);
  const isSpeaking = speaking === round?.line.kannada;

  // The button you pressed was swapped for another, so carry on from the next thing to press.
  useEffect(() => {
    if (document.activeElement === document.body) {
      panel.current?.querySelector<HTMLElement>(".action")?.focus({ preventScroll: true });
    }
  }, [round, result]);

  if (!round) return null;
  return (
    <>
      <header className="hud">
        <button className="clay pill back" onClick={onBack} aria-label={t("leave", { place: t(place) })}>
          <Icon path="M14.5 5.5 8 12l6.5 6.5" /> {t(place)}
        </button>
        <div className="clay progress" role="progressbar" aria-label={t("rounds-done")} aria-valuenow={done} aria-valuemax={total}>
          <i style={{ width: `${(100 * done) / total}%` }} />
        </div>
        {/* While you record or wait, the menu would only get in the way. */}
        <button className="clay pill dots" onClick={onMenu} disabled={mic.state !== "idle"} aria-label={t("menu")}>
          <Icon path="M5.5 12h.01M12 12h.01M18.5 12h.01" />
        </button>
      </header>
      <div className="portrait" aria-hidden="true">{portrait}</div>
      <section className="panel" ref={panel}>
        {/* Always here, so a screen reader reads out each result. */}
        <div className="how-slot" role="status">
          {result && <HowItWent result={result} play={play} />}
        </div>
        <div className="asked" key={round.line.kannada}>
          <button
            className={isSpeaking ? "play on" : "play"}
            onClick={talk.hearThem}
            aria-label={isSpeaking ? t("stop") : t("hear-again", { speaker: t(speaker) })}
          >
            <Icon path={SPEAKER} />
          </button>
          <div>
            <span className="sr-only">{t("speaker-says", { speaker: t(speaker) })}</span>
            <Sentence line={round.line} play={play} />
            <Meaning meaning={round.line.meaning} />
          </div>
        </div>
        {talk.isSilent && <p className="fine" role="status">{t("sound-failed-read")}</p>}
        {talk.intro && !talk.isSilent && <p className="fine">{explain(talk.intro)}</p>}
        {round.isLast ? children : <YourTurn talk={talk} showEnglish={showEnglish} />}
      </section>
    </>
  );
}

/** What the whole sentence means, only when you ask, so you try the words first. */
function Meaning({ meaning }: { meaning: Explained }) {
  const [shown, setShown] = useState(false);
  const explain = useExplain();
  const t = useText();
  return shown ? (
    <p className="whole">{explain(meaning)}</p>
  ) : (
    <button className="link whole" onClick={() => setShown(true)}>{t("show-meaning")}</button>
  );
}

/** One short line about your last answer. What they say back is right under it. */
function HowItWent({ result, play }: { result: Result; play: Playback["play"] }) {
  const { kind, isQuiet, said, line, fix, pattern } = result;
  const explain = useExplain();
  const t = useText();
  const spell = useSpell();
  const script = useContext(ScriptContext);
  if (isQuiet && !line && !pattern) return <p className="sr-only">{explain(result.text)}</p>;
  return (
    <div className={`how ${kind}`}>
      <Icon path={kind === "wrong" ? CROSS : kind === "unheard" ? AGAIN : CHECK} />
      <div>
        {/* One thing to read at a time: what they can learn from it comes first. */}
        <p className={isQuiet || fix || pattern ? "sr-only" : undefined}>{explain(result.text)}</p>
        {pattern && <p>{quoting(explain(pattern), script)}</p>}
        {fix && <p>{t(fix.text, { word: fix.word ? spell(fix.word) : "" })}</p>}
        {said && <p className="fine">{t("it-heard", { line: spell(said) })}</p>}
        {line && (
          <button onClick={() => void play(line, "tutor")} aria-label={t("hear-line", { line: spell(line) })}>
            {t("even-better")}: <Kannada as="b" line={line} /> <Icon path={SPEAKER} />
          </button>
        )}
      </div>
    </div>
  );
}

/** Your side of the round: the line to say, or only what to do once you know it. What's there stays put until you've said it. */
function YourTurn({ talk, showEnglish }: { talk: Talk; showEnglish: boolean }) {
  const { task, mic, speaking, play } = talk;
  const { goal, status, help, line, words, reminder, isFirst } = task;
  const explain = useExplain();
  const t = useText();
  const spell = useSpell();
  const script = useContext(ScriptContext);
  const isListening = line !== null && speaking === line.kannada;

  return (
    <>
      <p className={mic.state === "recording" ? "eyebrow recording" : "eyebrow"} role="status">
        {mic.state === "recording" ? (
          <><Bars recording={mic.recording} /> {t("recording")}</>
        ) : status ? (
          explain(status)
        ) : (
          line ? explain(goal) : t("your-turn")
        )}
      </p>
      {mic.notice && <p className="reason" role="status">{explain(mic.notice)}</p>}
      {line ? (
        <div className="says" key={line.kannada}><Sentence line={line} play={play} withMeanings={showEnglish} /></div>
      ) : (
        <>
          <p className="says">{explain(goal)}</p>
          {words.length > 0 && (
            <dl className="words-hint">
              {words.map((each) => (
                <div key={each.id}><Kannada as="dt" line={each} /><dd>{explain(each.meaning)}</dd></div>
              ))}
            </dl>
          )}
          {reminder && <p className="fine">{t("said-to-manju", { line: reminder.map(spell).join(" ") })}</p>}
        </>
      )}
      <button
        className={mic.state === "idle" ? "link hear" : "link hear away"}
        onClick={line ? talk.hearLine : talk.getHelp}
        aria-label={line && !isListening ? t("hear-line", { line: spell(line) }) : undefined}
      >
        {line ? <>{isListening ? <Bars /> : <Icon path={SPEAKER} />} {t(isListening ? "stop" : "hear-it")}</> : t(help === 0 ? "give-hint" : "show-line")}
      </button>
      {isFirst && line && hasSoftMarks([line], script) && <p className="fine soft">{t("soft-letters")}</p>}
      <MicButton mic={mic} />
      {isFirst && (
        <p className="fine">
          {t(mic.state === "starting" ? "allow-mic" : "privacy")}
        </p>
      )}
    </>
  );
}
