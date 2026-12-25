"use client";

import { useEffect, useRef } from "react";
import type { Recording } from "../lib/recorder.ts";
import { Icon } from "./Play.tsx";

export type MicState = "idle" | "starting" | "recording" | "thinking";

const LABELS: Record<MicState, string> = {
  idle: "Tap and speak",
  starting: "One second",
  recording: "Tap when you're done",
  thinking: "He's thinking",
};

export function MicButton({ state, recording, onClick }: {
  state: MicState;
  recording: Recording | null;
  onClick: () => void;
}) {
  const bars = useRef<HTMLSpanElement>(null);

  // Moves with your voice, so you can see that it hears you.
  useEffect(() => {
    if (state !== "recording" || !recording) return;
    let frame = requestAnimationFrame(function step() {
      bars.current?.style.setProperty("--level", recording.level().toFixed(2));
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [state, recording]);

  return (
    <button className={`mic ${state}`} onClick={onClick} disabled={state === "starting" || state === "thinking"}>
      <span className="mic-disc">
      {state === "recording" ? (
        <span className="bars" ref={bars} aria-hidden="true"><i /><i /><i /><i /><i /></span>
      ) : (
        <Icon path="M12 14.5a3 3 0 0 0 3-3v-5a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />
      )}
      </span>
      {LABELS[state]}
    </button>
  );
}
