"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Action, ARROW } from "../components/Action.tsx";
import { Coffee } from "../components/Coffee.tsx";
import { Conversation, YourTurn } from "../components/Conversation.tsx";
import { Explore } from "../components/Explore.tsx";
import { Languages, Menu, Original, type MenuView } from "../components/Menu.tsx";
import { WHO, type Message } from "../components/Message.tsx";
import { Notebook } from "../components/Notebook.tsx";
import { PhraseList } from "../components/PhraseList.tsx";
import { CHECK, Icon } from "../components/Play.tsx";
import { Chat, Review } from "../components/Review.tsx";
import { Sheet } from "../components/Sheet.tsx";
import type { Tab } from "../components/Tabs.tsx";
import { art, Biscuit, DrivingAuto, World } from "../components/World.tsx";
import { LanguageContext, ScriptContext, useText } from "../components/useExplain.ts";
import { ORDERS, REUSED } from "../lib/coffee.ts";
import { explain, isLanguage, LANGUAGES, text, type Language, type Meaning, type TextId } from "../lib/explain.ts";
import { helpFor } from "../lib/help.ts";
import { finish, progress as latest, say, useProgress, visit } from "../lib/learning.ts";
import { choices, goalOf, guide, hintFor, LESSON, NEW_GAME, roundsDone, type Exit, type GameState, type Move } from "../lib/negotiate.ts";
import { learned } from "../lib/progress.ts";
import { prefersStill } from "../lib/prefersStill.ts";
import type { Voice } from "../lib/sarvam.ts";
import { LOCAL_FARE, MAX_REPLIES, OPENING_FARE, OPENING_LINE, PHRASES, type Line, type Phrase, type Scene } from "../lib/scene.ts";
import { isScript, type Script } from "../lib/scripts.ts";
import { useHelp } from "../lib/useHelp.ts";
import { useLesson, type Result } from "../lib/useLesson.ts";
import { useMic } from "../lib/useMic.ts";
import { loadClip, useVoice } from "../lib/useVoice.ts";
import type { TurnResult } from "./api/turn/route.ts";

const HIDE_ENGLISH = "hide-english";
const LANGUAGE = "swalpa:language:v1";
const SCRIPT = "swalpa:script:v1";
const OPENING: Message[] = [{ from: "them", scene: "auto", line: OPENING_LINE, fare: null }];
const PUSH_IN_MS = 450;

type Screen = "home" | "pushing-in" | "talk" | "ending" | "coffee" | "words";
type View = "menu" | MenuView | "review";
const POSES = ["listen", "quote", "laugh"] as const;
type Pose = (typeof POSES)[number];

const TITLES: Record<View, TextId> = {
  menu: "menu",
  original: "original",
  phrases: "phrases",
  chat: "conversation",
  help: "help",
  language: "language",
  choices: "say-something-else",
  review: "review",
};

export default function Page() {
  const [screen, setScreen] = useState<Screen>("home");
  /** Who you're walking up to. */
  const [toward, setToward] = useState<Scene>("auto");
  const [game, setGame] = useState<GameState>(NEW_GAME);
  const [exit, setExit] = useState<Exit | null>(null);
  const [messages, setMessages] = useState<Message[]>(OPENING);
  const [pose, setPose] = useState<Pose>("listen");
  /** Picked from the menu. It only changes the line to say. */
  const [chosen, setChosen] = useState<Phrase | null>(null);
  const [coffeeLine, setCoffeeLine] = useState<Line | null>(null);
  const [showEnglish, setShowEnglish] = useState(true);
  const [language, setLanguage] = useState<Language>("en");
  /** Null until they pick, so it starts in letters their language uses. */
  const [picked, setPicked] = useState<Script | null>(null);
  const script = picked ?? LANGUAGES[language].script;
  const [view, setView] = useState<View>("menu");
  const t = (...what: Parameters<typeof text>) => explain(text(...what), language);
  const progress = useProgress();
  const sheet = useRef<HTMLDialogElement>(null);
  const voice = useVoice();
  const lesson = useLesson(voice, "driver", leaveManju);
  const mic = useMic<TurnResult>({
    url: "/api/turn",
    fields: { state: JSON.stringify(game), language },
    onStart: lesson.hush,
    onAnswer,
  });

  useEffect(() => {
    // Have his first line and his faces ready, so they show the moment you walk up.
    loadClip(OPENING_LINE.kannada, "driver").catch(() => {});
    for (const name of [...POSES, "ride", "depart", "coffee"]) new Image().src = art(name);
    if (localStorage.getItem(HIDE_ENGLISH)) setShowEnglish(false);
    const savedLanguage = localStorage.getItem(LANGUAGE);
    if (isLanguage(savedLanguage)) setLanguage(savedLanguage);
    const savedScript = localStorage.getItem(SCRIPT);
    if (isScript(savedScript)) setPicked(savedScript);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    if (screen !== "pushing-in") return;
    const timer = setTimeout(() => {
      setScreen(toward === "auto" ? "talk" : "coffee");
      if (toward === "auto") void lesson.begin({ line: OPENING_LINE, demo: demoOf(guide(NEW_GAME)) });
    }, prefersStill() ? 0 : PUSH_IN_MS);
    return () => clearTimeout(timer);
  }, [screen]);

  const scene: Scene = messages.at(-1)!.scene;
  const { speaker, voice: who } = WHO[scene];
  const last = messages.findLast((message) => message.from === "them")!.line;
  const lineFor = (state: GameState) => (chosen && state.repliesLeft > 1 ? chosen : guide(state));
  const next = lineFor(game);
  const hint = hintFor(next);
  const { help, more, reset: resetHelp } = useHelp(next.intent, helpFor(progress, hint));

  function toggleEnglish() {
    if (showEnglish) localStorage.setItem(HIDE_ENGLISH, "yes");
    else localStorage.removeItem(HIDE_ENGLISH);
    setShowEnglish(!showEnglish);
  }

  function pickLanguage(next: Language) {
    localStorage.setItem(LANGUAGE, next);
    setLanguage(next);
    sheet.current?.close();
  }

  function pickScript(next: Script) {
    localStorage.setItem(SCRIPT, next);
    setPicked(next);
  }

  function leaveManju() {
    sheet.current?.close();
    lesson.hush();
    visit(null);
    setScreen("ending");
  }

  /** From a list. Tap a line again to stop it. */
  function play(line: Line, voiceOf: Voice) {
    if (voice.now?.text === line.kannada) voice.stop();
    else void voice.say(line.kannada, voiceOf);
  }

  function open(next: View) {
    setView(next);
    if (!sheet.current?.open) sheet.current?.showModal();
  }

  function reset(to: Screen) {
    sheet.current?.close();
    lesson.hush();
    visit(null);
    mic.reset();
    setGame(NEW_GAME);
    setExit(null);
    setMessages(OPENING);
    setChosen(null);
    resetHelp();
    setCoffeeLine(null);
    setPose("listen");
    setScreen(to);
  }

  const atTheStall: Message = { from: "them", scene: "coffee", line: ORDERS.coffee.says, fare: null };

  /** After a ride, so the review still has it. */
  function getCoffee() {
    lesson.hush();
    visit("coffee");
    setMessages((all) => [...all, atTheStall]);
    setScreen("coffee");
  }

  /** From the street or the notebook. */
  function go(to: Scene, justRead?: string[]) {
    reset("pushing-in");
    setToward(to);
    visit(to, justRead);
    voice.unlock();
    if (to === "coffee") setMessages([atTheStall]);
  }

  const openTab = (tab: Tab) => reset(tab === "words" ? "words" : "home");
  // With Manju today or on any earlier day, so let them try the sugar line from memory.
  const said = learned(progress).filter(({ level }) => level !== "heard").map(({ word }) => word);
  const knowsPhrase = game.used.includes("ask_reduce") || REUSED.every((word) => said.includes(word));

  /** Their line, to be heard out loud if it's new to them. */
  const demoOf = (phrase: Phrase) => (helpFor(latest(), hintFor(phrase)) === 2 ? phrase : undefined);

  function onAnswer(result: TurnResult) {
    if (!result.heard) return;
    const { spoken, inKannada, feedback, driver, state, move } = result;
    const heard = { ...result.heard, kannada: spoken || result.heard.kannada };
    const isRight = state.status === "deal" || state.fare !== game.fare;
    const isOver = state.status !== "playing";
    if (state.status === "deal") finish("auto");
    if (isRight) say(`${result.heard.kannada} ${heard.roman}`, result.isGuess);
    const title = text(!isRight ? missed(result) : feedback.kind === "better" ? "understood" : "correct");
    // Asked again after English, the question is still the same one.
    const asksAgain = move === "not_kannada";
    const teaches = guide(state);
    setMessages((all) => [
      ...all,
      {
        from: "you",
        scene: "auto",
        // English said back in English isn't worth showing twice.
        line: inKannada ? heard : { ...heard, meaning: {} },
        feedback,
        reason: title,
      },
      ...(asksAgain ? [] : [{ from: "them", scene: "auto", line: driver, fare: state.fare } as const]),
    ]);
    // He laughs at a low offer, never at a mistake.
    setPose(move === "lowball" ? "laugh" : asksAgain || move === "ask_destination" ? "listen" : "quote");
    setGame(state);
    setExit(result.exit);
    if (isRight) setChosen(null);
    // Another go comes with more help, unless it's now a different line.
    if (!isRight && lineFor(state).intent === next.intent) more();
    const how: Result = {
      kind: !isRight ? "wrong" : feedback.kind === "better" ? "better" : "correct",
      text: isRight ? gained(game, state) : title,
      tag: isRight && game.fare !== null && state.status === "playing" ? `₹${game.fare} → ₹${state.fare}` : undefined,
      said: isRight ? undefined : heard,
      line: feedback.kind === "better" && isRight ? feedback.line : undefined,
    };
    if (asksAgain) return lesson.again(how);
    const isNext = isRight && !isOver && teaches.intent !== guide(game).intent;
    void lesson.begin({ line: driver, demo: isNext ? demoOf(teaches) : undefined, isLast: isOver }, how);
  }

  const playback = { speaking: voice.now?.text ?? null, play };
  // His face goes with what he just said, and he listens while you speak.
  const face = mic.state === "idle" ? pose : "listen";
  const isLastChance = game.fare !== null && game.repliesLeft === 1;
  const status = isLastChance
    ? t("last-chance", { fare: `₹${game.fare}` })
    : game.repliesLeft <= 2
      ? t(game.repliesLeft === 1 ? "reply-left" : "replies-left", { count: game.repliesLeft })
      : undefined;
  // Null while they're working it out. At the coffee stall your own phrases would give the answer away.
  const isRide = scene === "auto";
  const names: MenuView[] = [
    ...(isRide && game.fare !== null && !lesson.round?.isLast ? ["choices" as const] : []),
    "original",
    ...(isRide ? ["phrases" as const] : []),
    "chat",
    "language",
    "help",
  ];
  const menuViews = names.map((name): [MenuView, string] => [name, t(TITLES[name])]);
  const isTalking = screen === "talk" || screen === "coffee";
  const copyLine = !isRide ? coffeeLine : help === 2 ? next : null;

  return (
    <LanguageContext value={language}>
    <ScriptContext value={script}>
    <main className={`stage ${screen}`}>
      <h1 className="sr-only">{t("app")}</h1>
      {(screen === "home" || screen === "pushing-in") && <Explore toward={toward} onGo={go} onTab={openTab} language={LANGUAGES[language].name} onLanguage={() => open("language")} />}
      {screen === "words" && <Notebook voice={voice} onTab={openTab} onGo={go} />}
      {screen === "talk" && (
        <Conversation
          {...WHO.auto}
          portrait={POSES.map((name) => (
            <img key={name} src={art(name)} alt="" className={name === face ? "shown" : ""} />
          ))}
          lesson={lesson}
          voice={voice}
          done={roundsDone(game)}
          total={LESSON.length}
          isFirst={game.fare === null && progress.every(({ kind }) => kind === "heard")}
          mic={mic}
          onBack={() => reset("home")}
          onMenu={() => open("menu")}
        >
          {lesson.round?.isLast ? (
            <Action icon={ARROW} onClick={leaveManju}>{t("continue")}</Action>
          ) : (
            <YourTurn
              status={status}
              mic={mic}
              line={next}
              goal={goalOf(next.intent, game.fare)}
              hint={hint}
              help={help}
              onHelp={more}
              voice={voice}
              showEnglish={showEnglish}
              isFirst={game.repliesLeft === MAX_REPLIES}
            />
          )}
        </Conversation>
      )}
      {screen === "ending" && (
        <Ending game={game} exit={exit} onAgain={() => go("auto")} onCoffee={getCoffee} onReview={() => open("review")} onWords={() => openTab("words")} />
      )}
      {screen === "coffee" && (
        <Coffee
          knowsPhrase={knowsPhrase}
          showEnglish={showEnglish}
          voice={voice}
          onMessages={(more) => setMessages((all) => [...all, ...more])}
          onLine={setCoffeeLine}
          onBack={() => reset("home")}
          onMenu={() => open("menu")}
          onReview={() => open("review")}
          onWords={() => openTab("words")}
        />
      )}

      <Sheet
        title={t(TITLES[view])}
        sheet={sheet}
        onBack={isTalking && menuViews.some(([name]) => name === view) ? () => setView("menu") : undefined}
        onClose={() => {
          // Picking a line there plays it.
          if (view !== "choices") voice.stop();
          // Closed views are taken away, so nothing in them counts as seen later.
          setView("menu");
        }}
      >
        {view === "menu" && (
          <Menu
            views={menuViews}
            onOpen={setView}
          />
        )}
        {view === "language" && (
          <Languages onPick={pickLanguage} onPickScript={pickScript} showEnglish={showEnglish} onToggleEnglish={toggleEnglish} />
        )}
        {view === "original" && (
          <>
            <Original title={t("speaker-said", { speaker: t(speaker) })} line={last} voice={who} {...playback} />
            {copyLine && <Original title={t("you-could-say")} line={copyLine} voice="tutor" {...playback} />}
          </>
        )}
        {view === "phrases" && (
          <PhraseList phrases={PHRASES} used={game.used} showEnglish={showEnglish} {...playback} />
        )}
        {view === "chat" && (
          <Chat messages={messages.filter((m) => m.scene === scene)} showEnglish={showEnglish} {...playback} />
        )}
        {view === "help" && <HowTo scene={scene} repliesLeft={game.repliesLeft} isHidden={!copyLine} />}
        {view === "choices" && (
          <ul className="menu">
            {choices(game).map(({ label, phrase }) => (
              <li key={phrase.intent}>
                <button
                  onClick={() => {
                    setChosen(phrase);
                    sheet.current?.close();
                    lesson.hush();
                    if (demoOf(phrase)) void voice.say(phrase.kannada, "tutor");
                  }}
                >
                  {explain(label, language)}
                </button>
              </li>
            ))}
            <li className="fine">{t("looking-is-free")}</li>
          </ul>
        )}
        {view === "review" && (
          <Review game={game} messages={messages} showEnglish={showEnglish} onAgain={() => go("auto")} {...playback} />
        )}
      </Sheet>
    </main>
    </ScriptContext>
    </LanguageContext>
  );
}

/** Why the round isn't over yet. */
function missed({ move, inKannada }: Extract<TurnResult, { move: Move }>): TextId {
  if (!inKannada) return "not-kannada";
  if (move === "ask_destination") return "needs-destination";
  if (move === "repeat") return "already-tried";
  if (move === "lowball") return "too-low";
  if (move === "last_price") return "last-price";
  if (move === "leave") return "leaving";
  return "price-same";
}

function gained(before: GameState, after: GameState): Meaning {
  const fare = `₹${after.fare}`;
  if (after.status === "deal") return text("agreed", { fare });
  if (before.fare === null) return text("knows-destination");
  return text("price-down", { before: `₹${before.fare}`, fare });
}

function HowTo({ scene, repliesLeft, isHidden }: { scene: Scene; repliesLeft: number; /** They're working their line out. */ isHidden: boolean }) {
  const t = useText();
  return (
    <ul className="help">
      <li>{t("help-words")}</li>
      <li>{isHidden ? t("help-hint") : t("help-speak", { hear: t("hear-it"), speak: t("tap-to-speak"), finish: t("tap-to-finish") })}</li>
      {scene === "auto" ? (
        <>
          <li>{t("help-aim", { fare: `₹${LOCAL_FARE}` })}</li>
          <li>{t("help-replies", { total: MAX_REPLIES, count: repliesLeft })}</li>
        </>
      ) : (
        <li>{t("help-stall")}</li>
      )}
      <li>{t("help-privacy")}</li>
    </ul>
  );
}

/** What this street scene is about, and the one thing to do next. */
function Card({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="clay card">
      <h2>{title}</h2>
      {note && <p>{note}</p>}
      {children}
    </section>
  );
}

function Ending({ game, exit, onAgain, onCoffee, onReview, onWords }: {
  game: GameState;
  exit: Exit | null;
  onAgain: () => void;
  onCoffee: () => void;
  onReview: () => void;
  onWords: () => void;
}) {
  const t = useText();
  const [skip, setSkip] = useState(false);
  const [arrived, setArrived] = useState(false);
  const fare = game.status === "deal" ? game.fare : null;
  const saved = OPENING_FARE - (fare ?? OPENING_FARE);
  const review = (
    <p className="links">
      <button className="link" onClick={onWords}>{t("my-words")}</button>
      <button className="link" onClick={onReview}>{t("review")}</button>
    </p>
  );

  return (
    <>
      <World>
        {fare === null && <Biscuit />}
        <DrivingAuto
          name={fare === null ? "depart" : "ride"}
          leaves={fare === null}
          skip={skip}
          onArrive={() => setArrived(true)}
        />
      </World>
      <header className="hud middle">
        <p className="clay pill" role="status">
          {fare === null ? t("drove-off") : <><Icon path={CHECK} /> {t("deal-at", { fare: `₹${fare}` })}</>}
        </p>
      </header>

      {fare === null ? (
        <Card
          title={t(exit === "bluff" ? "bluff" : "out-of-replies")}
          note={t(exit === "bluff" ? "bluff-why" : "out-of-replies-why")}
        >
          <Action icon={ARROW} onClick={onAgain}>{t("try-again")}</Action>
          {review}
        </Card>
      ) : arrived ? (
        <Card
          title={saved > 0 ? t("you-saved", { fare: `₹${saved}` }) : t("you-paid", { fare: `₹${fare}` })}
          note={saved > 0 ? undefined : t("next-time")}
        >
          <Action icon={ARROW} onClick={onCoffee}>{t("get-a-coffee")}</Action>
          {review}
        </Card>
      ) : (
        <button className="clay pill skip" onClick={() => setSkip(true)}>{t("skip")}</button>
      )}
    </>
  );
}
