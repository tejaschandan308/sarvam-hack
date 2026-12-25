"use client";

import { useEffect, useRef, useState } from "react";
import { BigButton, Hud } from "../components/Hud.tsx";
import { FeedbackView, MessageView, type Message } from "../components/Message.tsx";
import { MicButton, type MicState } from "../components/MicButton.tsx";
import { PhraseList } from "../components/PhraseList.tsx";
import { Icon, Play, type Playback } from "../components/Play.tsx";
import { Sheet } from "../components/Sheet.tsx";
import { art, at, DrivingAuto, Sprite, World } from "../components/World.tsx";
import layout from "../docs/clay/layout.json";
import { NEW_GAME, stars, suggest, type Exit, type GameState } from "../lib/negotiate.ts";
import { record, type Recording } from "../lib/recorder.ts";
import type { Voice } from "../lib/sarvam.ts";
import { LOCAL_FARE, OPENING_FARE, OPENING_LINE, PHRASES, START_MONEY, type Line } from "../lib/scene.ts";
import { prefersStill, useCountTo } from "../lib/useCountTo.ts";
import { loadClip, useVoice } from "../lib/useVoice.ts";
import type { TurnResult } from "./api/turn/route.ts";

const HIDE_ENGLISH = "hide-english";
const OPENING: Message[] = [{ from: "driver", line: OPENING_LINE, fare: null }];
const PUSH_IN_MS = 300;
const LAUGH_MS = 2200;
/** Time to read his last line before he drives. */
const LAST_LINE_MS = 2400;

type Screen = "home" | "pushing-in" | "talk" | "ending";
const POSES = ["listen", "quote", "laugh"] as const;
type Pose = (typeof POSES)[number];

export default function Page() {
  const [screen, setScreen] = useState<Screen>("home");
  const [game, setGame] = useState<GameState>(NEW_GAME);
  const [exit, setExit] = useState<Exit | null>(null);
  const [messages, setMessages] = useState<Message[]>(OPENING);
  const [pose, setPose] = useState<Pose>("listen");
  const [mic, setMic] = useState<MicState>("idle");
  const [recording, setRecording] = useState<Recording | null>(null);
  const [showEnglish, setShowEnglish] = useState(true);
  const [notice, setNotice] = useState("");
  // Goes up with every new ride, so a slow answer from the last one is ignored.
  const ride = useRef(0);
  const phrases = useRef<HTMLDialogElement>(null);
  const chat = useRef<HTMLDialogElement>(null);
  const voice = useVoice();

  useEffect(() => {
    // Have his first line and his faces ready, so they show the moment you walk up.
    loadClip(OPENING_LINE.kannada, "driver").catch(() => {});
    for (const name of [...POSES, "ride", "depart", "waiting"]) new Image().src = art(name);
    if (localStorage.getItem(HIDE_ENGLISH)) setShowEnglish(false);
  }, []);

  useEffect(() => () => recording?.stop(), [recording]);

  useEffect(() => {
    if (screen !== "pushing-in") return;
    const timer = setTimeout(() => setScreen("talk"), prefersStill() ? 0 : PUSH_IN_MS);
    return () => clearTimeout(timer);
  }, [screen]);

  useEffect(() => {
    if (screen !== "talk" || game.status === "playing") return;
    const timer = setTimeout(() => {
      phrases.current?.close();
      chat.current?.close();
      setScreen("ending");
    }, LAST_LINE_MS);
    return () => clearTimeout(timer);
  }, [screen, game.status]);

  useEffect(() => {
    if (pose !== "laugh") return;
    const timer = setTimeout(() => setPose("quote"), LAUGH_MS);
    return () => clearTimeout(timer);
  }, [pose]);

  function toggleEnglish() {
    if (showEnglish) localStorage.setItem(HIDE_ENGLISH, "yes");
    else localStorage.removeItem(HIDE_ENGLISH);
    setShowEnglish(!showEnglish);
  }

  async function play(line: Line, who: Voice) {
    if (mic === "recording" || mic === "starting") return;
    const played = await voice.say(line.kannada, who);
    if (!played) setNotice("The sound didn't play. You can still read the line and reply.");
  }

  function reset(next: Screen) {
    ride.current++;
    voice.stop();
    recording?.stop();
    setMic("idle");
    setGame(NEW_GAME);
    setExit(null);
    setMessages(OPENING);
    setPose("listen");
    setNotice("");
    setScreen(next);
  }

  function start() {
    reset("pushing-in");
    voice.say(OPENING_LINE.kannada, "driver");
  }

  async function onMic() {
    if (mic === "recording") return recording?.stop();
    if (mic !== "idle") return;
    const thisRide = ride.current;
    voice.stop();
    setNotice("");
    setPose("listen");
    setMic("starting");
    let current: Recording;
    try {
      current = await record();
    } catch (error) {
      if (thisRide !== ride.current) return;
      setMic("idle");
      const blocked = error instanceof DOMException && error.name === "NotAllowedError";
      setNotice(
        blocked
          ? "The microphone is blocked. Allow it in your browser settings, then tap again."
          : "No microphone found. Try this on your phone, or plug one in.",
      );
      return;
    }
    if (thisRide !== ride.current) return current.stop();
    setRecording(current);
    setMic("recording");
    const audio = await current.done;
    setRecording(null);
    if (thisRide !== ride.current) return;
    if (audio) {
      setMic("thinking");
      await sendReply(audio, thisRide);
      if (thisRide !== ride.current) return;
    } else {
      setNotice("That was too quick. Tap, say your line, then tap again.");
    }
    setMic("idle");
  }

  async function sendReply(audio: Blob, thisRide: number) {
    const form = new FormData();
    form.set("audio", audio);
    form.set("state", JSON.stringify(game));
    let result: TurnResult | { error: string };
    try {
      const response = await fetch("/api/turn", { method: "POST", body: form });
      // Vercel's own limit on fast tapping replies with a page of its own, not our JSON.
      result =
        response.status === 429 && !response.headers.get("content-type")?.includes("json")
          ? { error: "That was a lot of tries. Wait a few minutes, then go again." }
          : await response.json();
    } catch {
      result = { error: "No connection. Check your internet and try again." };
    }
    if (thisRide !== ride.current) return;
    if ("error" in result) return setNotice(result.error);
    if (!result.heard) return setNotice("He couldn't hear you. Get closer to the mic and try again.");
    const { heard, inKannada, feedback, driver, state, move } = result;
    setMessages((all) => [
      ...all,
      { from: "you", line: heard, inKannada, feedback },
      { from: "driver", line: driver, fare: state.fare },
    ]);
    setGame(state);
    setExit(result.exit);
    // He laughs at a low offer, never at a mistake.
    if (move === "lowball" && feedback.kind === "correct") setPose("laugh");
    else setPose(move === "not_kannada" || move === "ask_destination" ? "listen" : "quote");
    // His voice loads on its own; the reply is ready to read now.
    voice.say(driver.kannada, "driver");
  }

  const playback = { speaking: voice.speaking, play };
  const sheetProps = { showEnglish, onToggleEnglish: toggleEnglish };

  return (
    <main className={`stage ${screen}`}>
      <h1 className="sr-only">Swalpa: get around Bengaluru in Kannada</h1>
      {(screen === "home" || screen === "pushing-in") && <Home onStart={start} />}
      {screen === "talk" && (
        <Talk
          game={game}
          messages={messages}
          pose={pose}
          mic={mic}
          recording={recording}
          notice={notice}
          showEnglish={showEnglish}
          onMic={onMic}
          onBack={() => reset("home")}
          onPhrases={() => phrases.current?.showModal()}
          onChat={() => chat.current?.showModal()}
          {...playback}
        />
      )}
      {screen === "ending" && (
        <Ending
          key={ride.current}
          game={game}
          exit={exit}
          messages={messages}
          onAgain={start}
          onChat={() => chat.current?.showModal()}
        />
      )}

      <Sheet title="Things to say" sheet={phrases} {...sheetProps}>
        <PhraseList phrases={PHRASES} used={game.used} showEnglish={showEnglish} {...playback} />
      </Sheet>
      <Sheet title="Your chat" sheet={chat} {...sheetProps}>
        <ol className="chat">
          {messages.map((message, i) => (
            <MessageView key={i} message={message} showEnglish={showEnglish} {...playback} />
          ))}
        </ol>
      </Sheet>
    </main>
  );
}

function Home({ onStart }: { onStart: () => void }) {
  return (
    <>
      <World>
        <i className="ring" />
        <Sprite name="meet" spot={layout.meet} />
        <button className="pin" style={at(layout.pin)} onClick={onStart} aria-label="Talk to the auto driver">
          <svg viewBox="0 0 94 122" aria-hidden="true">
            <path d="M47 120C40 103 4 82 4 46a43 43 0 0 1 86 0c0 36-36 57-43 74z" />
            <path className="mark" d="M47 25v26M47 68v1" />
          </svg>
        </button>
      </World>
      <Hud money={START_MONEY}>
        <p className="clay pill place">
          <svg viewBox="0 0 40 24" aria-hidden="true">
            <path d="M8 21a12 12 0 0 1 24 0zM20 1v4M7 6l3 3M33 6l-3 3M1 17h4M35 17h4" />
          </svg>
          <span><small>Day 1</small>Koramangala</span>
        </p>
      </Hud>
      <div className="bottom"><BigButton eyebrow="First ride" title="Get an auto" onClick={onStart} /></div>
    </>
  );
}

function Talk({ game, messages, pose, mic, recording, notice, showEnglish, onMic, onBack, onPhrases, onChat, ...playback }: {
  game: GameState;
  messages: Message[];
  pose: Pose;
  mic: MicState;
  recording: Recording | null;
  notice: string;
  showEnglish: boolean;
  onMic: () => void;
  onBack: () => void;
  onPhrases: () => void;
  onChat: () => void;
} & Playback) {
  const fare = useCountTo(game.fare);
  const his = messages.at(-1)!.line;
  const last = messages.at(-2);
  const yours = last?.from === "you" ? last : null;
  // After a miss, the line to try is the one that would have worked.
  const missed = yours?.feedback.kind === "retry" ? yours.feedback : null;
  const next: Line = missed?.line ?? suggest(game)[0];
  const isOver = game.status !== "playing";

  return (
    <>
      <World close />
      <Hud money={START_MONEY}>
        <button className="clay pill back" onClick={onBack} aria-label="Leave Manju and go back to the street">
          <Icon path="M14.5 5.5 8 12l6.5 6.5" /> Manju
        </button>
      </Hud>

      <section className="clay bubble" aria-label="Manju says">
        <div className="bubble-top">
          {fare !== null && <p className="fare">₹{fare}</p>}
          <p className="meta">
            Locals pay ₹{LOCAL_FARE}
            <br />
            {game.repliesLeft} {game.repliesLeft === 1 ? "reply" : "replies"} left
          </p>
          <Play line={his} voice="driver" {...playback} />
        </div>
        <div aria-live="polite">
          <p className="roman">{his.roman}</p>
          <p className="kannada" lang="kn">{his.kannada}</p>
          {showEnglish && <p className="english">{his.english}</p>}
        </div>
      </section>

      <div className="portrait" aria-hidden="true">
        {POSES.map((name) => (
          <img key={name} src={art(name)} alt="" className={name === pose ? "shown" : ""} />
        ))}
      </div>

      <section className="clay reply" aria-label="Your reply">
        <div className="last" role="status">
          {notice ? (
            <p className="notice">{notice}</p>
          ) : yours ? (
            <>
              <p className={`you-said ${yours.feedback.kind}`}>You said “{yours.line.roman}”</p>
              {missed ? (
                <p className="missed">{yours.inKannada ? "That won't move the fare." : "That wasn't Kannada."}</p>
              ) : (
                <FeedbackView feedback={yours.feedback} inKannada={yours.inKannada} {...playback} />
              )}
            </>
          ) : (
            <p className="fine">Your voice goes to Sarvam AI to be understood.</p>
          )}
        </div>
        {isOver ? (
          <p className="over">{game.status === "deal" ? `Deal at ₹${game.fare}!` : "He's leaving."}</p>
        ) : (
          <>
            <div className="try">
              <div>
                <small>{missed ? "Try this" : "You could say"}</small>
                <p className="roman">{next.roman}</p>
                <p className="kannada" lang="kn">{next.kannada}</p>
                {showEnglish && <p className="english">{next.english}</p>}
              </div>
              <Play line={next} voice="tutor" {...playback} />
            </div>
            <div className="controls">
              <button className="side" onClick={onPhrases}>
                <Icon path="M5 7h14M5 12h14M5 17h9" /> Phrases
              </button>
              <MicButton state={mic} recording={recording} onClick={onMic} />
              <button className="side" onClick={onChat}>
                <Icon path="M5 6h14v10h-8l-4 3.5V16H5z" /> Chat
              </button>
            </div>
          </>
        )}
      </section>
    </>
  );
}

function Ending({ game, exit, messages, onAgain, onChat }: {
  game: GameState;
  exit: Exit | null;
  messages: Message[];
  onAgain: () => void;
  onChat: () => void;
}) {
  const [skip, setSkip] = useState(false);
  const [arrived, setArrived] = useState(false);
  const fare = game.status === "deal" ? game.fare : null;
  const checked = messages.filter((m) => m.from === "you" && m.feedback.kind !== "unchecked");
  const correct = checked.filter((m) => m.from === "you" && m.feedback.kind === "correct").length;
  const rating = fare === null ? 0 : stars(fare, correct, checked.length);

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
      <Hud money={START_MONEY - (fare ?? 0)}>
        <h2 className="clay pill" role="status">
          {fare === null ? "He drove off" : <><Icon path="M5 12.5l4.5 4.5L19 7.5" /> Deal at ₹{fare}</>}
        </h2>
      </Hud>

      {fare === null ? (
        <>
          <div className="clay note">
            <p>
              {exit === "bluff"
                ? "Saying you'll find another auto works once. The second time, he believes you."
                : "Agree on a price before your replies run out."}
            </p>
            <button className="link" onClick={onChat}>See your chat</button>
          </div>
          <div className="bottom">
            <BigButton
              eyebrow={exit === "bluff" ? "He called your bluff" : "Out of replies"}
              title="Try again"
              onClick={onAgain}
            />
          </div>
        </>
      ) : arrived ? (
        <div className="bottom">
          <section className="clay result">
            <p className="stars" role="img" aria-label={`${rating} out of 3 stars`}>
              {[1, 2, 3].map((n) => <span key={n} className={n <= rating ? "lit" : ""}>★</span>)}
            </p>
            <p className="saved">You saved ₹{OPENING_FARE - fare}</p>
            <p>{correct} of {checked.length} sentences correct</p>
            {rating < 3 && (
              <p className="fine">For three stars, pay ₹{LOCAL_FARE + 20} or less and get 3 in 4 correct.</p>
            )}
            <button className="link" onClick={onChat}>See your chat</button>
          </section>
          <BigButton eyebrow="You made it" title="Ride again" onClick={onAgain} />
        </div>
      ) : (
        <div className="bottom">
          <button className="clay pill skip" onClick={() => setSkip(true)}>Skip</button>
        </div>
      )}
    </>
  );
}
