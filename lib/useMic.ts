"use client";

import { useEffect, useRef, useState } from "react";
import type { MicState } from "../components/MicButton.tsx";
import { record, type Recording } from "./recorder.ts";

/** Records a reply, sends it to a route, and hands back the answer. Problems end up in notice. */
export function useMic<T extends { heard: unknown }>({ url, fields = {}, onStart, onAnswer }: {
  url: string;
  /** Sent along with the recording. */
  fields?: Record<string, string>;
  onStart: () => void;
  onAnswer: (answer: T) => void;
}) {
  const [state, setState] = useState<MicState>("idle");
  const [recording, setRecording] = useState<Recording | null>(null);
  const [notice, setNotice] = useState("");
  // Goes up with every reset, so a slow answer from before it is ignored.
  const session = useRef(0);

  useEffect(() => () => recording?.stop(), [recording]);
  useEffect(() => () => void session.current++, []);

  function reset() {
    session.current++;
    recording?.stop();
    setState("idle");
    setNotice("");
  }

  async function press() {
    if (state === "recording") return recording?.stop();
    if (state !== "idle") return;
    const mine = session.current;
    onStart();
    setNotice("");
    setState("starting");
    let current: Recording;
    try {
      current = await record();
    } catch (error) {
      if (mine !== session.current) return;
      setState("idle");
      const blocked = error instanceof DOMException && error.name === "NotAllowedError";
      setNotice(
        blocked
          ? "The microphone is blocked. Allow it in your browser settings, then tap again."
          : "No microphone found. Try this on your phone, or plug one in.",
      );
      return;
    }
    if (mine !== session.current) return current.stop();
    setRecording(current);
    setState("recording");
    const audio = await current.done;
    setRecording(null);
    if (mine !== session.current) return;
    if (audio) {
      setState("thinking");
      const answer = await send(audio);
      if (mine !== session.current) return;
      if ("error" in answer) setNotice(answer.error);
      else if (!answer.heard) setNotice("He couldn't hear you. Get closer to the mic and try again.");
      else onAnswer(answer);
    } else {
      setNotice("That was too quick. Tap, say your line, then tap again.");
    }
    setState("idle");
  }

  async function send(audio: Blob): Promise<T | { error: string }> {
    const form = new FormData();
    form.set("audio", audio);
    for (const [name, value] of Object.entries(fields)) form.set(name, value);
    try {
      const response = await fetch(url, { method: "POST", body: form });
      // Vercel's own limit on fast tapping replies with a page of its own, not our JSON.
      if (response.status === 429 && !response.headers.get("content-type")?.includes("json")) {
        return { error: "That was a lot of tries. Wait a few minutes, then go again." };
      }
      return await response.json();
    } catch {
      return { error: "No connection. Check your internet and try again." };
    }
  }

  return { state, recording, notice, setNotice, press, reset };
}
