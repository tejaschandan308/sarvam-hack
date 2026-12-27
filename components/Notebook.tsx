"use client";

import { useContext, useState } from "react";
import type { Detail, Entry } from "../lib/notebook.ts";
import type { Scene } from "../lib/scene.ts";
import { hasSoftMarks } from "../lib/scripts.ts";
import type { Playback } from "../lib/talk.ts";
import type { Tab } from "../lib/useApp.ts";
import { idsIn, partnersOf, quoting } from "../lib/words.ts";
import { Action } from "./Action.tsx";
import { Kannada } from "./Kannada.tsx";
import { Play } from "./Play.tsx";
import { Sentence } from "./Sentence.tsx";
import { Sheet } from "./Sheet.tsx";
import { Tabs } from "./Tabs.tsx";
import { PLACES } from "./places.ts";
import { ScriptContext, useExplain, useSpell, useText } from "./useExplain.ts";

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

/** Every word they've met, with the ones they've said first. */
export function Notebook({ words, today, detailOf, onTab, onGo, ...playback }: {
  words: Entry[];
  today: Entry[];
  detailOf: (id: string) => Detail;
  onTab: (tab: Tab) => void;
  /** Off to use a word. justRead is what they were looking at, which they can't recall a moment later. */
  onGo: (scene: Scene, about?: { justRead: string[] }) => void;
} & Playback) {
  const [onlyToday, setOnlyToday] = useState(false);
  const [open, setOpen] = useState<Entry | null>(null);
  const t = useText();
  const spell = useSpell();
  const shown = onlyToday ? today : words;
  const used = shown.filter(({ isSaid }) => isSaid);
  const heard = shown.filter(({ isSaid }) => !isSaid);

  return (
    <>
      <header className="topbar">
        <h2>{t("my-kannada")}</h2>
        <img src="/art/learning/pack.webp" width={512} height={512} alt="" />
      </header>
      {words.length > 0 && (
        <div className="filter">
          <button aria-pressed={!onlyToday} onClick={() => setOnlyToday(false)}>{t("all-words")}</button>
          <button aria-pressed={onlyToday} onClick={() => setOnlyToday(true)}>{t("today")}</button>
        </div>
      )}
      <div className="book">
        {shown.length === 0 && (
          <div className="book-empty">
            <img src="/art/learning/recall.webp" width={512} height={512} alt="" />
            <p>{t(words.length > 0 ? "none-today" : "none-ever")}</p>
            <Action icon="arrow" onClick={() => onGo("auto")}>{t("meet-manju")}</Action>
          </div>
        )}
        <Words words={used} onOpen={setOpen} />
        {heard.length > 0 && used.length > 0 && <h3>{t("also-heard")}</h3>}
        <Words words={heard} onOpen={setOpen} />
      </div>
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

/** The word on one side and what it means on the other. */
function Words({ words, onOpen }: { words: Entry[]; onOpen: (word: Entry) => void }) {
  const explain = useExplain();
  if (words.length === 0) return null;
  return (
    <ul className="book-list">
      {words.map((each) => (
        <li key={each.id}>
          <button onClick={() => onOpen(each)} aria-haspopup="dialog">
            <Kannada as="b" line={{ ...each.word, roman: capital(each.word.roman) }} /> <span>{explain(each.word.meaning)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function WordDetail({ entry, detail, onGo, ...playback }: { entry: Entry; detail: Detail; onGo: (scene: Scene, about: { justRead: string[] }) => void } & Playback) {
  const [showScript, setShowScript] = useState(false);
  const explain = useExplain();
  const t = useText();
  const script = useContext(ScriptContext);
  const { roman, kannada, meaning } = entry.word;
  const { examples, place, shown } = detail;
  const note = quoting(explain(detail.note), script);
  /** With the words it belongs to, where they're all there. */
  const markedIn = (line: string) => {
    const phrase = partnersOf(entry.id);
    return phrase.every((id) => idsIn(line).includes(id)) ? phrase : [entry.id];
  };

  return (
    <div className="detail">
      <div className="detail-word">
        <div>
          <p className="lead">{explain(meaning)}</p>
          {script !== "kannada" && (
            <button className="link" onClick={() => setShowScript(!showScript)} aria-expanded={showScript}>
              {showScript ? <><span lang="kn">{kannada}</span> · {t("hide")}</> : t("show-script")}
            </button>
          )}
        </div>
        <Play line={{ roman, kannada }} voice="tutor" {...playback} />
      </div>
      {note && <p className="fine">{note}</p>}
      <ul className="examples">
        {examples.map(({ scene, line, voice }) => (
          <li key={scene}>
            <img src={PLACES[scene].picture} width={512} height={512} alt={t(PLACES[scene].name)} />
            <div>
              <Sentence line={line} play={playback.play} marked={markedIn(line.roman)} />
              <p className="fine">{explain(line.meaning)}</p>
            </div>
            <Play line={line} voice={voice} {...playback} />
          </li>
        ))}
      </ul>
      {hasSoftMarks([{ roman, kannada }], script) && <p className="fine">{t("soft-letters")}</p>}
      <Action icon={PLACES[place].icon} onClick={() => onGo(place, { justRead: shown })}>{t(PLACES[place].use)}</Action>
    </div>
  );
}
