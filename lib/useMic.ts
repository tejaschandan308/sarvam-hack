"use client";

import { useEffect, useRef, useState } from "react";
import { text, type Meaning } from "./explain.ts";
import { record, type Recording } from "./recorder.ts";
import { send } from "./send.ts";

/** starting: waiting for the microphone. thinking: your reply is on its way. */
export type MicState = "idle" | "starting" | "recording" | "thinking";

/** What a screen needs for the button you speak with. */
export type Mic = {
  state: MicState;
  /** For showing how loud you are. */
  recording: Recording | null;
  /** Starts, and then finishes. Does nothing while it's busy. */
  press: () => void;
  /** Why nothing came of it. It never costs a reply. */
  notice: Meaning | null;
};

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
  // One for each reply, and null when idle. Set at once, unlike state, so a double tap can't open the mic twice.
  const current = useRef<AbortController | null>(null);

  useEffect(() => () => recording?.stop(), [recording]);
  useEffect(() => () => current.current?.abort(), []);

  /** Drops whatever is going on. An answer that's still on its way is ignored. */
  function reset() {
    current.current?.abort();
    current.current = null;
    recording?.stop();
    setRecording(null);
    setState("idle");
    setNotice(null);
  }

  async function press() {
    if (state === "recording") return recording?.stop();
    if (current.current) return;
    const mine = new AbortController();
    current.current = mine;
    onStart();
    setNotice(null);
    setState("starting");
    try {
      const problem = await listen(mine.signal);
      if (!mine.signal.aborted) setNotice(problem);
    } catch (error) {
      console.error("That reply went wrong", error);
      if (!mine.signal.aborted) setNotice(text("failed"));
    } finally {
      // Whatever happened, they can tap again.
      if (current.current === mine) {
        current.current = null;
        setRecording(null);
        setState("idle");
      }
    }
  }

  /** One reply, from the microphone to the answer. Returns what went wrong, if anything did. */
  async function listen(signal: AbortSignal): Promise<Meaning | null> {
    let now: Recording;
    try {
      now = await record();
    } catch (error) {
      const isBlocked = error instanceof DOMException && error.name === "NotAllowedError";
      return text(isBlocked ? "mic-blocked" : "mic-missing");
    }
    if (signal.aborted) {
      now.stop();
      return null;
    }
    setRecording(now);
    setState("recording");
    const audio = await now.done;
    setRecording(null);
    if (signal.aborted) return null;
    if (!audio) return text(now.wasCut() ? "failed" : "too-quick");
    setState("thinking");
    const answer = await send<T>(url, audio, fields, { signal });
    if (signal.aborted) return null;
    if ("error" in answer) return text(answer.error);
    if (!answer.heard) return text("missed-that");
    onAnswer(answer);
    return null;
  }

  return { state, recording, notice, setNotice, press, reset };
}
