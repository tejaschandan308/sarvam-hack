"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import coffee from "../content/coffee.json";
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
  const player = useRef<HTMLAudioElement | null>(null);
  const latest = useRef(0);
  const [speaking, setSpeaking] = useState<string | null>(null);

  const stop = useCallback(() => {
    latest.current++;
    player.current?.pause();
    setSpeaking(null);
  }, []);

  /** Resolves to false if the line could not be played. */
  const say = useCallback(
    async (text: string, voice: Voice): Promise<boolean> => {
      stop();
      const id = latest.current;
      const audio = (player.current ??= new Audio());
      try {
        const src = await loadClip(text, voice);
        if (id !== latest.current) return true;
        audio.src = src;
        audio.onended = () => setSpeaking(null);
        await audio.play();
        if (id === latest.current) setSpeaking(text);
        return true;
      } catch {
        // Being interrupted by a newer line is not a failure.
        return id !== latest.current;
      }
    },
    [stop],
  );

  useEffect(() => stop, [stop]);
  return { say, stop, speaking };
}
