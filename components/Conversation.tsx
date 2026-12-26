"use client";

import { useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Help } from "../lib/help.ts";
import { newWords, useSeen } from "../lib/learning.ts";
import { text, type Meaning as Explained, type TextId } from "../lib/explain.ts";
import type { Line } from "../lib/scene.ts";
import { hasSoftMarks } from "../lib/scripts.ts";
import type { Result, useLesson } from "../lib/useLesson.ts";
import { loadClip, type useVoice } from "../lib/useVoice.ts";
import { idsIn, word } from "../lib/words.ts";
import { Kannada } from "./Kannada.tsx";
import { Bars, MicButton, type Mic } from "./MicButton.tsx";
import { AGAIN, CHECK, CROSS, Icon, SPEAKER } from "./Play.tsx";
import { Sentence } from "./Sentence.tsx";
import { ScriptContext, useExplain, useSpell, useText } from "./useExplain.ts";

type VoicePlayer = ReturnType<typeof useVoice>;

/** One person above. Below, what they said and your turn to answer, on one screen. */
export function Conversation({ place, speaker, portrait, lesson, voice, mic, done, total, isFirst = false, onBack, onMenu, children }: {
  place: TextId;
  speaker: TextId;
  portrait: ReactNode;
  lesson: ReturnType<typeof useLesson>;
  voice: VoicePlayer;
  mic: Mic;
  /** Rounds behind you, out of how many. */
  done: number;
  total: number;
  /** The very first round, so say how the dotted words work. */
  isFirst?: boolean;
  onBack: () => void;
  onMenu: () => void;
  /** Your turn to speak, or what's next once it's all over. */
  children: ReactNode;
}) {
  const { round, result, failed, hear, hush } = lesson;
  const t = useText();
  const panel = useRef<HTMLElement>(null);
  const isSpeaking = voice.now?.text === round?.line.kannada;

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
          {result && !mic.notice && <HowItWent result={result} voice={voice} />}
        </div>
        {/* A new line is a new round, so its words count as seen again. */}
        <div className="asked" key={round.line.kannada}>
          <button
            className={isSpeaking ? "play on" : "play"}
            onClick={isSpeaking ? hush : hear}
            aria-label={isSpeaking ? t("stop") : t("hear-again", { speaker: t(speaker) })}
          >
            <Icon path={SPEAKER} />
          </button>
          <div>
            <span className="sr-only">{t("speaker-says", { speaker: t(speaker) })}</span>
            <Sentence line={round.line} voice={voice} />
            <Meaning meaning={round.line.meaning} />
          </div>
        </div>
        {failed && <p className="fine" role="status">{t("sound-failed-read")}</p>}
        {isFirst && !failed && <p className="fine">{t("tap-dotted")}</p>}
        {children}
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
function HowItWent({ result, voice }: { result: Result; voice: VoicePlayer }) {
  const { kind, isInPicture, said, line } = result;
  const explain = useExplain();
  const t = useText();
  const spell = useSpell();
  useSeen(line ? idsIn(line.roman) : []);
  if (isInPicture && !line) return <p className="sr-only">{explain(result.text)}</p>;
  return (
    <div className={`how ${kind}`}>
      <Icon path={kind === "wrong" ? CROSS : kind === "unheard" ? AGAIN : CHECK} />
      <div>
        <p className={isInPicture ? "sr-only" : undefined}>{explain(result.text)}</p>
        {said && <p className="fine">{t("it-heard", { line: spell(said) })}</p>}
        {line && (
          <button onClick={() => void voice.say(line.kannada, "tutor")} aria-label={t("hear-line", { line: spell(line) })}>
            {t("even-better")}: <Kannada as="b" line={line} /> <Icon path={SPEAKER} />
          </button>
        )}
      </div>
    </div>
  );
}

/** Your side of the round: the line to say, or only what to do once you know it. What's there stays put until you've said it. */
export function YourTurn({ status, mic, line, goal, hint, help, onHelp, reminder, voice, showEnglish, isFirst }: {
  status?: string;
  mic: Mic;
  line: Line;
  /** What the line is for. */
  goal: Explained;
  /** Its most useful words, by id. */
  hint: string[];
  help: Help;
  onHelp: () => void;
  /** Where they've used the hint before. */
  reminder?: string;
  voice: VoicePlayer;
  /** What each word means, under the line. */
  showEnglish: boolean;
  /** Before the first reply, say where your voice goes. */
  isFirst: boolean;
}) {
  const explain = useExplain();
  const t = useText();
  const spell = useSpell();
  const script = useContext(ScriptContext);
  const isLineShown = help === 2;
  const isListening = isLineShown && voice.now?.text === line.kannada;
  // A word they've never met is always shown, because nobody can remember that.
  const fresh = newWords(line.roman);
  const shown = isLineShown ? [] : idsIn(line.roman).filter((id) => fresh.includes(id) || (help === 1 && hint.includes(id)));
  useSeen(shown);

  // Ready for "Hear it", so it plays right away.
  useEffect(() => {
    if (isLineShown) loadClip(line.kannada, "tutor").catch(() => {});
  }, [isLineShown, line.kannada]);

  async function hear() {
    if (isListening) return voice.stop();
    mic.setNotice(null);
    const ending = await voice.say(line.kannada, "tutor");
    if (ending === "failed") mic.setNotice(text("sound-failed-say"));
  }

  return (
    <>
      <p className={mic.state === "recording" ? "eyebrow recording" : "eyebrow"} role="status">
        {mic.state === "recording" ? (
          <><Bars recording={mic.recording} /> {t("recording")}</>
        ) : (
          status ?? (isLineShown ? explain(goal) : t("your-turn"))
        )}
      </p>
      {mic.notice && <p className="reason" role="status">{explain(mic.notice)}</p>}
      {isLineShown ? (
        <div className="says" key={line.kannada}><Sentence line={line} voice={voice} withMeanings={showEnglish} /></div>
      ) : (
        <>
          <p className="says">{explain(goal)}</p>
          {shown.length > 0 && (
            <dl className="words-hint">
              {shown.map(word).map((each) => (
                <div key={each.id}><Kannada as="dt" line={each} /><dd>{explain(each.meaning)}</dd></div>
              ))}
            </dl>
          )}
          {help === 1 && reminder && <p className="fine">{reminder}</p>}
        </>
      )}
      <button
        className={mic.state === "idle" ? "link hear" : "link hear away"}
        onClick={isLineShown ? hear : onHelp}
        aria-label={isLineShown && !isListening ? t("hear-line", { line: spell(line) }) : undefined}
      >
        {isLineShown ? <>{isListening ? <Bars /> : <Icon path={SPEAKER} />} {t(isListening ? "stop" : "hear-it")}</> : t(help === 0 ? "give-hint" : "show-line")}
      </button>
      {isFirst && isLineShown && hasSoftMarks([line], script) && <p className="fine soft">{t("soft-letters")}</p>}
      <MicButton mic={mic} />
      {isFirst && (
        <p className="fine">
          {t(mic.state === "starting" ? "allow-mic" : "privacy")}
        </p>
      )}
    </>
  );
}
