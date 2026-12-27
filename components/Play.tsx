"use client";

import { useState } from "react";
import type { Line } from "../lib/scene.ts";
import type { Playback } from "../lib/talk.ts";
import type { Voice } from "../lib/sarvam.ts";
import { Icon } from "./Icon.tsx";
import { useSpell, useText } from "./useExplain.ts";

/** Says a line out loud, or stops it. If the sound didn't play, it says so and can be tapped again. */
export function Play({ line, voice, speaking, play }: { line: Pick<Line, "roman" | "kannada">; voice: Voice } & Playback) {
  const [failed, setFailed] = useState(false);
  const t = useText();
  const spell = useSpell();
  const isOn = speaking === line.kannada;
  return (
    <button
      className={isOn ? "play on" : "play"}
      onClick={async () => setFailed((await play(line, voice)) === "failed")}
      aria-label={t(failed ? "sound-failed-retry" : isOn ? "stop-line" : "hear-line", { line: spell(line) })}
    >
      {failed ? "!" : <Icon name="speaker" />}
    </button>
  );
}
