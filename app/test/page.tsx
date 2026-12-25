"use client";

import { useState } from "react";
import { HoldToTalk } from "../../components/HoldToTalk.tsx";
import { matchPhrase } from "../../lib/match.ts";
import { PHRASES } from "../../lib/scene.ts";
import type { ListenResult } from "../api/listen/route.ts";
import styles from "./test.module.css";

type Heard = { transcript: string; ms: number; readyMs: number };

/** A bench for the voice pipeline, not part of the game. */
export default function TestPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [replies, setReplies] = useState<Heard[]>([]);

  async function onReply(audio: Blob, readyMs: number) {
    setBusy(true);
    setError("");
    const form = new FormData();
    form.set("audio", audio);
    try {
      const response = await fetch("/api/listen", { method: "POST", body: form });
      const result: ListenResult = await response.json();
      if ("error" in result) setError(result.error);
      else setReplies((all) => [{ ...result, readyMs }, ...all]);
    } catch {
      setError("No connection. Check your internet and try again.");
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
    </main>
  );
}
