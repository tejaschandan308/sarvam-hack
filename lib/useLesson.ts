"use client";

import { useState } from "react";
import type { Meaning } from "./explain.ts";
import type { Voice } from "./sarvam.ts";
import type { Line } from "./scene.ts";
import { loadClip, type useVoice } from "./useVoice.ts";
import type { Word } from "./words.ts";

/** One question: learn its words, hear it, answer it, see how you did. */
export type Round = {
  /** Taught before the question. */
  words: Word[];
  line: Line;
  /** They've heard the question already, and picked another line to answer it with. */
  isHeard?: boolean;
  /** They're only saying goodbye, so there's nothing to answer. */
  isLast?: boolean;
};

export type Result = {
  kind: "correct" | "better" | "wrong";
  title: Meaning;
  note?: Meaning;
  /** What you were heard to say. */
  said: Pick<Line, "roman" | "kannada">;
  /** A better way to say it, or what to say next time. */
  line?: Line;
  /** null asks the same question again. */
  next: Round | null;
};

export type Step = "words" | "listen" | "speak" | "result" | "done";

/** Takes you through a conversation a round at a time. Nothing moves on until you tap. */
export function useLesson(voice: ReturnType<typeof useVoice>, who: Voice, onDone: () => void = () => {}) {
  const [step, setStep] = useState<Step>("words");
  const [round, setRound] = useState<Round | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [failed, setFailed] = useState(false);

  async function hear(line: Line) {
    setFailed(false);
    if ((await voice.say(line.kannada, who)) === "failed") setFailed(true);
  }

  // Called straight from a tap, because phones only allow sound then.
  function listen(to: Round) {
    setStep("listen");
    void hear(to.line);
  }

  function begin(to: Round) {
    voice.stop();
    setRound(to);
    if (to.words.length === 0) return listen(to);
    loadClip(to.line.kannada, who).catch(() => {});
    setStep("words");
  }

  /** New words for a line they picked, before they say it. */
  function teach(words: Word[]) {
    setRound({ ...round!, words, isHeard: true });
    setStep("words");
  }

  function next() {
    if (step === "words" && !round!.isHeard) return listen(round!);
    if (step === "result" && result!.next) return begin(result!.next);
    voice.stop();
    if (step === "listen" && round!.isLast) {
      setStep("done");
      return onDone();
    }
    setFailed(false);
    setStep("speak");
  }

  function finish(how: Result) {
    if (how.next) loadClip(how.next.line.kannada, who).catch(() => {});
    setResult(how);
    setStep("result");
  }

  return { step, round, result, failed, begin, teach, next, finish, hear: () => void hear(round!.line) };
}
