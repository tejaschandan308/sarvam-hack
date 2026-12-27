"use client";

import { useEffect, useRef } from "react";
import type { Recording } from "../lib/recorder.ts";
import type { Mic } from "../lib/useMic.ts";
import { Action } from "./Action.tsx";
import { useText } from "./useExplain.ts";

export function MicButton({ mic, tone }: { mic: Mic; tone?: "go" | "soft" }) {
  const t = useText();
  if (mic.state === "recording") {
    return <Action tone="stop" onClick={mic.press}><Bars recording={mic.recording} /> {t("tap-to-finish")}</Action>;
  }
  if (mic.state === "idle") return <Action icon="mic" tone={tone} onClick={mic.press}>{t("tap-to-speak")}</Action>;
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
