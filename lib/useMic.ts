"use client";

import { useEffect, useRef, useState } from "react";
import type { MicState } from "../components/MicButton.tsx";
import { text, type Meaning, type TextId } from "./explain.ts";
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
  const [notice, setNotice] = useState<Meaning | null>(null);
  // Goes up with every reset, so a slow answer from before it is ignored.
  const session = useRef(0);
  // Set at once, unlike state, so a double tap can't open the mic twice.
  const isBusy = useRef(false);

  useEffect(() => () => recording?.stop(), [recording]);
  useEffect(() => () => void session.current++, []);

  function reset() {
    session.current++;
    isBusy.current = false;
    recording?.stop();
    setState("idle");
    setNotice(null);
  }

  async function press() {
    if (state === "recording") return recording?.stop();
    if (isBusy.current) return;
    isBusy.current = true;
    const mine = session.current;
    onStart();
    setNotice(null);
    setState("starting");
    let current: Recording;
    try {
      current = await record();
    } catch (error) {
      if (mine !== session.current) return;
      isBusy.current = false;
      setState("idle");
      const blocked = error instanceof DOMException && error.name === "NotAllowedError";
      setNotice(text(blocked ? "mic-blocked" : "mic-missing"));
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
      if ("error" in answer) setNotice(text(answer.error));
      else if (!answer.heard) setNotice(text("missed-that"));
      else onAnswer(answer);
    } else {
      setNotice(text("too-quick"));
    }
    isBusy.current = false;
    setState("idle");
  }

  async function send(audio: Blob): Promise<T | { error: TextId }> {
    const form = new FormData();
    form.set("audio", audio);
    for (const [name, value] of Object.entries(fields)) form.set(name, value);
    try {
      const response = await fetch(url, { method: "POST", body: form });
      // Vercel's own limit on fast tapping replies with a page of its own, not our JSON.
      if (response.status === 429 && !response.headers.get("content-type")?.includes("json")) {
        return { error: "too-many-tries" };
      }
      return await response.json();
    } catch {
      return { error: "offline" };
    }
  }

  return { state, recording, notice, setNotice, press, reset };
}
