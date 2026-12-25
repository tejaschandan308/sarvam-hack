"use client";

import { useEffect, useRef, useState } from "react";
import { FareBoard } from "../components/FareBoard.tsx";
import { MessageView, type Message } from "../components/Message.tsx";
import { MicButton, type MicState } from "../components/MicButton.tsx";
import { PhraseList } from "../components/PhraseList.tsx";
import type { Playback } from "../components/Play.tsx";
import { DRIVER_LINES, NEW_GAME, stars, suggest, type GameState } from "../lib/negotiate.ts";
import { record, type Recording } from "../lib/recorder.ts";
import type { Voice } from "../lib/sarvam.ts";
import { fillFare, LOCAL_FARE, OPENING_FARE, OPENING_LINE, PHRASES, type Line } from "../lib/scene.ts";
import { loadClip, useVoice } from "../lib/useVoice.ts";
import type { TurnResult } from "./api/turn/route.ts";

const HIDE_ENGLISH = "hide-english";
const OPENING: Message[] = [{ from: "driver", line: OPENING_LINE, fare: null }];

export default function Page() {
  const [started, setStarted] = useState(false);
  const [game, setGame] = useState<GameState>(NEW_GAME);
  const [messages, setMessages] = useState<Message[]>(OPENING);
  const [mic, setMic] = useState<MicState>("idle");
  const [recording, setRecording] = useState<Recording | null>(null);
  const [showEnglish, setShowEnglish] = useState(true);
  const [notice, setNotice] = useState("");
  const conversation = useRef<HTMLOListElement>(null);
  const allPhrases = useRef<HTMLDialogElement>(null);
  const voice = useVoice();

  useEffect(() => {
    // Have his first line ready, so it plays the moment you flag him down.
    loadClip(OPENING_LINE.kannada, "driver").catch(() => {});
    if (localStorage.getItem(HIDE_ENGLISH)) setShowEnglish(false);
  }, []);

  useEffect(() => () => recording?.stop(), [recording]);

  useEffect(() => {
    const list = conversation.current;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior = still ? "auto" : "smooth";
    list?.scrollTo({ top: list.scrollHeight, behavior });
    // On short phones the page scrolls instead of the list.
    if (list) window.scrollTo({ top: document.body.scrollHeight, behavior });
  }, [messages, mic, game.status]);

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

  function start() {
    setStarted(true);
    setGame(NEW_GAME);
    setMessages(OPENING);
    setNotice("");
    play(OPENING_LINE, "driver");
  }

  async function onMic() {
    if (mic === "recording") return recording?.stop();
    if (mic !== "idle") return;
    voice.stop();
    setNotice("");
    setMic("starting");
    let current: Recording;
    try {
      current = await record();
    } catch (error) {
      setMic("idle");
      const blocked = error instanceof DOMException && error.name === "NotAllowedError";
      setNotice(
        blocked
          ? "The microphone is blocked. Allow it in your browser settings, then tap again."
          : "No microphone found. Try this on your phone, or plug one in.",
      );
      return;
    }
    setRecording(current);
    setMic("recording");
    const audio = await current.done;
    setRecording(null);
    if (audio) {
      setMic("thinking");
      await sendReply(audio);
    } else {
      setNotice("That was too quick. Tap, say your line, then tap again.");
    }
    setMic("idle");
  }

  async function sendReply(audio: Blob) {
    const form = new FormData();
    form.set("audio", audio);
    form.set("state", JSON.stringify(game));
    let result: TurnResult | { error: string };
    try {
      const response = await fetch("/api/turn", { method: "POST", body: form });
      result = await response.json();
    } catch {
      setNotice("No connection. Check your internet and try again.");
      return;
    }
    if ("error" in result) return setNotice(result.error);
    if (!result.heard) return setNotice("He couldn't hear you. Get closer to the mic and try again.");
    const { heard, inKannada, feedback, driver, state } = result;
    setMessages((all) => [
      ...all,
      { from: "you", line: heard, inKannada, feedback },
      { from: "driver", line: driver, fare: state.fare },
    ]);
    setGame(state);
    // His voice loads on its own; the reply is ready to read now.
    voice.say(driver.kannada, "driver");
  }

  const playback = { speaking: voice.speaking, play };
  if (!started) return <Intro onStart={start} playback={playback} />;

  return (
    <main className="game">
      <header className="top">
        <h1>Auto to Koramangala</h1>
        <button className="link" onClick={toggleEnglish}>{showEnglish ? "Hide English" : "Show English"}</button>
      </header>
      <FareBoard fare={game.fare} repliesLeft={game.repliesLeft} />

      <aside className="side" aria-label="Phrases">
        <h2>Things to say</h2>
        <PhraseList phrases={PHRASES} used={game.used} {...playback} />
      </aside>

      <ol className="conversation" ref={conversation} aria-live="polite">
        {messages.map((message, i) => (
          <MessageView key={i} message={message} showEnglish={showEnglish} {...playback} />
        ))}
        {mic === "thinking" && (
          <li className="message driver waiting" aria-label="He's thinking"><i /><i /><i /></li>
        )}
      </ol>

      {game.status === "playing" ? (
        <section className="dock">
          <div className="next">
            <div className="next-head">
              <h2>You could say</h2>
              <button className="link" onClick={() => allPhrases.current?.showModal()}>All phrases</button>
            </div>
            <PhraseList phrases={suggest(game)} {...playback} />
          </div>
          {notice && <p className="notice" role="status">{notice}</p>}
          <MicButton state={mic} recording={recording} onClick={onMic} />
        </section>
      ) : (
        <Result game={game} messages={messages} onAgain={start} />
      )}

      <dialog
        className="sheet"
        ref={allPhrases}
        aria-label="All phrases"
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      >
        <div className="sheet-body">
          <div className="next-head">
            <h2>All phrases</h2>
            <button className="link" onClick={() => allPhrases.current?.close()}>Close</button>
          </div>
          <PhraseList phrases={PHRASES} used={game.used} {...playback} />
        </div>
      </dialog>
    </main>
  );
}

const EXAMPLE: Message[] = [
  { from: "driver", line: fillFare(DRIVER_LINES.quote, OPENING_FARE), fare: OPENING_FARE },
  {
    from: "you",
    line: PHRASES.find((phrase) => phrase.intent === "too_costly")!,
    inKannada: true,
    feedback: { kind: "correct" },
  },
  { from: "driver", line: fillFare(DRIVER_LINES.drop, 220), fare: 220 },
];

function Intro({ onStart, playback }: { onStart: () => void; playback: Playback }) {
  return (
    <main className="intro">
      <section>
        <h1>He says ₹{OPENING_FARE}. Locals pay ₹{LOCAL_FARE}.</h1>
        <p>
          You need an auto to Koramangala. Bargain with the driver out loud, in Kannada. After each
          reply you'll see if you said it right, and the fare drops as you make your case.
        </p>
        <button className="primary" onClick={onStart}>Start bargaining</button>
        <p className="fine">
          No Kannada needed to start. Uses your microphone, and your voice goes to Sarvam AI to be understood.
        </p>
      </section>
      <section className="example" aria-label="Example">
        <ol>
          {EXAMPLE.map((message, i) => <MessageView key={i} message={message} showEnglish {...playback} />)}
        </ol>
      </section>
    </main>
  );
}

function Result({ game, messages, onAgain }: { game: GameState; messages: Message[]; onAgain: () => void }) {
  const checked = messages.filter((m) => m.from === "you" && m.feedback.kind !== "unchecked");
  const correct = checked.filter((m) => m.from === "you" && m.feedback.kind === "correct").length;
  const fare = game.status === "deal" ? game.fare : null;
  const rating = fare === null ? 0 : stars(fare, correct, checked.length);

  return (
    <section className="dock result">
      <div className="result-head">
        <h2>{fare === null ? "He drove off." : `Deal at ₹${fare}.`}</h2>
        <p className="stars" role="img" aria-label={`${rating} out of 3 stars`}>
          {[1, 2, 3].map((n) => <span key={n} className={n <= rating ? "lit" : ""}>★</span>)}
        </p>
      </div>
      <dl>
        <div><dt>Correct sentences</dt><dd>{correct} of {checked.length}</dd></div>
        <div><dt>Saved</dt><dd>₹{fare === null ? 0 : OPENING_FARE - fare}</dd></div>
      </dl>
      <p>
        {fare === null
          ? "Say yes before your replies run out, and don't walk away twice."
          : rating === 3
            ? "You bargain like a local."
            : `For three stars, get to ₹${LOCAL_FARE + 20} or less with 3 in 4 sentences correct.`}
      </p>
      <button className="primary" onClick={onAgain}>Try another auto</button>
    </section>
  );
}
