import type { Line } from "../lib/scene.ts";
import type { Voice } from "../lib/sarvam.ts";

/** What any line needs to be heard: which line is speaking now, and how to start one. */
export type Playback = { speaking: string | null; play: (line: Line, voice: Voice) => void };

export function Play({ line, voice, speaking, play }: { line: Line; voice: Voice } & Playback) {
  return (
    <button
      className={speaking === line.kannada ? "play on" : "play"}
      onClick={() => play(line, voice)}
      aria-label={`${speaking === line.kannada ? "Stop" : "Hear"} "${line.roman}"`}
    >
      <Icon path="M5 9.5v5h3.5l4.5 4v-13l-4.5 4zM16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" />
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
