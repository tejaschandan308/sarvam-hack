"use client";

import { useRef, useState } from "react";
import { meaningOf } from "../lib/explain.ts";
import { examplesOf, placeFor } from "../lib/examples.ts";
import { useProgress } from "../lib/learning.ts";
import { dayOf, learned, type Learned, type Level } from "../lib/progress.ts";
import type { Voice } from "../lib/sarvam.ts";
import type { Scene } from "../lib/scene.ts";
import type { useVoice } from "../lib/useVoice.ts";
import { idsIn, isWord, word as wordOf } from "../lib/words.ts";
import { Action, ARROW } from "./Action.tsx";
import { Icon, SPEAKER } from "./Play.tsx";
import { Sentence } from "./Sentence.tsx";
import { Sheet } from "./Sheet.tsx";
import { Tabs, type Tab } from "./Tabs.tsx";
import { useExplain } from "./useExplain.ts";

type VoicePlayer = ReturnType<typeof useVoice>;

const LEVEL: Record<Level, { label: string; about: string }> = {
  heard: { label: "Heard", about: "You've heard it. Next, say it yourself." },
  practised: { label: "Practised", about: "You said it with help. Next, try it from memory." },
  recalled: { label: "Recalled", about: "You said it from memory, without help." },
};
const PLACE: Record<Scene, { name: string; picture: string; go: string }> = {
  auto: { name: "Auto ride", picture: "auto", go: "Try it with Manju" },
  coffee: { name: "Coffee stall", picture: "coffee", go: "Try it at the coffee stall" },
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
  // A word that's since been taken out of the lines is still saved, but there's nothing to show for it.
  const all = learned(useProgress()).filter(({ word }) => isWord(word));
  const today = all.filter(({ date }) => date === dayOf(Date.now()));
  const shown = showAll ? all : today;
  const count = `${shown.length} ${shown.length === 1 ? "word" : "words"} ${showAll ? "so far" : "today"}`;

  return (
    <>
      <header className="book-head">
        <div>
          <h2>My Kannada</h2>
          <p role="status">{count}</p>
        </div>
        <img src="/art/learning/pack.webp" alt="" />
      </header>
      <div className="book">
        <div className="switch">
          <button aria-pressed={!showAll} onClick={() => setShowAll(false)}>Today</button>
          <button aria-pressed={showAll} onClick={() => setShowAll(true)}>All words</button>
        </div>
        {shown.length > 0 ? (
          <ul className="book-list">
            {shown.map((each) => {
              const { roman, meaning } = wordOf(each.word);
              return (
                <li key={each.word}>
                  <button
                    onClick={() => {
                      setOpen(each);
                      sheet.current?.showModal();
                    }}
                  >
                    <span><b>{capital(roman)}</b> <span className="english">{explain(meaning)}</span></span>
                    <span className={`level ${each.level}`}>{LEVEL[each.level].label}</span>
                    <Icon path="M9.5 5.5 16 12l-6.5 6.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="book-empty">
            <img src="/art/learning/recall.webp" alt="" />
            <p>{all.length > 0 ? "No words yet today." : "Words you hear and say are kept here."}</p>
            <Action icon={ARROW} onClick={() => onGo("auto")}>Meet Manju</Action>
          </div>
        )}
      </div>
      <Tabs on="words" onOpen={onTab} />
      <Sheet title={open ? capital(wordOf(open.word).roman) : ""} sheet={sheet} onClose={() => { voice.stop(); setOpen(null); }}>
        {open && <WordDetail key={open.word} learned={open} voice={voice} onGo={onGo} />}
      </Sheet>
    </>
  );
}

function WordDetail({ learned, voice, onGo }: { learned: Learned; voice: VoicePlayer; onGo: (scene: Scene, justRead: string[]) => void }) {
  const [showScript, setShowScript] = useState(false);
  const explain = useExplain();
  const { roman, kannada, meaning } = wordOf(learned.word);
  const { label, about } = LEVEL[learned.level];
  const note = explain(meaningOf("notes", learned.word));
  const place = placeFor(learned.word);
  const examples = examplesOf(learned);

  return (
    <div className="detail">
      <div className="detail-word">
        <Speaker text={kannada} voiceOf="tutor" label={roman} voice={voice} />
        <div>
          <p>{explain(meaning)}</p>
          <button className="link" onClick={() => setShowScript(!showScript)} aria-expanded={showScript}>
            {showScript ? <><span lang="kn">{kannada}</span> · Hide</> : "Show Kannada script"}
          </button>
        </div>
        <span className={`level ${learned.level}`}>{label}</span>
      </div>
      <p className="fine">{about}</p>
      <ul className="examples">
        {examples.map(({ scene, line, voice: who }) => (
          <li key={scene}>
            <img src={`/art/learning/${PLACE[scene].picture}.webp`} alt="" />
            <div>
              <p className="fine">{PLACE[scene].name}</p>
              <Sentence roman={line.roman} voice={voice} />
              <p className="english">{explain(line.meaning)}</p>
            </div>
            <Speaker text={line.kannada} voiceOf={who} label={line.roman} voice={voice} />
          </li>
        ))}
      </ul>
      {note && <p className="word-note">{note}</p>}
      <Action tone="done" icon={ARROW} onClick={() => onGo(place, [learned.word, ...examples.flatMap(({ line }) => idsIn(line.roman))])}>{PLACE[place].go}</Action>
    </div>
  );
}

function Speaker({ text, voiceOf, label, voice }: { text: string; voiceOf: Voice; label: string; voice: VoicePlayer }) {
  const [failed, setFailed] = useState(false);
  const isOn = voice.now?.text === text;
  return (
    <button
      className={isOn ? "play on" : "play"}
      onClick={async () => {
        if (isOn) return voice.stop();
        setFailed((await voice.say(text, voiceOf)) === "failed");
      }}
      aria-label={failed ? `The sound didn't play. Try "${label}" again` : `${isOn ? "Stop" : "Hear"} "${label}"`}
    >
      {failed ? "!" : <Icon path={SPEAKER} />}
    </button>
  );
}
