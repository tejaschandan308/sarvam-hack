"use client";

import { useEffect, useState } from "react";
import coffee from "../content/coffee.json";
import { hear } from "./learning.ts";
import { createPlayer, type Now } from "./player.ts";
import type { Voice } from "./sarvam.ts";

/** Lines with saved audio. Learners copy the tutor, so theirs is the slow version. */
const saved = new Map(coffee.map(({ id, text, voice }) => [text, `/audio/${id}${voice === "tutor" ? "-slow" : ""}.mp3`]));

const clips = new Map<string, Promise<string>>();

/** Fetch a spoken line once and keep it for replays. */
export function loadClip(text: string, voice: Voice): Promise<string> {
  const url = saved.get(text) ?? `/api/speak?${new URLSearchParams({ voice, text })}`;
  let clip = clips.get(url);
  if (!clip) {
    clip = fetch(url).then(async (response) => {
      if (!response.ok) throw new Error(`Speech failed: ${response.status}`);
      return URL.createObjectURL(await response.blob());
    });
    clip.catch(() => clips.delete(url));
    clips.set(url, clip);
  }
  return clip;
}

/** A moment of nothing. */
const SILENCE = "data:audio/wav;base64,UklGRjQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YRAAAACAgICAgICAgICAgICAgICA";

/** One shared player, so voices never overlap and phones keep it unlocked after the first tap. */
export function useVoice() {
  const [now, setNow] = useState<Now<Voice> | null>(null);
  const [{ say, stop, unlock }] = useState(() => {
    let audio: HTMLAudioElement | null = null;
    const speaker = () => (audio ??= new Audio());
    /** Call straight from a tap, so phones let someone speak a moment later. */
    const unlock = () => {
      if (audio) return;
      speaker().src = SILENCE;
      speaker().play().catch(() => {});
    };
    const player = createPlayer<Voice>({
      speaker,
      load: loadClip,
      onChange: (next) => {
        setNow(next);
        if (next?.state === "playing") hear(next.text);
      },
    });
    return { ...player, unlock };
  });
  useEffect(() => stop, [stop]);
  return { say, stop, unlock, now };
}
