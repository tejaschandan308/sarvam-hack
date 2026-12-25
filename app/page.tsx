"use client";

import { useEffect, useRef, useState } from "react";
import { Meter } from "../components/Meter.tsx";
import { Street } from "../components/Street.tsx";
import { NEW_GAME, stars, type GameState } from "../lib/negotiate.ts";
import { record, type Recording } from "../lib/recorder.ts";
import {
  LOCAL_FARE,
  MAX_REPLIES,
  OPENING_FARE,
  OPENING_LINE,
  PHRASES,
  fareText,
  type Intent,
  type Line,
} from "../lib/scene.ts";
import { loadClip, useVoice } from "../lib/useVoice.ts";
import type { TurnResult } from "./api/turn/route.ts";

type Said = Line & { intent: Intent; inKannada: boolean };
type MicState = "idle" | "starting" | "recording" | "thinking";

const HIDE_ENGLISH = "hide-english";

const VERDICTS = {
  3: "You bargain like a local.",
  2: "Decent. A local would push a bit more.",
  1: "He's telling his friends about you.",
};

export default function Page() {
  const [started, setStarted] = useState(false);
  const [game, setGame] = useState<GameState>(NEW_GAME);
  const [driver, setDriver] = useState<Line>(OPENING_LINE);
  const [said, setSaid] = useState<Said[]>([]);
  const [mic, setMic] = useState<MicState>("idle");
  const [showEnglish, setShowEnglish] = useState(true);
  const [notice, setNotice] = useState("");
  const recording = useRef<Recording | null>(null);
  const voice = useVoice();

  useEffect(() => {
    // Have his first line ready, so it plays the moment you flag him down.
    loadClip(OPENING_LINE.kannada, "driver").catch(() => {});
    if (localStorage.getItem(HIDE_ENGLISH)) setShowEnglish(false);
    return () => recording.current?.stop();
  }, []);

  function toggleEnglish() {
    if (showEnglish) localStorage.setItem(HIDE_ENGLISH, "yes");
    else localStorage.removeItem(HIDE_ENGLISH);
    setShowEnglish(!showEnglish);
  }

  async function play(line: Line, who: "driver" | "tutor") {
    const played = await voice.say(line.kannada, who);
    if (!played) setNotice("The sound didn't play. You can still read the line and reply.");
  }

  function start() {
    setStarted(true);
    setGame(NEW_GAME);
    setDriver(OPENING_LINE);
    setSaid([]);
    setNotice("");
    play(OPENING_LINE, "driver");
  }

  async function onMic() {
    if (mic === "recording") return recording.current?.stop();
    if (mic !== "idle") return;
    voice.stop();
    setNotice("");
    setMic("starting");
    try {
      recording.current = await record();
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
    setMic("recording");
    const audio = await recording.current.done;
    recording.current = null;
    if (!audio) {
      setMic("idle");
      setNotice("That was too quick. Tap, say your line, then tap again.");
      return;
    }
    setMic("thinking");
    await sendReply(audio);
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
    const { heard } = result;
    setSaid((all) => [...all, heard]);
    setGame(result.state);
    setDriver(result.driver);
    play(result.driver, "driver");
  }

  const fare = game.fare === null ? null : fareText(game.fare);
  const last = said.at(-1);
  const over = game.status !== "playing";
  const micLabel = {
    idle: "Tap and speak",
    starting: "One second",
    recording: "Listening. Tap when you're done",
    thinking: "He's thinking",
  }[mic];

  return (
    <main className="game">
      <section className="scene">
        <Street status={game.status} talking={voice.speaking === "driver"} />
        {started && (
          <>
            <Meter fare={game.fare} />
            <div className="bubble" aria-live="polite">
              <p className="bubble-roman"><WithFare text={driver.roman} fare={fare?.roman} /></p>
              <p className="bubble-kannada" lang="kn"><WithFare text={driver.kannada} fare={fare?.kannada} /></p>
              {showEnglish && (
                <p className="bubble-english"><WithFare text={driver.english} fare={fare?.english} /></p>
              )}
              <div className="bubble-actions">
                <button onClick={() => play(driver, "driver")}>Hear again</button>
                <button onClick={toggleEnglish} aria-expanded={showEnglish}>
                  {showEnglish ? "Hide English" : "Show English"}
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {!started && (
        <section className="panel intro">
          <h1>He'll say ₹{OPENING_FARE}. Locals pay ₹{LOCAL_FARE}.</h1>
          <p>
            You need an auto to Koramangala. Talk to the driver in Kannada and bring the fare down. Every
            new thing you say in Kannada helps. English gets you nowhere.
          </p>
          <button className="primary" onClick={start}>Flag him down</button>
          <p className="fine">Uses your microphone. Your voice goes to Sarvam AI to be understood.</p>
        </section>
      )}

      {started && !over && (
        <section className="panel">
          <div className="status">
            <p className="you">
              {last ? <>You said <b>{last.roman}</b></> : "Tap a line to hear it, then say it to him."}
            </p>
            <p className="replies">{game.repliesLeft} of {MAX_REPLIES} replies left</p>
          </div>
          <ul className="phrases">
            {PHRASES.map((phrase) => (
              <li key={phrase.intent}>
                <button
                  className={game.used.includes(phrase.intent) ? "phrase used" : "phrase"}
                  onClick={() => play(phrase, "tutor")}
                  disabled={mic === "recording" || mic === "starting"}
                >
                  <span className="phrase-english">
                    {phrase.english}
                    {game.used.includes(phrase.intent) && <em>worked already</em>}
                  </span>
                  <span className="phrase-roman">{phrase.roman}</span>
                  <span className="phrase-kannada" lang="kn">{phrase.kannada}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="talk">
            {notice && <p className="notice" role="status">{notice}</p>}
            <button className={`mic ${mic}`} onClick={onMic} disabled={mic === "thinking" || mic === "starting"}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {mic === "recording" ? (
                  <rect x="6" y="6" width="12" height="12" rx="2" />
                ) : (
                  <path d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-5a3.5 3.5 0 0 0-7 0v5A3.5 3.5 0 0 0 12 15zm6-3.5a6 6 0 0 1-12 0H4a8 8 0 0 0 7 7.9V22h2v-2.6a8 8 0 0 0 7-7.9z" />
                )}
              </svg>
              {micLabel}
            </button>
          </div>
        </section>
      )}

      {over && <Result game={game} said={said} onAgain={start} onHear={(phrase) => play(phrase, "tutor")} />}
    </main>
  );
}

/** Marks the price inside his line, so the words and the number can be matched up. */
function WithFare({ text, fare }: { text: string; fare?: string }) {
  const at = fare ? text.indexOf(fare) : -1;
  if (!fare || at < 0) return text;
  return <>{text.slice(0, at)}<mark>{fare}</mark>{text.slice(at + fare.length)}</>;
}

function Result({ game, said, onAgain, onHear }: {
  game: GameState;
  said: Said[];
  onAgain: () => void;
  onHear: (phrase: Line) => void;
}) {
  const fare = game.status === "deal" ? game.fare : null;
  const rating = fare === null ? 0 : stars(fare);
  const saidIntents = new Set(said.filter((s) => s.inKannada).map((s) => s.intent));
  const missed = PHRASES.filter((phrase) => !saidIntents.has(phrase.intent) && phrase.intent !== "accept");

  return (
    <section className="panel result">
      <p className="stars" role="img" aria-label={`${rating} out of 3 stars`}>
        {[1, 2, 3].map((n) => <span key={n} className={n <= rating ? "lit" : ""}>★</span>)}
      </p>
      <h1>{fare === null ? "He drove off." : `Koramangala for ₹${fare}.`}</h1>
      <p>
        {rating === 0
          ? "No deal this time. Say yes before your replies run out, and don't walk away twice."
          : VERDICTS[rating]}
        {fare !== null && fare < OPENING_FARE && ` You saved ₹${OPENING_FARE - fare}.`}
      </p>
      <button className="primary" onClick={onAgain}>Try another auto</button>

      <h2>What you said</h2>
      <ul className="recap">
        {said.map((line, i) => (
          <li key={i}>
            <b>{line.roman}</b>
            <span>{line.inKannada ? line.english : "Not in Kannada, so it didn't count."}</span>
          </li>
        ))}
      </ul>

      {missed.length > 0 && (
        <>
          <h2>Try these next time</h2>
          <ul className="phrases">
            {missed.map((phrase) => (
              <li key={phrase.intent}>
                <button className="phrase" onClick={() => onHear(phrase)}>
                  <span className="phrase-english">{phrase.english}</span>
                  <span className="phrase-roman">{phrase.roman}</span>
                  <span className="phrase-kannada" lang="kn">{phrase.kannada}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
