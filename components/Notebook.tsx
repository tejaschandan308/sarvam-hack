"use client";

import { useContext, useRef, useState } from "react";
import { meaningOf, type TextId } from "../lib/explain.ts";
import { examplesOf, placeFor } from "../lib/examples.ts";
import { useProgress } from "../lib/learning.ts";
import { dayOf, learned, type Learned, type Level } from "../lib/progress.ts";
import type { Voice } from "../lib/sarvam.ts";
import type { Scene } from "../lib/scene.ts";
import { hasSoftMarks } from "../lib/scripts.ts";
import type { useVoice } from "../lib/useVoice.ts";
import { idsIn, isWord, quoting, word as wordOf } from "../lib/words.ts";
import { Action, ARROW } from "./Action.tsx";
import { Kannada } from "./Kannada.tsx";
import { Icon, SPEAKER } from "./Play.tsx";
import { Sentence } from "./Sentence.tsx";
import { Sheet } from "./Sheet.tsx";
import { Tabs, type Tab } from "./Tabs.tsx";
import { ScriptContext, useExplain, useSpell, useText } from "./useExplain.ts";

type VoicePlayer = ReturnType<typeof useVoice>;

const LEVEL: Record<Level, { label: TextId; about: TextId }> = {
  heard: { label: "heard", about: "about-heard" },
  practised: { label: "practised", about: "about-practised" },
  recalled: { label: "recalled", about: "about-recalled" },
};
const PLACE: Record<Scene, { name: TextId; picture: string; go: TextId }> = {
  auto: { name: "auto-ride", picture: "auto", go: "try-with-manju" },
  coffee: { name: "coffee-stall", picture: "coffee", go: "try-at-stall" },
};

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

/** Every word they've met, and how well they know it. */
export function Notebook({ voice, onTab, onGo }: {
  voice: VoicePlayer;
  onTab: (tab: Tab) => void;
  /** Off to use a word. justRead is what they were looking at, which they can't recall a moment later. */
  onGo: (scene: Scene, justRead?: string[]) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const [open, setOpen] = useState<Learned | null>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const explain = useExplain();
  const t = useText();
  const spell = useSpell();
  // A word that's since been taken out of the lines is still saved, but there's nothing to show for it.
  const all = learned(useProgress()).filter(({ word }) => isWord(word));
  const today = all.filter(({ date }) => date === dayOf(Date.now()));
  const shown = showAll ? all : today;
  const count = t(`${shown.length === 1 ? "word" : "words"}-${showAll ? "so-far" : "today"}`, { count: shown.length });

  return (
    <>
      <header className="book-head">
        <div>
          <p role="status">{count}</p>
          <h2>{t("my-kannada")}</h2>
        </div>
        <img src="/art/learning/pack.webp" alt="" />
      </header>
      <div className="switch">
        <button aria-pressed={!showAll} onClick={() => setShowAll(false)}>{t("today")}</button>
        <button aria-pressed={showAll} onClick={() => setShowAll(true)}>{t("all-words")}</button>
      </div>
      <div className="book">
        {shown.length > 0 ? (
          <ul className="book-list">
            {shown.map((each) => {
              const found = wordOf(each.word);
              return (
                <li key={each.word}>
                  <button
                    onClick={() => {
                      setOpen(each);
                      sheet.current?.showModal();
                    }}
                  >
                    <span><Kannada as="b" line={{ ...found, roman: capital(found.roman) }} /> <span className="english">{explain(found.meaning)}</span></span>
                    <span className={`level ${each.level}`}>{t(LEVEL[each.level].label)}</span>
                    <Icon path="M9.5 5.5 16 12l-6.5 6.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="book-empty">
            <img src="/art/learning/recall.webp" alt="" />
            <p>{t(all.length > 0 ? "none-today" : "none-ever")}</p>
            <Action icon={ARROW} onClick={() => onGo("auto")}>{t("meet-manju")}</Action>
          </div>
        )}
      </div>
      <i className="dusk" aria-hidden="true" />
      <Tabs on="words" onOpen={onTab} />
      <Sheet title={open ? capital(spell(wordOf(open.word))) : ""} sheet={sheet} onClose={() => { voice.stop(); setOpen(null); }}>
        {open && <WordDetail key={open.word} learned={open} voice={voice} onGo={onGo} />}
      </Sheet>
    </>
  );
}

function WordDetail({ learned, voice, onGo }: { learned: Learned; voice: VoicePlayer; onGo: (scene: Scene, justRead: string[]) => void }) {
  const [showScript, setShowScript] = useState(false);
  const explain = useExplain();
  const t = useText();
  const spell = useSpell();
  const script = useContext(ScriptContext);
  const { roman, kannada, meaning } = wordOf(learned.word);
  const { label, about } = LEVEL[learned.level];
  const note = quoting(explain(meaningOf("notes", learned.word)), script);
  const place = placeFor(learned.word);
  const examples = examplesOf(learned);

  return (
    <div className="detail">
      <div className="detail-word">
        <Speaker text={kannada} voiceOf="tutor" label={spell({ roman, kannada })} voice={voice} />
        <div>
          <p>{explain(meaning)}</p>
          {script !== "kannada" && (
            <button className="link" onClick={() => setShowScript(!showScript)} aria-expanded={showScript}>
              {showScript ? <><span lang="kn">{kannada}</span> · {t("hide")}</> : t("show-script")}
            </button>
          )}
        </div>
        <span className={`level ${learned.level}`}>{t(label)}</span>
      </div>
      <p className="fine">{t(about)}</p>
      <ul className="examples">
        {examples.map(({ scene, line, voice: who }) => (
          <li key={scene}>
            <img src={`/art/learning/${PLACE[scene].picture}.webp`} alt="" />
            <div>
              <p className="fine">{t(PLACE[scene].name)}</p>
              <Sentence line={line} voice={voice} />
              <p className="english">{explain(line.meaning)}</p>
            </div>
            <Speaker text={line.kannada} voiceOf={who} label={spell(line)} voice={voice} />
          </li>
        ))}
      </ul>
      {hasSoftMarks([{ roman, kannada }], script) && <p className="fine">{t("soft-letters")}</p>}
      {note && <p className="word-note">{note}</p>}
      <Action tone="done" icon={ARROW} onClick={() => onGo(place, [learned.word, ...examples.flatMap(({ line }) => idsIn(line.roman))])}>{t(PLACE[place].go)}</Action>
    </div>
  );
}

function Speaker({ text, voiceOf, label, voice }: { text: string; voiceOf: Voice; label: string; voice: VoicePlayer }) {
  const [failed, setFailed] = useState(false);
  const t = useText();
  const isOn = voice.now?.text === text;
  return (
    <button
      className={isOn ? "play on" : "play"}
      onClick={async () => {
        if (isOn) return voice.stop();
        setFailed((await voice.say(text, voiceOf)) === "failed");
      }}
      aria-label={t(failed ? "sound-failed-retry" : isOn ? "stop-line" : "hear-line", { line: label })}
    >
      {failed ? "!" : <Icon path={SPEAKER} />}
    </button>
  );
}
