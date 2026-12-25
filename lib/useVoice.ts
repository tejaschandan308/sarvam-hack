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

/** One shared player, so voices never overlap and phones keep it unlocked after the first tap. */
export function useVoice() {
  const [now, setNow] = useState<Now<Voice> | null>(null);
  const [{ say, stop }] = useState(() => {
    let audio: HTMLAudioElement | null = null;
    return createPlayer<Voice>({
      speaker: () => (audio ??= new Audio()),
      load: loadClip,
      onChange: (next) => {
        setNow(next);
        if (next?.state === "playing") hear(next.text);
      },
    });
  });
  useEffect(() => stop, [stop]);
  return { say, stop, now };
}
