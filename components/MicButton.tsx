"use client";

import { useEffect, useRef } from "react";
import type { Meaning } from "../lib/explain.ts";
import type { Recording } from "../lib/recorder.ts";
import { Action } from "./Action.tsx";
import { useText } from "./useExplain.ts";

export type MicState = "idle" | "starting" | "recording" | "thinking";
export type Mic = {
  state: MicState;
  recording: Recording | null;
  press: () => void;
  notice: Meaning | null;
  setNotice: (notice: Meaning | null) => void;
};

const MIC = "M12 14.5a3 3 0 0 0 3-3v-5a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3";

export function MicButton({ mic }: { mic: Mic }) {
  const t = useText();
  if (mic.state === "recording") {
    return <Action tone="stop" onClick={mic.press}><i className="square" /> {t("tap-to-finish")}</Action>;
  }
  if (mic.state === "idle") return <Action icon={MIC} onClick={mic.press}>{t("tap-to-speak")}</Action>;
  return (
    <Action tone="quiet" onClick={mic.press} disabled>
      {mic.state === "starting" ? t("one-second") : <><Bars /> {t("one-moment")}</>}
    </Action>
  );
}

/** Someone is talking. With a recording, it moves with your voice, so you can see that it hears you. */
export function Bars({ recording }: { recording?: Recording | null }) {
  const bars = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!recording) return;
    let frame = requestAnimationFrame(function step() {
      bars.current?.style.setProperty("--level", recording.level().toFixed(2));
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [recording]);
  return <span className={recording ? "bars live" : "bars"} ref={bars} aria-hidden="true"><i /><i /><i /><i /><i /></span>;
}
