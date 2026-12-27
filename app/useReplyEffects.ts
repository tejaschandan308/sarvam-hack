"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import type { Language } from "../lib/explain.ts";
import { prefersStill } from "../lib/prefersStill.ts";
import { read, write } from "../lib/store.ts";
import type { Talk } from "../lib/talk.ts";
import { createChime, createReplyGate, type Pulse } from "./replyCue.ts";

const KEY = "swalpa:reply-effects:v1";
const LABEL = {
  en: "Reply effects",
  hi: "जवाब के इफ़ेक्ट",
  ta: "பதில் விளைவுகள்",
  te: "సమాధానం ఎఫెక్ట్‌లు",
  ml: "മറുപടി ഇഫക്റ്റുകൾ",
} satisfies Record<Language, string>;

/** Presentation only. No timers, audio or animations drive the lesson. */
export function useReplyEffects(talk: Talk | null, menuOpen: boolean) {
  const [enabled, setEnabled] = useState(true);
  const [chime] = useState(createChime);
  const [take] = useState(createReplyGate);
  const [pulse, setPulse] = useState<Pulse | null>(null);

  useEffect(() => {
    setEnabled(read(KEY) !== "off");
    document.addEventListener("visibilitychange", chime.stop);
    return () => {
      document.removeEventListener("visibilitychange", chime.stop);
      chime.close();
    };
  }, [chime]);

  useLayoutEffect(() => {
    // A final result can render just before the mic returns to idle.
    const next = take(talk, enabled && !menuOpen && !document.hidden);
    if (!talk || !enabled) chime.close();
    if (!talk || !enabled || menuOpen || document.hidden || talk.mic.state !== "idle" ||
        (talk.stage.phase !== "accepted" && talk.stage.phase !== "complete" && talk.stage.phase !== "retry")) {
      chime.stop();
      if (pulse) setPulse(null);
      return;
    }
    // Cut the audio as soon as the next line starts. The visual can finish in silence.
    if (talk.speaking !== null) chime.stop();
    if (!next) return;
    chime.play(next.cue);
    if (prefersStill()) return;
    setPulse(next);
    try { navigator.vibrate?.(next.cue === "retry" ? [8, 45, 8] : next.cue === "finish" ? 18 : 10); } catch { /* Optional. */ }
  });

  useEffect(() => {
    if (!pulse) return;
    const timer = setTimeout(() => setPulse(null), 1350);
    return () => clearTimeout(timer);
  }, [pulse]);

  return {
    pulse,
    // Stop immediately, before a button can open the microphone or replay speech.
    onClickCapture() {
      chime.stop();
      if (enabled && talk && (talk.mic.state === "recording" || talk.task.cards?.check)) chime.prepare();
    },
    setting: {
      label: LABEL,
      enabled,
      toggle() {
        write(KEY, enabled ? "off" : null);
        setEnabled(!enabled);
      },
    },
  };
}
