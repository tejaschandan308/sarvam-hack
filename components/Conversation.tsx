"use client";

import { useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useSeen } from "../lib/learning.ts";
import { text, type Meaning as Explained, type TextId } from "../lib/explain.ts";
import type { Help } from "../lib/help.ts";
import type { Line } from "../lib/scene.ts";
import { hasSoftMarks } from "../lib/scripts.ts";
import type { Result, useLesson } from "../lib/useLesson.ts";
import { loadClip, type useVoice } from "../lib/useVoice.ts";
import { idsIn, word, type Word } from "../lib/words.ts";
import { Action, ARROW } from "./Action.tsx";
import { InScript, Kannada } from "./Kannada.tsx";
import { Bars, MicButton, type Mic } from "./MicButton.tsx";
import { CHECK, CROSS, Icon, SPEAKER } from "./Play.tsx";
import { Sentence } from "./Sentence.tsx";
import { ScriptContext, useExplain, useSpell, useText } from "./useExplain.ts";

type VoicePlayer = ReturnType<typeof useVoice>;

/** One person above, one step of the round below. */
export function Conversation({ place, speaker, portrait, lesson, voice, done, total, isFirst = false, busy, onBack, onMenu, children }: {
  place: TextId;
  speaker: TextId;
  portrait: ReactNode;
  lesson: ReturnType<typeof useLesson>;
  voice: VoicePlayer;
  /** Rounds behind you, out of how many. */
  done: number;
  total: number;
  /** The very first round, so say how the dotted words work. */
  isFirst?: boolean;
  /** You're recording or waiting, so the menu would only get in the way. */
  busy: boolean;
  onBack: () => void;
  onMenu: () => void;
  /** Your turn to speak, and what's left once it's all over. */
  children: ReactNode;
}) {
  const { step, round, result, failed, next, hear } = lesson;
  const explain = useExplain();
  const t = useText();
  const panel = useRef<HTMLElement>(null);
  const isSpeaking = voice.now?.text === round?.line.kannada;

  // The button you pressed is gone, so carry on from the next thing to press.
  useEffect(() => {
    if (document.activeElement === document.body) {
      panel.current?.querySelector<HTMLElement>(".action")?.focus({ preventScroll: true });
    }
  }, [step]);

  if (!round) return null;
  const line = (
    <>
      <button
        className={isSpeaking ? "play on" : "play"}
        onClick={isSpeaking ? voice.stop : hear}
        aria-label={isSpeaking ? t("stop") : t("hear-again", { speaker: t(speaker) })}
      >
        <Icon path={SPEAKER} />
      </button>
      <Sentence line={round.line} voice={voice} />
    </>
  );

  return (
    <>
      <header className="hud">
        <button className="clay pill back" onClick={onBack} aria-label={t("leave", { place: t(place) })}>
          <Icon path="M14.5 5.5 8 12l6.5 6.5" /> {t(place)}
        </button>
        <div className="clay progress" role="progressbar" aria-label={t("rounds-done")} aria-valuenow={done} aria-valuemax={total}>
          <i style={{ width: `${(100 * done) / total}%` }} />
        </div>
        <button className="clay pill dots" onClick={onMenu} disabled={busy} aria-label={t("menu")}>
          <Icon path="M5.5 12h.01M12 12h.01M18.5 12h.01" />
        </button>
      </header>
      <div className="portrait" aria-hidden="true">{portrait}</div>
      <section className={step === "result" ? `panel ${result!.kind}` : "panel"} ref={panel}>
        {step === "words" && <NewWords words={round.words} voice={voice} onNext={next} />}
        {step === "listen" && (
          <>
            <p className="eyebrow">{isSpeaking && <Bars />} {t("speaker-says", { speaker: t(speaker) })}</p>
            <div className="line">{line}</div>
            <Meaning key={round.line.kannada} text={explain(round.line.meaning)} />
            {isFirst && !failed && <p className="fine">{t("tap-dotted")}</p>}
            {failed && <p className="fine" role="status">{t("sound-failed-read")}</p>}
            <Action icon={ARROW} onClick={next}>{t(round.isLast ? "continue" : "answer")}</Action>
          </>
        )}
        {step === "speak" && <div className="line asked">{line}</div>}
        {(step === "speak" || step === "done") && children}
        {step === "result" && <HowItWent result={result!} voice={voice} onNext={next} />}
      </section>
    </>
  );
}

function NewWords({ words, voice, onNext }: { words: Word[]; voice: VoicePlayer; onNext: () => void }) {
  const explain = useExplain();
  const t = useText();
  const spell = useSpell();
  const script = useContext(ScriptContext);
  useSeen(words.map((each) => each.id!));
  useEffect(() => {
    for (const { kannada } of words) loadClip(kannada, "tutor").catch(() => {});
  }, [words]);
  return (
    <>
      <p className="eyebrow">{t("words-needed")}</p>
      <ul className="new-words">
        {words.map(({ roman, kannada, meaning }) => (
          <li key={roman}>
            <button onClick={() => void voice.say(kannada, "tutor")} aria-label={t("hear-word", { line: spell({ roman, kannada }), meaning: explain(meaning) })}>
              <span className={voice.now?.text === kannada ? "play on" : "play"}><Icon path={SPEAKER} /></span>
              <span><Kannada as="b" line={{ roman, kannada }} /> <InScript>{kannada}</InScript></span>
              <span className="english">{explain(meaning)}</span>
            </button>
          </li>
        ))}
      </ul>
      {hasSoftMarks(words, script) && <p className="fine soft">{t("soft-letters")}</p>}
      <Action icon={ARROW} onClick={onNext}>{t("use-them")}</Action>
    </>
  );
}

/** What the whole sentence means, only when you ask, so you try the words first. */
function Meaning({ text }: { text: string }) {
  const [shown, setShown] = useState(false);
  const t = useText();
  return shown ? (
    <p className="meaning whole">{text}</p>
  ) : (
    <button className="link whole" onClick={() => setShown(true)}>{t("show-meaning")}</button>
  );
}

function HowItWent({ result, voice, onNext }: { result: Result; voice: VoicePlayer; onNext: () => void }) {
  const { kind, title, note, said, line, next } = result;
  const explain = useExplain();
  const t = useText();
  const spell = useSpell();
  useSeen(line ? idsIn(line.roman) : []);
  return (
    <>
      <h2 className="verdict" role="status">
        <Icon path={kind === "wrong" ? CROSS : CHECK} /> {explain(title)}
      </h2>
      {note && <p className="note">{explain(note)}</p>}
      <p className="fine">{t("you-said", { line: spell(said) })}</p>
      {line && (
        <div className="fix">
          <div>
            <p className="fine">{t(kind === "better" ? "even-better" : "say-this")}</p>
            <Kannada as="p" className="roman" line={line} />
            <p>{explain(line.meaning)}</p>
          </div>
          <button
            className={voice.now?.text === line.kannada ? "play on" : "play"}
            onClick={() => void voice.say(line.kannada, "tutor")}
            aria-label={t("hear-line", { line: spell(line) })}
          >
            <Icon path={SPEAKER} />
          </button>
        </div>
      )}
      <Action tone={kind === "wrong" ? "go" : "done"} icon={ARROW} onClick={onNext}>
        {t(kind === "wrong" && !next?.isLast ? "try-again" : "continue")}
      </Action>
    </>
  );
}

/** Your side of the round: the line to say, or only what to do once you know it. What's there stays put until you've said it. */
export function YourTurn({ status, mic, line, goal, hint, help, onHelp, reminder, voice, showEnglish, isFirst }: {
  status?: string;
  mic: Mic;
  line: Line;
  /** What the line is for, shown instead of it. */
  goal: Explained;
  /** Its most useful words, by id. */
  hint: string[];
  help: Help;
  onHelp: () => void;
  /** Where they've used the hint before. */
  reminder?: string;
  voice: VoicePlayer;
  showEnglish: boolean;
  /** Before the first reply, say where your voice goes. */
  isFirst: boolean;
}) {
  const example = help === 2 ? line : null;
  useSeen(help === 1 ? hint : []);
  const explain = useExplain();
  const t = useText();
  const spell = useSpell();
  const isListening = example !== null && voice.now?.text === example.kannada;
  const isIdle = mic.state === "idle";

  useEffect(() => {
    if (example) loadClip(example.kannada, "tutor").catch(() => {});
  }, [example]);

  async function hear(line: Line) {
    mic.setNotice(null);
    const ending = await voice.say(line.kannada, "tutor");
    if (ending === "failed") mic.setNotice(text("sound-failed-say"));
  }

  return (
    <>
      <p className={mic.state === "recording" ? "eyebrow recording" : "eyebrow"} role="status">
        {mic.state === "recording" ? (
          <><Bars recording={mic.recording} /> {t("recording")}</>
        ) : isListening ? (
          <><Bars /> {t("listen-first")}</>
        ) : (
          status ?? t("your-turn")
        )}
      </p>
      {mic.notice && <p className="reason" role="status">{explain(mic.notice)}</p>}
      {example ? (
        <>
          <div className="says"><Sentence line={example} voice={voice} /></div>
          {showEnglish && <p className="meaning">{explain(example.meaning)}</p>}
          <button
            className={isIdle && !isListening ? "link hear" : "link hear away"}
            onClick={() => hear(example)}
            aria-label={t("hear-line", { line: spell(example) })}
          >
            <Icon path={SPEAKER} /> {t("hear-it")}
          </button>
        </>
      ) : (
        <>
          <p className="says">{explain(goal)}</p>
          {help === 1 && (
            <>
              <dl className="words-hint">
                {hint.map(word).map((each) => (
                  <div key={each.id}><Kannada as="dt" line={each} /><dd>{explain(each.meaning)}</dd></div>
                ))}
              </dl>
              {reminder && <p className="fine">{reminder}</p>}
            </>
          )}
          <button className={isIdle ? "link" : "link away"} onClick={onHelp}>{t(help === 0 ? "give-hint" : "show-line")}</button>
        </>
      )}
      {isListening ? <Action tone="quiet" onClick={voice.stop}><Bars /> {t("stop")}</Action> : <MicButton mic={mic} />}
      {isFirst && (
        <p className="fine">
          {t(mic.state === "starting" ? "allow-mic" : "privacy")}
        </p>
      )}
    </>
  );
}
