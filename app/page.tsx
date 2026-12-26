"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Action, ARROW } from "../components/Action.tsx";
import { Coffee } from "../components/Coffee.tsx";
import { Conversation, YourTurn } from "../components/Conversation.tsx";
import { Languages, Menu, Original, type MenuView } from "../components/Menu.tsx";
import { WHO, type Message } from "../components/Message.tsx";
import { Notebook } from "../components/Notebook.tsx";
import { PhraseList } from "../components/PhraseList.tsx";
import { CHECK, Icon } from "../components/Play.tsx";
import { Chat, Review } from "../components/Review.tsx";
import { Sheet } from "../components/Sheet.tsx";
import { Tabs, type Tab } from "../components/Tabs.tsx";
import { art, at, DrivingAuto, Sprite, World } from "../components/World.tsx";
import { LanguageContext, ScriptContext, useText } from "../components/useExplain.ts";
import layout from "../docs/clay/layout.json";
import { ORDERS } from "../lib/coffee.ts";
import { explain, isLanguage, LANGUAGES, text, type Language, type Meaning, type TextId } from "../lib/explain.ts";
import { say, useProgress, visit } from "../lib/learning.ts";
import { choices, guide, LESSON, NEW_GAME, roundsDone, type Exit, type GameState, type Move } from "../lib/negotiate.ts";
import { learned } from "../lib/progress.ts";
import { prefersStill } from "../lib/prefersStill.ts";
import type { Voice } from "../lib/sarvam.ts";
import { LOCAL_FARE, MAX_REPLIES, OPENING_FARE, OPENING_LINE, PHRASES, type Line, type Scene } from "../lib/scene.ts";
import { isScript, type Script } from "../lib/scripts.ts";
import { useLesson, type Round } from "../lib/useLesson.ts";
import { useMic } from "../lib/useMic.ts";
import { loadClip, useVoice } from "../lib/useVoice.ts";
import { wordsFor } from "../lib/words.ts";
import type { TurnResult } from "./api/turn/route.ts";

const HIDE_ENGLISH = "hide-english";
const LANGUAGE = "swalpa:language:v1";
const SCRIPT = "swalpa:script:v1";
const OPENING: Message[] = [{ from: "them", scene: "auto", line: OPENING_LINE, fare: null }];
/** Further up the road than in layout.json, so the card never covers their feet on a short phone. */
const MEET = { x: 462, y: 1168, width: 588 };
const PIN = { x: 387, y: 630, width: 82 };
/** In front of the coffee stall. */
const STALL = { x: 715, y: 650 };
const PUSH_IN_MS = 300;
/** What the sugar line at the coffee stall borrows from bargaining. */
const HINT_REUSED = ["swalpa", "kadime"];

type Screen = "home" | "pushing-in" | "talk" | "ending" | "coffee" | "words";
type View = "menu" | MenuView | "review";
const POSES = ["listen", "quote", "laugh"] as const;
type Pose = (typeof POSES)[number];
const FIRST_ROUND: Round = { words: wordsFor("destination"), line: OPENING_LINE };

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
  const [game, setGame] = useState<GameState>(NEW_GAME);
  const [exit, setExit] = useState<Exit | null>(null);
  const [messages, setMessages] = useState<Message[]>(OPENING);
  const [pose, setPose] = useState<Pose>("listen");
  /** Picked from the menu. It only changes the line to say. */
  const [chosen, setChosen] = useState<Line | null>(null);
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
  const lesson = useLesson(voice, "driver", () => {
    sheet.current?.close();
    visit(null);
    setScreen("ending");
  });
  const mic = useMic<TurnResult>({
    url: "/api/turn",
    fields: { state: JSON.stringify(game), language },
    onStart: voice.stop,
    onAnswer,
  });

  useEffect(() => {
    // Have his first line and his faces ready, so they show the moment you walk up.
    loadClip(OPENING_LINE.kannada, "driver").catch(() => {});
    for (const name of [...POSES, "ride", "depart", "waiting", "coffee"]) new Image().src = art(name);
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
    const timer = setTimeout(() => setScreen("talk"), prefersStill() ? 0 : PUSH_IN_MS);
    return () => clearTimeout(timer);
  }, [screen]);

  const scene: Scene = messages.at(-1)!.scene;
  const { speaker, voice: who } = WHO[scene];
  const last = messages.findLast((message) => message.from === "them")!.line;
  const next = chosen && game.repliesLeft > 1 ? chosen : guide(game);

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
    voice.stop();
    visit(null);
    mic.reset();
    setGame(NEW_GAME);
    setExit(null);
    setMessages(OPENING);
    setChosen(null);
    setCoffeeLine(null);
    setPose("listen");
    setScreen(to);
  }

  function start(justRead: string[] = []) {
    reset("pushing-in");
    visit("auto", justRead);
    lesson.begin(FIRST_ROUND);
  }

  const atTheStall: Message = { from: "them", scene: "coffee", line: ORDERS.coffee.says, fare: null };

  /** After a ride, so the review still has it. */
  function getCoffee() {
    voice.stop();
    visit("coffee");
    setMessages((all) => [...all, atTheStall]);
    setScreen("coffee");
  }

  /** Straight from the street or the notebook. */
  function go(to: Scene, justRead?: string[]) {
    if (to === "auto") return start(justRead);
    reset("coffee");
    visit("coffee", justRead);
    setMessages([atTheStall]);
  }

  const openTab = (tab: Tab) => reset(tab === "words" ? "words" : "home");
  // With Manju today or on any earlier day, so let them try the sugar line from memory.
  const said = learned(progress).filter(({ level }) => level !== "heard").map(({ word }) => word);
  const knowsPhrase = game.used.includes("ask_reduce") || HINT_REUSED.every((word) => said.includes(word));

  function onAnswer(result: TurnResult) {
    if (!result.heard) return;
    const { spoken, inKannada, feedback, driver, state, move } = result;
    const heard = { ...result.heard, kannada: spoken || result.heard.kannada };
    const isRight = state.status === "deal" || state.fare !== game.fare;
    const isOver = state.status !== "playing";
    if (isRight) say(`${result.heard.kannada} ${heard.roman}`, result.isGuess);
    const title = text(!isRight ? missed(result) : feedback.kind === "better" ? "understood" : "correct");
    // Asked again after English, the question is still the same one.
    const asksAgain = move === "not_kannada";
    const teaches = guide(state).intent;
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
    lesson.finish({
      kind: !isRight ? "wrong" : feedback.kind === "better" ? "better" : "correct",
      title,
      note: isRight ? gained(game, state) : undefined,
      said: heard,
      line: isRight
        ? feedback.kind === "better" ? feedback.line : undefined
        : isOver ? undefined : chosen && state.repliesLeft > 1 ? chosen : guide(state),
      next: asksAgain
        ? null
        : {
            words: isRight && !isOver && teaches !== guide(game).intent ? wordsFor(teaches) : [],
            line: driver,
            isLast: isOver,
          },
    });
  }

  const playback = { speaking: voice.now?.text ?? null, play };
  // His face goes with his line, and he listens to yours.
  const face = lesson.step === "listen" ? pose : "listen";
  const isLastChance = game.fare !== null && game.repliesLeft === 1;
  const status = isLastChance
    ? t("last-chance", { fare: `₹${game.fare}` })
    : game.repliesLeft <= 2
      ? t(game.repliesLeft === 1 ? "reply-left" : "replies-left", { count: game.repliesLeft })
      : undefined;
  // At the coffee stall your own phrases would give the answer away.
  const isRide = scene === "auto";
  const names: MenuView[] = [
    ...(isRide && game.fare !== null && lesson.step === "speak" ? ["choices" as const] : []),
    "original",
    ...(isRide ? ["phrases" as const] : []),
    "chat",
    "language",
    "help",
  ];
  const menuViews = names.map((name): [MenuView, string] => [name, t(TITLES[name])]);
  const isTalking = screen === "talk" || screen === "coffee";
  const copyLine = isRide ? next : coffeeLine;

  return (
    <LanguageContext value={language}>
    <ScriptContext value={script}>
    <main className={`stage ${screen}`}>
      <h1 className="sr-only">{t("app")}</h1>
      {(screen === "home" || screen === "pushing-in") && <Home onStart={() => start()} onCoffee={() => go("coffee")} onTab={openTab} language={LANGUAGES[language].name} onLanguage={() => open("language")} />}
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
          isFirst={game.fare === null}
          busy={mic.state !== "idle"}
          onBack={() => reset("home")}
          onMenu={() => open("menu")}
        >
          <YourTurn
            status={status}
            mic={mic}
            example={next}
            voice={voice}
            showEnglish={showEnglish}
            isFirst={game.repliesLeft === MAX_REPLIES}
          />
        </Conversation>
      )}
      {screen === "ending" && (
        <Ending game={game} exit={exit} onAgain={() => start()} onCoffee={getCoffee} onReview={() => open("review")} onWords={() => openTab("words")} />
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
          if (lesson.step !== "listen") voice.stop();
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
        {view === "help" && <Help scene={scene} repliesLeft={game.repliesLeft} />}
        {view === "choices" && (
          <ul className="menu">
            {choices(game).map(({ label, phrase }) => (
              <li key={phrase.intent}>
                <button
                  onClick={() => {
                    setChosen(phrase);
                    sheet.current?.close();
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
          <Review game={game} messages={messages} showEnglish={showEnglish} onAgain={() => start()} {...playback} />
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

function Help({ scene, repliesLeft }: { scene: Scene; repliesLeft: number }) {
  const t = useText();
  return (
    <ul className="help">
      <li>{t("help-words")}</li>
      <li>{t("help-speak", { hear: t("hear-it"), speak: t("tap-to-speak"), finish: t("tap-to-finish") })}</li>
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

function Home({ onStart, onCoffee, onTab, language, onLanguage }: {
  onStart: () => void;
  onCoffee: () => void;
  onTab: (tab: Tab) => void;
  /** The name of the one they read. */
  language: string;
  onLanguage: () => void;
}) {
  const t = useText();
  return (
    <>
      <World>
        <i className="ring" />
        <Sprite name="meet" spot={MEET} />
        <button className="pin" style={at(PIN)} onClick={onStart} aria-label={t("meet-manju-driver")}>
          <svg viewBox="0 0 94 122" aria-hidden="true">
            <path d="M47 120C40 103 4 82 4 46a43 43 0 0 1 86 0c0 36-36 57-43 74z" />
            <path className="mark" d="M47 25v26M47 68v1" />
          </svg>
        </button>
        <button className="clay pill stall-sign" style={at(STALL)} onClick={onCoffee} aria-label={t("go-to-stall")}>
          <img src="/art/learning/coffee.webp" alt="" /> {t("darshini")}
        </button>
      </World>
      <header className="hud street">
        <p className="clay pill"><i className="sun" aria-hidden="true" /> {t("day")}</p>
        <button className="clay pill language" onClick={onLanguage} aria-label={t("change-language", { language })}>
          {language} <Icon path="M7 10l5 5 5-5" />
        </button>
      </header>
      <Card title={t("ride-goal")}>
        <Action icon={ARROW} onClick={onStart}>{t("meet-manju")}</Action>
      </Card>
      <Tabs on="explore" onOpen={onTab} />
    </>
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
        {fare === null && <Sprite name="waiting" spot={layout.waiting} />}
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
