"use client";

import { useState } from "react";
import { HoldToTalk } from "../../components/HoldToTalk.tsx";
import { matchPhrase } from "../../lib/match.ts";
import { PHRASES } from "../../lib/scene.ts";
import { explain, text } from "../../lib/explain.ts";
import type { Emotion } from "../../lib/sarvam.ts";
import type { ListenResult } from "../api/listen/route.ts";
import styles from "./test.module.css";

type Heard = { transcript: string; ms: number; readyMs: number };

const SAMPLE = "ಅಯ್ಯೋ, ಅದು ಆಗಲ್ಲ ಸಾರ್.";
const FEELINGS: Emotion[] = ["angry", "happy", "confused", "sigh", "laugh"];

/** A bench for the voice pipeline, not part of the game. */
export default function TestPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [replies, setReplies] = useState<Heard[]>([]);
  const [feeling, setFeeling] = useState<Emotion>("angry");
  const [voiceMs, setVoiceMs] = useState<{ total: number; voice: number } | null>(null);

  async function onReply(audio: Blob, readyMs: number) {
    setBusy(true);
    setError("");
    const form = new FormData();
    form.set("audio", audio);
    try {
      const response = await fetch("/api/listen", { method: "POST", body: form });
      const result: ListenResult = await response.json();
      if ("error" in result) setError(explain(text(result.error), "en"));
      else setReplies((all) => [{ ...result, readyMs }, ...all]);
    } catch {
      setError("No connection. Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function onReact() {
    setBusy(true);
    setError("");
    // Started inside the tap, because iPhones only let a tap start sound.
    const player = new Audio("/audio/filler.mp3");
    player.play().catch(() => {});
    const startedAt = performance.now();
    try {
      const response = await fetch("/api/react", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reaction: SAMPLE, emotionTag: feeling }),
      });
      if (!response.ok) return setError(explain(text((await response.json()).error), "en"));
      const url = URL.createObjectURL(await response.blob());
      setVoiceMs({ total: Math.round(performance.now() - startedAt), voice: Number(response.headers.get("X-Ms")) });
      player.onended = () => URL.revokeObjectURL(url);
      player.src = url;
      await player.play();
    } catch {
      setError("That didn't play. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={styles.page}>
      <h1>Voice test</h1>
      <p>Say “Meter haaki” a few times, then anything else. Every try stays in the list.</p>
      <HoldToTalk busy={busy} onReply={onReply} />
      {error && <p className={styles.error} role="alert">{error}</p>}
      <ol className={styles.replies} aria-live="polite">
        {replies.map((reply, i) => {
          const match = matchPhrase(reply.transcript, PHRASES);
          return (
            <li key={replies.length - i}>
              <p className={styles.transcript}>{reply.transcript ? `“${reply.transcript}”` : "Heard nothing"}</p>
              {match && <p className={styles.match}>Counts as “{match.roman}”</p>}
              <p className={styles.timing}>Mic ready in {reply.readyMs} ms, transcript in {reply.ms} ms</p>
            </li>
          );
        })}
      </ol>
      <section className={styles.voice}>
        <h2>Driver's live voice</h2>
        <p>“Ayyo, adu aagalla saar.” Oh no, that won't work, sir.</p>
        <label>
          Mood{" "}
          <select value={feeling} onChange={(event) => setFeeling(event.target.value as Emotion)}>
            {FEELINGS.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <button type="button" disabled={busy} onClick={onReact}>Play</button>
        {voiceMs && (
          <p className={styles.timing}>Ready in {voiceMs.total} ms, of which Sarvam took {voiceMs.voice} ms</p>
        )}
      </section>
    </main>
  );
}
