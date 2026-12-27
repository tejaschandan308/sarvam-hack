"use client";

import { useEffect, useState } from "react";
import { LANGUAGES, type Language } from "./explain.ts";
import { journeyOf, type Level } from "./journey.ts";
import { useBest, useProgress, useSeen, visit } from "./learning.ts";
import type { Choice } from "./negotiate.ts";
import { detailOf, notebookOf } from "./notebook.ts";
import { prefersStill } from "./prefersStill.ts";
import { romansIn, WHO, type Message } from "./results.ts";
import { outcomeOfRide, scoreOf } from "./ride.ts";
import { MAX_REPLIES, OPENING_LINE, PHRASES, type Scene } from "./scene.ts";
import { roundAt } from "./stall.ts";
import { useRide } from "./useRide.ts";
import { useSettings } from "./useSettings.ts";
import { useStall } from "./useStall.ts";
import { loadClip, useVoice } from "./useVoice.ts";
import { idsIn } from "./words.ts";

const PUSH_IN_MS = 450;

export type Screen = "home" | "pushing-in" | "talk" | "ending" | "coffee" | "way" | "house" | "words";
export type Tab = "explore" | "words";
/** What the sheet over the screen shows. menu is the list of the others. */
export type View = "menu" | "choices" | "original" | "phrases" | "chat" | "help" | "language" | "review";

/** What they say first, for the conversation in the menu. */
const openingOf = (scene: Scene): Message =>
  ({ from: "them", scene, line: scene === "auto" ? OPENING_LINE : roundAt(0, scene).line, fare: null });

/**
 * The whole app without how it looks: which screen you're on, the conversations, the menu, your words and
 * your settings. app/page.tsx draws it.
 */
export function useApp() {
  const [screen, setScreen] = useState<Screen>("home");
  /** Who you're walking up to. */
  const [toward, setToward] = useState<{ scene: Scene; level: Level }>({ scene: "auto", level: 1 });
  const [messages, setMessages] = useState<Message[]>([]);
  const [view, setView] = useState<View | null>(null);
  const settings = useSettings();
  const voice = useVoice();
  const events = useProgress();
  const journey = journeyOf(useBest());
  const onMessages = (more: Message[]) => setMessages((all) => [...all, ...more]);
  const ride = useRide({ voice, language: settings.language, onMessages, onOver: finish });
  const about = { voice, script: settings.script, onMessages, onOver: finish };
  const talks = { auto: ride, coffee: useStall("coffee", about), way: useStall("way", about), house: useStall("house", about) };

  // Have his first line ready, so he speaks the moment you walk up.
  useEffect(() => void loadClip(OPENING_LINE.kannada, "driver").catch(() => {}), []);

  useEffect(() => {
    if (screen !== "pushing-in") return;
    const timer = setTimeout(() => {
      setScreen(toward.scene === "auto" ? "talk" : toward.scene);
      talks[toward.scene].begin(toward.level);
    }, prefersStill() ? 0 : PUSH_IN_MS);
    return () => clearTimeout(timer);
  }, [screen]);

  function leaveTo(to: Screen) {
    setView(null);
    for (const each of Object.values(talks)) each.end();
    setScreen(to);
  }

  /**
   * From the street or My Kannada. Without a level, it's the one they're at. justRead is what they were looking at,
   * which they can't recall a moment later.
   */
  function go(to: Scene, { level = journey.places[to].number, justRead }: { level?: Level; justRead?: string[] } = {}) {
    leaveTo("pushing-in");
    ride.reset();
    setToward({ scene: to, level });
    setMessages([openingOf(to)]);
    visit(to, justRead);
    voice.unlock();
  }

  /** How it went stays, for the ending and the review. */
  function finish() {
    leaveTo("ending");
  }

  /** On to whatever is next, straight from the end of a conversation. */
  function carryOn() {
    const to = journey.next;
    if (scene !== "auto" || to === "auto") return go(to, { justRead });
    // Straight after a ride, the review still has it.
    leaveTo(to);
    onMessages([openingOf(to)]);
    visit(to, justRead);
    talks[to].begin(journey.places[to].number);
  }

  // The menu is about whoever you're with, and after a ride, about him.
  const scene: Scene = messages.at(-1)?.scene ?? "auto";
  const { talk, summary } = talks[scene];
  /** On the screen right before the next conversation, so they can't recall it there. */
  const justRead = summary.takeaway?.words ?? [];
  const isRide = scene === "auto";
  const { game } = ride.ride;
  const said = messages.findLast((message) => message.from === "them")?.line ?? OPENING_LINE;
  const here = messages.filter((message) => message.scene === scene);
  const views: View[] = [
    ...(isRide && ride.choices.length > 0 ? ["choices" as const] : []),
    "original",
    // Anywhere else your own phrases would give the answer away.
    ...(isRide ? ["phrases" as const] : []),
    "chat",
    "language",
    "help",
  ];
  const isTalking = screen === "talk" || screen === "coffee" || screen === "way" || screen === "house";
  /** Your line, when all of it is there. */
  const yours = talk.task.line ?? talk.task.cards?.whole ?? null;

  // Anything read in the menu can't be recalled in this round either.
  const inView: Partial<Record<View, string>> = {
    original: `${said.roman} ${yours?.roman ?? ""}`,
    phrases: PHRASES.map(({ roman }) => roman).join(" "),
    chat: romansIn(here),
    review: romansIn(messages),
  };
  useSeen(view ? idsIn(inView[view] ?? "") : []);

  return {
    screen,
    settings,
    playback: { speaking: voice.speaking, play: voice.play, stop: voice.stop },
    /** The street. */
    street: {
      toward: toward.scene,
      next: journey.next,
      isAllDone: journey.done === journey.total,
      places: journey.places,
      language: LANGUAGES[settings.language].name,
    },
    go,
    openTab: (tab: Tab) => leaveTo(tab === "words" ? "words" : "home"),
    /** With Manju. */
    ride: { talk: ride.talk, fare: game.fare, isAgreed: game.status === "deal" },
    /** At the stall. */
    coffee: { talk: talks.coffee.talk },
    /** On the way home. */
    way: { talk: talks.way.talk },
    /** With Lakshmi. */
    house: { talk: talks.house.talk },
    /** Leaves for the ending, when it doesn't happen by itself. */
    finish,
    /** After any of them. ride is null after the others. */
    ending: {
      scene,
      ride: isRide ? outcomeOfRide(ride.ride) : null,
      ...summary,
      next: { scene: journey.next, level: journey.places[journey.next].number, go: carryOn },
      /** The same level once more. */
      again: () => go(scene, { level: summary.level.number }),
    },
    /** My Kannada. */
    words: { ...notebookOf(events), detailOf: (id: string) => detailOf(id, events) },
    /** The sheet. view is null while it's closed. */
    sheet: {
      view,
      open: setView,
      /** The menu's own list. Null when this view wasn't opened from it. */
      views,
      back: isTalking && view && views.includes(view) ? () => setView("menu") : null,
      close() {
        voice.stop();
        setView(null);
      },
      original: { speaker: WHO[scene].speaker , voice: WHO[scene].voice, line: said, yours },
      phrases: PHRASES.map((phrase) => ({ ...phrase, isUsed: game.used.includes(phrase.intent) })),
      messages: here,
      choices: ride.choices,
      choose({ phrase }: Choice) {
        ride.choose(phrase);
        setView(null);
      },
      help: {
        scene,
        hasHint: talk.getHelp !== null,
        canBeQuiet: talk.quiet !== null && !talk.quiet.isOn,
        /** Only at the last level can a reply be wasted. */
        replies: isRide && summary.level.number === 3 ? { left: game.repliesLeft, total: MAX_REPLIES } : null,
      },
      review: { score: scoreOf(game, messages), messages },
      pickLanguage(next: Language) {
        settings.pickLanguage(next);
        setView(null);
      },
    },
  };
}
export type App = ReturnType<typeof useApp>;
