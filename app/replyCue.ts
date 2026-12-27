import type { Talk } from "../lib/talk.ts";

export type Cue = "guided" | "solo" | "finish" | "retry";
export type Pulse = { id: string; cue: Cue };
type Snapshot = Pick<Talk, "stage" | "result" | "speaking" | "reaction"> & {
  mic: Pick<Talk["mic"], "state">;
  task: { cards: Pick<NonNullable<Talk["task"]["cards"]>, "wrong"> | null };
};

/** The same answer can resurface after a mic notice or a card retry.
 * Consume it once, even if we were muted or a voice took priority. */
export function createReplyGate() {
  let session = -1;
  let turn = 0;
  let attempt = 0;
  let lastRetry: Talk["reaction"] | null = null;
  return (talk: Snapshot | null, active: boolean): Pulse | null => {
    if (!talk) {
      session = -1;
      return null;
    }
    const { stage, result } = talk;
    if (stage.session !== session) {
      session = stage.session;
      turn = attempt = 0;
      lastRetry = null;
    }
    if (talk.mic.state !== "idle") return null;
    const audible = active && talk.speaking === null;
    if (stage.phase === "retry") {
      // A retry doesn't advance the turn. A fresh reaction identifies each check,
      // even when two guesses are identical or the cards kept the last result.
      if (lastRetry === talk.reaction || (!talk.task.cards?.wrong.length && result?.kind !== "wrong")) return null;
      lastRetry = talk.reaction;
      attempt++;
      return audible ? { id: session + "/retry/" + attempt, cue: "retry" } : null;
    }
    if (stage.turn <= turn || (stage.phase !== "accepted" && stage.phase !== "complete")) return null;
    turn = stage.turn;
    if (!audible || result?.kind !== "correct") return null;
    if (stage.scene === "auto" && stage.phase === "complete" && stage.deal.paid === null) return null;
    const solo = stage.input === "voice" && !stage.isHelped;
    return { id: session + "/" + turn, cue: stage.phase === "complete" ? "finish" : solo ? "solo" : "guided" };
  };
}

// Two rising mallet notes for a good reply. A soft downward pair for another go.
// Every tail fits inside the existing pause before the character answers.
const NOTES: Record<Cue, number[]> = {
  guided: [523.25, 783.99],
  solo: [523.25, 659.25, 880],
  finish: [523.25, 659.25, 783.99, 1046.5],
  retry: [392, 329.63],
};

export function createChime() {
  let context: AudioContext | undefined;
  let output: GainNode | undefined;

  function stop() {
    output?.disconnect();
    output = undefined;
  }

  return {
    prepare() {
      try {
        context ??= new AudioContext();
        if (context.state !== "running") void context.resume().catch(() => {});
      } catch { /* Unavailable on this device. */ }
    },
    play(cue: Cue) {
      stop();
      const ctx = context;
      if (ctx?.state !== "running") return;
      try {
        output = ctx.createGain();
        output.connect(ctx.destination);
        const start = ctx.currentTime;
        const retry = cue === "retry";
        const notes = NOTES[cue];
        for (const [i, hz] of notes.entries()) {
          const at = start + i * (retry ? 0.128 : cue === "guided" ? 0.102 : 0.078);
          const last = i === notes.length - 1;
          // A rounded body, a short attack and a little glassy resonance.
          const tail = retry ? 0.19 : last ? 0.34 : 0.24;
          const volume = retry ? 0.075 : last ? 0.105 : 0.093;
          for (const [ratio, level, seconds] of [[1, 1, tail], [2, 0.23, 0.115], [3.01, 0.07, 0.052]]) {
            const tone = ctx.createOscillator();
            const gain = ctx.createGain();
            tone.frequency.setValueAtTime(hz * ratio * (retry ? 1.025 : 0.98), at);
            tone.frequency.exponentialRampToValueAtTime(hz * ratio, at + 0.024);
            gain.gain.setValueAtTime(0, at);
            gain.gain.linearRampToValueAtTime(volume * level, at + 0.007);
            gain.gain.exponentialRampToValueAtTime(volume * level * 0.33, at + seconds * 0.34);
            gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
            tone.connect(gain).connect(output);
            tone.start(at);
            tone.stop(at + seconds);
          }
        }
      } catch { stop(); }
    },
    stop,
    close() {
      stop();
      void context?.close().catch(() => {});
      context = undefined;
    },
  };
}
