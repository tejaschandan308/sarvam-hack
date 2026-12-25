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
import { LanguageContext } from "../components/useExplain.ts";
import layout from "../docs/clay/layout.json";
import { ORDERS } from "../lib/coffee.ts";
import { isLanguage, LANGUAGES, type Language } from "../lib/explain.ts";
import { say, useProgress, visit } from "../lib/learning.ts";
import { choices, guide, LESSON, NEW_GAME, roundsDone, type Exit, type GameState, type Move } from "../lib/negotiate.ts";
import { learned } from "../lib/progress.ts";
import { prefersStill } from "../lib/prefersStill.ts";
import type { Voice } from "../lib/sarvam.ts";
import { LOCAL_FARE, MAX_REPLIES, OPENING_FARE, OPENING_LINE, PHRASES, type Line, type Scene } from "../lib/scene.ts";
import { useLesson, type Round } from "../lib/useLesson.ts";
import { useMic } from "../lib/useMic.ts";
import { loadClip, useVoice } from "../lib/useVoice.ts";
import { wordsFor } from "../lib/words.ts";
import type { TurnResult } from "./api/turn/route.ts";

const HIDE_ENGLISH = "hide-english";
const LANGUAGE = "swalpa:language:v1";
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

const TITLES: Record<View, string> = {
  menu: "Menu",
  original: "See the original",
  phrases: "Phrases",
  chat: "Conversation",
  help: "Help",
  language: "Explain Kannada in",
  choices: "Say something else",
  review: "Review",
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
  const [view, setView] = useState<View>("menu");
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
    const picked = localStorage.getItem(LANGUAGE);
    if (isLanguage(picked)) setLanguage(picked);
  }, []);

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
    const { heard, inKannada, feedback, driver, state, move } = result;
    const isRight = state.status === "deal" || state.fare !== game.fare;
    const isOver = state.status !== "playing";
    if (isRight) say(`${heard.kannada} ${heard.roman}`, result.isGuess);
    const title = isRight ? (feedback.kind === "better" ? "He understood you" : "Correct!") : missed(result);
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
        reason: `${title}.`,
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
      said: heard.roman,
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
    ? `Last chance to accept ₹${game.fare}`
    : game.repliesLeft <= 2
      ? `Your turn · ${game.repliesLeft} ${game.repliesLeft === 1 ? "reply" : "replies"} left`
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
  const menuViews = names.map((name): [MenuView, string] => [name, TITLES[name]]);
  const isTalking = screen === "talk" || screen === "coffee";
  const copyLine = isRide ? next : coffeeLine;

  return (
    <LanguageContext value={language}>
    <main className={`stage ${screen}`}>
      <h1 className="sr-only">Swalpa: get around Bengaluru in Kannada</h1>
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
        title={TITLES[view]}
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
          <Languages onPick={pickLanguage} showEnglish={showEnglish} onToggleEnglish={toggleEnglish} />
        )}
        {view === "original" && (
          <>
            <Original title={`${speaker} said`} line={last} voice={who} {...playback} />
            {copyLine && <Original title="You could say" line={copyLine} voice="tutor" {...playback} />}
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
                  {label}
                </button>
              </li>
            ))}
            <li className="fine">Looking here doesn't use up a reply.</li>
          </ul>
        )}
        {view === "review" && (
          <Review game={game} messages={messages} showEnglish={showEnglish} onAgain={() => start()} {...playback} />
        )}
      </Sheet>
    </main>
    </LanguageContext>
  );
}

/** Why the round isn't over yet. */
function missed({ move, inKannada }: Extract<TurnResult, { move: Move }>): string {
  if (!inKannada) return "That wasn't Kannada";
  if (move === "ask_destination") return "He needs to know where you're going";
  if (move === "repeat") return "You've already tried that one";
  if (move === "lowball") return "That's too low for him";
  if (move === "last_price") return "This is his last price";
  if (move === "leave") return "He's leaving";
  return "That didn't change the price";
}

function gained(before: GameState, after: GameState): string {
  if (after.status === "deal") return `You agreed on ₹${after.fare}.`;
  if (before.fare === null) return "He knows where to go. Now listen for his price.";
  return `The price came down from ₹${before.fare} to ₹${after.fare}.`;
}

function Help({ scene, repliesLeft }: { scene: Scene; repliesLeft: number }) {
  return (
    <ul className="help">
      <li>Tap any dotted word to see what it means.</li>
      <li>Tap <b>Hear it</b> to learn your line. Then tap <b>Tap to speak</b>, say it, and tap <b>Tap to finish</b>.</li>
      {scene === "auto" ? (
        <>
          <li>Aim to pay ₹{LOCAL_FARE}. Each reason to come down works once, so keep trying new ones.</li>
          <li>You get {MAX_REPLIES} replies in a ride, and you have {repliesLeft} left. Listening and looking around don't use any.</li>
        </>
      ) : (
        <li>Any natural way of saying it works. Try as often as you like.</li>
      )}
      <li>Sarvam AI processes your voice to understand it.</li>
    </ul>
  );
}

function Home({ onStart, onCoffee, onTab, language, onLanguage }: {
  onStart: () => void;
  onCoffee: () => void;
  onTab: (tab: Tab) => void;
  /** What meanings are shown in. */
  language: string;
  onLanguage: () => void;
}) {
  return (
    <>
      <World>
        <i className="ring" />
        <Sprite name="meet" spot={MEET} />
        <button className="pin" style={at(PIN)} onClick={onStart} aria-label="Meet Manju, the auto driver">
          <svg viewBox="0 0 94 122" aria-hidden="true">
            <path d="M47 120C40 103 4 82 4 46a43 43 0 0 1 86 0c0 36-36 57-43 74z" />
            <path className="mark" d="M47 25v26M47 68v1" />
          </svg>
        </button>
        <button className="clay pill stall-sign" style={at(STALL)} onClick={onCoffee} aria-label="Go to Darshini, the coffee stall">
          <img src="/art/learning/coffee.webp" alt="" /> Darshini
        </button>
      </World>
      <header className="hud street">
        <p className="clay pill"><i className="sun" aria-hidden="true" /> Day 1 · Koramangala</p>
        <button className="clay pill language" onClick={onLanguage} aria-label={`Explain Kannada in ${language}. Change`}>
          {language} <Icon path="M7 10l5 5 5-5" />
        </button>
      </header>
      <Card title="Get an auto to Koramangala">
        <Action icon={ARROW} onClick={onStart}>Meet Manju</Action>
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
  const [skip, setSkip] = useState(false);
  const [arrived, setArrived] = useState(false);
  const fare = game.status === "deal" ? game.fare : null;
  const saved = OPENING_FARE - (fare ?? OPENING_FARE);
  const review = (
    <p className="links">
      <button className="link" onClick={onWords}>My words</button>
      <button className="link" onClick={onReview}>Review</button>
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
          {fare === null ? "He drove off" : <><Icon path={CHECK} /> Deal at ₹{fare}</>}
        </p>
      </header>

      {fare === null ? (
        <Card
          title={exit === "bluff" ? "He called your bluff" : "Out of replies"}
          note={
            exit === "bluff"
              ? "Saying you'll find another auto only works once."
              : "Agree on a price before your replies run out."
          }
        >
          <Action icon={ARROW} onClick={onAgain}>Try again</Action>
          {review}
        </Card>
      ) : arrived ? (
        <Card
          title={saved > 0 ? `You saved ₹${saved}` : `You paid ₹${fare}`}
          note={saved > 0 ? undefined : "Next time, ask him to come down a little."}
        >
          <Action icon={ARROW} onClick={onCoffee}>Get a coffee</Action>
          {review}
        </Card>
      ) : (
        <button className="clay pill skip" onClick={() => setSkip(true)}>Skip</button>
      )}
    </>
  );
}
