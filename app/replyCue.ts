import type { Talk } from "../lib/talk.ts";

export type Cue = "guided" | "solo" | "finish";
export type Pulse = { id: string; cue: Cue };
type Snapshot = Pick<Talk, "stage" | "result" | "speaking"> & { mic: Pick<Talk["mic"], "state"> };

/** The same answer can resurface after a mic notice or a card retry.
 * Consume it once, even if we were muted or a voice took priority. */
export function createReplyGate() {
  let session = -1;
  let turn = 0;
  return (talk: Snapshot | null, active: boolean): Pulse | null => {
    // The ride and the other encounters can have the same session number.
    if (!talk) {
      session = -1;
      return null;
    }
    const { stage, result } = talk;
    if (stage.session !== session) {
      session = stage.session;
      turn = 0;
    }
    if (talk.mic.state !== "idle" || stage.turn <= turn || (stage.phase !== "accepted" && stage.phase !== "complete")) return null;
    turn = stage.turn;
    if (!active || talk.speaking !== null) return null;
    // A goodbye can also be Manju driving away. Corrections get the normal progress update only.
    if (result?.kind !== "correct" || (stage.scene === "auto" && stage.phase === "complete" && stage.deal.paid === null)) return null;
    const solo = stage.input === "voice" && !stage.isHelped;
    return { id: session + "/" + turn, cue: stage.phase === "complete" ? "finish" : solo ? "solo" : "guided" };
  };
}

// A small wooden knock with a bell-like tail. Even the last note dies away
// inside the existing pause before the character speaks.
const NOTES: Record<Cue, number[]> = {
  guided: [659],
  solo: [523, 784],
  finish: [523, 659, 1047],
};

export function createChime() {
  let context: AudioContext | undefined;
  let output: GainNode | undefined;

  function stop() {
    output?.disconnect();
    output = undefined;
  }

  return {
    // Audio is optional. Never wait on resume or play a late note after an interruption.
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
        for (const [i, hz] of NOTES[cue].entries()) {
          const at = start + i * 0.085;
          for (const harmonic of [1, 2]) {
            const tone = ctx.createOscillator();
            const gain = ctx.createGain();
            const end = at + (harmonic === 1 ? 0.21 : 0.07);
            tone.frequency.value = hz * harmonic;
            gain.gain.setValueAtTime(0, at);
            gain.gain.linearRampToValueAtTime(harmonic === 1 ? 0.073 : 0.014, at + 0.006);
            gain.gain.exponentialRampToValueAtTime(0.0001, end);
            tone.connect(gain).connect(output);
            tone.start(at);
            tone.stop(end);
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
