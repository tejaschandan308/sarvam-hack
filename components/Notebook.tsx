"use client";

import { useContext, useState } from "react";
import type { TextId } from "../lib/explain.ts";
import type { Detail, Entry } from "../lib/notebook.ts";
import type { Level } from "../lib/progress.ts";
import type { Voice } from "../lib/sarvam.ts";
import type { Scene } from "../lib/scene.ts";
import { hasSoftMarks } from "../lib/scripts.ts";
import type { Playback } from "../lib/talk.ts";
import type { Tab } from "../lib/useApp.ts";
import { quoting } from "../lib/words.ts";
import { Action, ARROW } from "./Action.tsx";
import { Kannada } from "./Kannada.tsx";
import { Icon, SPEAKER } from "./Play.tsx";
import { Sentence } from "./Sentence.tsx";
import { Sheet } from "./Sheet.tsx";
import { Tabs } from "./Tabs.tsx";
import { ScriptContext, useExplain, useSpell, useText } from "./useExplain.ts";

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
export function Notebook({ words, today, countsOf, detailOf, onTab, onGo, ...playback }: {
  words: Entry[];
  today: Entry[];
  countsOf: (words: Entry[]) => { alone: number; practise: number };
  detailOf: (id: string) => Detail;
  onTab: (tab: Tab) => void;
  /** Off to use a word. justRead is what they were looking at, which they can't recall a moment later. */
  onGo: (scene: Scene, justRead?: string[]) => void;
} & Playback) {
  const [showAll, setShowAll] = useState(false);
  const [open, setOpen] = useState<Entry | null>(null);
  const explain = useExplain();
  const t = useText();
  const spell = useSpell();
  const shown = showAll ? words : today;
  const count = t(`${shown.length === 1 ? "word" : "words"}-${showAll ? "so-far" : "today"}`, { count: shown.length });
  const { alone, practise } = countsOf(shown);

  return (
    <>
      <header className="book-head">
        <div>
          <p role="status">{count}</p>
          <h2>{t("my-kannada")}</h2>
          {alone + practise > 0 && <p>{t("from-memory", { alone, practise })}</p>}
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
            {shown.map((each) => (
              <li key={each.id}>
                <button onClick={() => setOpen(each)}>
                  <span>
                    <Kannada as="b" line={{ ...each.word, roman: capital(each.word.roman) }} /> <span className="english">{explain(each.word.meaning)}</span>
                    {each.needsRevision && <small> · {t("practise-again")}</small>}
                  </span>
                  <span className={`level ${each.level}`}>{t(LEVEL[each.level].label)}</span>
                  <Icon path="M9.5 5.5 16 12l-6.5 6.5" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="book-empty">
            <img src="/art/learning/recall.webp" alt="" />
            <p>{t(words.length > 0 ? "none-today" : "none-ever")}</p>
            <Action icon={ARROW} onClick={() => onGo("auto")}>{t("meet-manju")}</Action>
          </div>
        )}
      </div>
      <i className="dusk" aria-hidden="true" />
      <Tabs on="words" onOpen={onTab} />
      <Sheet
        title={open ? capital(spell(open.word)) : ""}
        isOpen={open !== null}
        onClose={() => {
          playback.stop();
          setOpen(null);
        }}
      >
        {open && <WordDetail key={open.id} entry={open} detail={detailOf(open.id)} onGo={onGo} {...playback} />}
      </Sheet>
    </>
  );
}

function WordDetail({ entry, detail, onGo, ...playback }: { entry: Entry; detail: Detail; onGo: (scene: Scene, justRead: string[]) => void } & Playback) {
  const [showScript, setShowScript] = useState(false);
  const explain = useExplain();
  const t = useText();
  const spell = useSpell();
  const script = useContext(ScriptContext);
  const { roman, kannada, meaning } = entry.word;
  const { label, about } = LEVEL[entry.level];
  const { examples, place, shown } = detail;
  const note = quoting(explain(detail.note), script);

  return (
    <div className="detail">
      <div className="detail-word">
        <Speaker text={kannada} voiceOf="tutor" label={spell({ roman, kannada })} {...playback} />
        <div>
          <p>{explain(meaning)}</p>
          {script !== "kannada" && (
            <button className="link" onClick={() => setShowScript(!showScript)} aria-expanded={showScript}>
              {showScript ? <><span lang="kn">{kannada}</span> · {t("hide")}</> : t("show-script")}
            </button>
          )}
        </div>
        <span className={`level ${entry.level}`}>{t(label)}</span>
      </div>
      <p className="fine">{t(entry.needsRevision ? "about-revise" : about)}</p>
      <ul className="examples">
        {examples.map(({ scene, line, voice: who }) => (
          <li key={scene}>
            <img src={`/art/learning/${PLACE[scene].picture}.webp`} alt="" />
            <div>
              <p className="fine">{t(PLACE[scene].name)}</p>
              <Sentence line={line} play={playback.play} />
              <p className="english">{explain(line.meaning)}</p>
            </div>
            <Speaker text={line.kannada} voiceOf={who} label={spell(line)} {...playback} />
          </li>
        ))}
      </ul>
      {hasSoftMarks([{ roman, kannada }], script) && <p className="fine">{t("soft-letters")}</p>}
      {note && <p className="word-note">{note}</p>}
      <Action tone="done" icon={ARROW} onClick={() => onGo(place, shown)}>{t(PLACE[place].go)}</Action>
    </div>
  );
}

function Speaker({ text, voiceOf, label, speaking, play }: { text: string; voiceOf: Voice; label: string } & Playback) {
  const [failed, setFailed] = useState(false);
  const t = useText();
  const isOn = speaking === text;
  return (
    <button
      className={isOn ? "play on" : "play"}
      onClick={async () => setFailed((await play({ kannada: text }, voiceOf)) === "failed")}
      aria-label={t(failed ? "sound-failed-retry" : isOn ? "stop-line" : "hear-line", { line: label })}
    >
      {failed ? "!" : <Icon path={SPEAKER} />}
    </button>
  );
}
