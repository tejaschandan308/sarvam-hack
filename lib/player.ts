// Plays one spoken line at a time and says how each one ended. A clip that was interrupted
// can never report back later, so an old line can't end a newer turn.

/** ended: played to the end. stopped: something else took over. failed: it couldn't be played. */
export type Ending = "ended" | "stopped" | "failed";
export type Now<Voice> = { text: string; voice: Voice; state: "loading" | "playing" };

type Speaker = Pick<HTMLAudioElement, "src" | "play" | "pause" | "onended" | "onerror">;

const SLOW_MS = 8_000;
/** Longer than any line, in case the browser never says that a clip ended. */
const LONGEST_MS = 30_000;

export function createPlayer<Voice>({ speaker, load, onChange, slowMs = SLOW_MS }: {
  speaker: () => Speaker;
  load: (text: string, voice: Voice) => Promise<string>;
  onChange: (now: Now<Voice> | null) => void;
  slowMs?: number;
}) {
  let finishCurrent: ((ending: Ending) => void) | null = null;

  const stop = () => finishCurrent?.("stopped");

  function say(text: string, voice: Voice): Promise<Ending> {
    stop();
    const audio = speaker();
    return new Promise((resolve) => {
      let timer = setTimeout(() => finish("failed"), slowMs);
      const isCurrent = () => finishCurrent === finish;
      function finish(ending: Ending) {
        if (!isCurrent()) return;
        finishCurrent = null;
        clearTimeout(timer);
        audio.onended = audio.onerror = null;
        if (ending !== "ended") audio.pause();
        onChange(null);
        resolve(ending);
      }
      finishCurrent = finish;
      onChange({ text, voice, state: "loading" });
      load(text, voice)
        .then(async (src) => {
          if (!isCurrent()) return;
          audio.src = src;
          audio.onended = () => finish("ended");
          audio.onerror = () => finish("failed");
          await audio.play();
          if (!isCurrent()) return;
          clearTimeout(timer);
          timer = setTimeout(() => finish("failed"), LONGEST_MS);
          onChange({ text, voice, state: "playing" });
        })
        .catch(() => finish("failed"));
    });
  }

  return { say, stop };
}
