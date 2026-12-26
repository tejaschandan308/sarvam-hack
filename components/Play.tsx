import type { Line } from "../lib/scene.ts";
import type { Voice } from "../lib/sarvam.ts";
import { useSpell, useText } from "./useExplain.ts";

export const SPEAKER = "M5 9.5v5h3.5l4.5 4v-13l-4.5 4zM16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11";
export const CHECK = "M5 12.5l4.5 4.5L19 7.5";
export const AGAIN = "M18.5 12a6.5 6.5 0 1 1-2-4.7M18.5 4v4h-4";
export const CROSS = "M7 7l10 10M17 7L7 17";

/** What any line needs to be heard: which line is speaking now, and how to start one. */
export type Playback = { speaking: string | null; play: (line: Line, voice: Voice) => void };

export function Play({ line, voice, speaking, play }: { line: Line; voice: Voice } & Playback) {
  const t = useText();
  const spell = useSpell();
  return (
    <button
      className={speaking === line.kannada ? "play on" : "play"}
      onClick={() => play(line, voice)}
      aria-label={t(speaking === line.kannada ? "stop-line" : "hear-line", { line: spell(line) })}
    >
      <Icon path={SPEAKER} />
    </button>
  );
}

export function Icon({ path }: { path: string }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}
