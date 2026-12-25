"use client";

import { useEffect, useRef, useState } from "react";
import { record, type Recording } from "../lib/recorder.ts";
import styles from "./HoldToTalk.module.css";
import { Icon } from "./Play.tsx";

type State = "idle" | "starting" | "live";

export function HoldToTalk({ busy, onReply }: {
  /** True while the last reply is being worked on. */
  busy: boolean;
  onReply: (audio: Blob, readyMs: number) => void;
}) {
  const [state, setState] = useState<State>("idle");
  const [tapMode, setTapMode] = useState(false);
  const [notice, setNotice] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  const filler = useRef<HTMLAudioElement | null>(null);
  const recording = useRef<Recording | null>(null);
  /** Whether they still want to talk. Changes before the mic has caught up. */
  const wanted = useRef(false);
  const running = useRef(false);

  useEffect(() => {
    filler.current = new Audio("/audio/filler.mp3");
    filler.current.preload = "auto";
    return () => {
      wanted.current = false;
      recording.current?.stop();
    };
  }, []);

  // The ring moves with your voice, so you can see that it hears you.
  useEffect(() => {
    if (state !== "live") return;
    let frame = requestAnimationFrame(function step() {
      button.current?.style.setProperty("--level", (recording.current?.level() ?? 0).toFixed(2));
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [state]);

  function playFiller() {
    if (!filler.current) return;
    filler.current.currentTime = 0;
    filler.current.play().catch(() => {});
  }

  async function begin() {
    if (busy || running.current) return;
    running.current = true;
    wanted.current = true;
    setNotice("");
    setState("starting");
    try {
      const current = await record();
      if (!wanted.current) {
        // Let go early, or lifted a finger to answer the permission question.
        current.stop();
        await current.done;
        setNotice(tapMode ? "Tap, wait for “Speak now”, then talk." : "Keep holding until you see “Speak now”, then talk.");
        return;
      }
      recording.current = current;
      setState("live");
      const audio = await current.done;
      recording.current = null;
      if (wanted.current) playFiller(); // Ran out of time, so nobody let go.
      if (audio) onReply(audio, current.readyMs);
      else setNotice(tapMode ? "That was too short. Tap again when you've finished." : "That was too short. Hold while you talk.");
    } catch (error) {
      const blocked = error instanceof DOMException && error.name === "NotAllowedError";
      setNotice(
        blocked
          ? "The microphone is blocked. Allow it in your browser settings, then try again."
          : "No microphone found. Try this on your phone, or plug one in.",
      );
    } finally {
      wanted.current = false;
      running.current = false;
      setState("idle");
    }
  }

  function end() {
    wanted.current = false;
    if (!recording.current) return;
    playFiller();
    recording.current.stop();
  }

  const status = {
    idle: busy ? "One moment" : tapMode ? "Tap to talk" : "Hold to talk",
    starting: "Wait",
    live: "Speak now",
  }[state];

  const isTalkKey = (event: React.KeyboardEvent) => event.key === " " || event.key === "Enter";
  const handlers = tapMode
    ? { onClick: () => (wanted.current ? end() : begin()) }
    : {
        onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          begin();
        },
        onPointerUp: end,
        onPointerCancel: end,
        onKeyDown: (event: React.KeyboardEvent) => {
          if (!isTalkKey(event)) return;
          event.preventDefault();
          if (!event.repeat) begin();
        },
        onKeyUp: (event: React.KeyboardEvent) => isTalkKey(event) && end(),
      };

  return (
    <div className={styles.talk}>
      {/* Above the button, where a thumb can't cover it. */}
      <p className={`${styles.status} ${styles[state]}`} role="status">{status}</p>
      <button
        ref={button}
        className={`${styles.button} ${styles[state]}`}
        aria-label={tapMode ? "Tap to talk" : "Hold to talk"}
        aria-disabled={busy}
        onContextMenu={(event) => event.preventDefault()}
        {...handlers}
      >
        <Icon path="M12 14.5a3 3 0 0 0 3-3v-5a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />
      </button>
      {notice && <p className={styles.notice} role="alert">{notice}</p>}
      <label className={styles.mode}>
        <input type="checkbox" checked={tapMode} disabled={state !== "idle"} onChange={(event) => setTapMode(event.target.checked)} />
        Tap instead of hold
      </label>
    </div>
  );
}
