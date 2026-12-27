"use client";

import { useEffect, useState } from "react";
import type { Fruit } from "./deal.ts";
import { LANGUAGES, type Language } from "./explain.ts";
import { journeyOf, type Level } from "./journey.ts";
import { finishVisit, useBest, useProgress, useSeen, useVisits, visit } from "./learning.ts";
import { NEIGHBOURHOODS, type NeighbourhoodId, type Spot } from "./neighbourhoods.ts";
import type { Choice } from "./negotiate.ts";
import { detailOf, notebookOf } from "./notebook.ts";
import { prefersStill } from "./prefersStill.ts";
import { romansIn, WHO, type Message } from "./results.ts";
import { outcomeOfRide, scoreOf } from "./ride.ts";
import { MAX_REPLIES, OPENING_LINE, PHRASES, type Line, type Scene } from "./scene.ts";
import { useRide } from "./useRide.ts";
import { useSettings } from "./useSettings.ts";
import { useStall } from "./useStall.ts";
import { loadClip, useVoice } from "./useVoice.ts";
import { idsIn } from "./words.ts";

const PUSH_IN_MS = 450;

export type Screen = "home" | "pushing-in" | "talk" | "ending" | "words";
export type Tab = "explore" | "words";
/** What the sheet over the screen shows. menu is the list of the others. */
export type View = "menu" | "choices" | "original" | "phrases" | "chat" | "help" | "language" | "review";

/** What they say first, for the conversation in the menu. */
const openingOf = ({ scene, line }: { scene: Scene; line: Line }): Message => ({ from: "them", scene, line, fare: null });

/**
 * The whole app without how it looks: which screen you're on, the conversations, the menu, your words and
 * your settings. app/page.tsx draws it.
 */
export function useApp() {
  const [screen, setScreen] = useState<Screen>("home");
  /** Where you're going, or where you are. hoods is what was open when you set off. */
  const [toward, setToward] = useState<{ spot: Spot; level: Level; hoods: NeighbourhoodId[] }>({ spot: "auto", level: 1, hoods: [] });
  const [messages, setMessages] = useState<Message[]>([]);
  const [view, setView] = useState<View | null>(null);
  const settings = useSettings();
  const voice = useVoice();
  const events = useProgress();
  const journey = journeyOf(useBest(), useVisits().errand);
  const onMessages = (more: Message[]) => setMessages((all) => [...all, ...more]);
  const ride = useRide({ voice, language: settings.language, onMessages, onOver: finish });
  const stall = useStall({ voice, script: settings.script, onMessages, onOver: finish });
  const { spot } = toward;
  const isRide = spot === "auto";
  /** Whichever conversation you're in, or were in last. */
  const { talk, summary } = isRide ? ride : stall;

  // Have his first line ready, so he speaks the moment you walk up.
  useEffect(() => void loadClip(OPENING_LINE.kannada, "driver").catch(() => {}), []);

  useEffect(() => {
    if (screen !== "pushing-in") return;
    const timer = setTimeout(() => {
      setScreen("talk");
      (isRide ? ride : stall).begin(toward.level);
    }, prefersStill() ? 0 : PUSH_IN_MS);
    return () => clearTimeout(timer);
  }, [screen]);

  function leaveTo(to: Screen) {
    setView(null);
    ride.end();
    stall.end();
    setScreen(to);
  }

  /**
   * From the street or My Kannada. Without a level, it's the one they're at. justRead is what they were looking at,
   * which they can't recall a moment later.
   */
  function go(to: Spot, { level = levelAt(to), justRead }: { level?: Level; justRead?: string[] } = {}) {
    leaveTo("pushing-in");
    ride.reset();
    const first = walkUpTo(to, level);
    setMessages([openingOf(first)]);
    visit(first.scene, justRead);
    voice.unlock();
  }

  /** An errand plays every line at the level that line is at, so it's all up to them where they're ready for it. */
  const levelAt = (to: Spot): Level => (to === "errand" ? 3 : journey.places[to].number);

  function walkUpTo(to: Spot, level: Level) {
    setToward({ spot: to, level, hoods: journey.hoods });
    return to === "auto" ? { scene: to, line: OPENING_LINE } : stall.walkUpTo(to);
  }

  /** How it went stays, for the ending and the review. */
  function finish() {
    finishVisit(spot);
    leaveTo("ending");
  }

  /** On to whatever is next, straight from the end of a conversation. */
  function carryOn() {
    const to = journey.next;
    if (!isRide || to === "auto") return go(to, { justRead });
    // Straight after a ride, the review still has it.
    leaveTo("talk");
    const level = levelAt(to);
    const first = walkUpTo(to, level);
    onMessages([openingOf(first)]);
    visit(first.scene, justRead);
    stall.begin(level, first);
  }

  // The menu is about whoever you're with, and after a ride, about him.
  const scene: Scene = messages.at(-1)?.scene ?? "auto";
  /** On the screen right before the next conversation, so they can't recall it there. */
  const justRead = summary.takeaway?.words ?? [];
  const { game } = ride.ride;
  const said = messages.findLast((message) => message.from === "them")?.line ?? OPENING_LINE;
  const here = messages.filter((message) => (message.scene === "auto") === isRide);
  const views: View[] = [
    ...(isRide && ride.choices.length > 0 ? ["choices" as const] : []),
    "original",
    // Anywhere else your own phrases would give the answer away.
    ...(isRide ? ["phrases" as const] : []),
    "chat",
    "language",
    "help",
  ];
  const isTalking = screen === "talk";
  const { item, quantity, asked, price, paid } = stall.deal;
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
      toward: spot,
      next: journey.next,
      isAllDone: journey.done === journey.total,
      places: journey.places,
      hoods: journey.hoods,
      isErrandOpen: journey.isErrandOpen,
      language: LANGUAGES[settings.language].name,
    },
    go,
    openTab: (tab: Tab) => leaveTo(tab === "words" ? "words" : "home"),
    /** Whoever you're talking to. */
    talk,
    /** What to show next to them: his fare, what something costs, or what's left to spend on an errand. Null when there's none. */
    tag: isRide
      ? game.fare === null ? null : { amount: game.fare, isAgreed: game.status === "deal", isYours: false }
      : stall.money !== null ? { amount: stall.money, isAgreed: false, isYours: true }
      : price === null ? null : { amount: price, before: asked === price ? null : asked, isAgreed: false, isYours: false },
    /** Leaves for the ending, when it doesn't happen by itself. */
    finish,
    /** After any of them. ride is null after the others. */
    ending: {
      spot,
      ride: isRide ? outcomeOfRide(ride.ride) : null,
      /** What's left after an errand. */
      money: stall.money,
      /** The fruit they came away with. Null after anywhere else. */
      bought: spot === "fruit" && item && quantity && paid ? { item: item as Fruit, count: quantity, fare: paid } : null,
      ...summary,
      /** The neighbourhood that just opened, if one did. */
      opened: journey.hoods.find((hood) => !toward.hoods.includes(hood)) ?? null,
      next: { spot: journey.next, level: journey.next === "errand" ? null : journey.places[journey.next].number, go: carryOn },
      /** The same level once more. */
      again: () => go(spot, { level: toward.level }),
    },
    /** My Kannada. */
    words: { ...notebookOf(events), detailOf: (id: string) => detailOf(id, events, NEIGHBOURHOODS.filter(({ id }) => journey.hoods.includes(id)).flatMap(({ scenes }) => [...scenes])) },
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
        replies: isRide && toward.level === 3 ? { left: game.repliesLeft, total: MAX_REPLIES } : null,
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
