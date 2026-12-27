"use client";

import { useEffect, useState } from "react";
import type { Level } from "./journey.ts";
import { progress, useProgress } from "./learning.ts";
import { WHO, type CoffeeResult, type Message } from "./results.ts";
import { orderOf, ROUNDS } from "./rounds.ts";
import type { Stop } from "./scene.ts";
import type { Script } from "./scripts.ts";
import { answerStall, orderAt, pickedAt, roundAt, stallTask } from "./stall.ts";
import { useTalk } from "./useTalk.ts";
import { loadClip, type VoicePlayer } from "./useVoice.ts";

/** The coffee stall, the way home or your house help, one round after another. */
export function useStall(at: Stop, { voice, script, onMessages, onOver }: {
  voice: VoicePlayer;
  /** Some letters are made from Kannada script, so the server has to send that too. */
  script: Script;
  onMessages: (messages: Message[]) => void;
  onOver: () => void;
}) {
  const [done, setDone] = useState(0);
  const id = orderAt(done, at);
  const { talk, summary, begin, end } = useTalk<CoffeeResult & { heard: string }>({
    scene: at,
    voice,
    url: "/api/coffee",
    fields: { order: id, script },
    task: stallTask(done, useProgress(), at),
    done,
    total: ROUNDS[at].length,
    onAnswer(result, { isShown }) {
      const { done: next, ...answer } = answerStall(done, result, isShown, progress(), at);
      setDone(next);
      return answer;
    },
    picked: () => pickedAt(done, at),
    onMessages,
    onOver,
  });
  const isOn = talk.round !== null;

  useEffect(() => {
    if (!isOn) return;
    // Saved files, so he can answer the moment we know what you said.
    for (const { answer } of Object.values(orderOf(id).missed)) loadClip(answer.kannada, WHO[at].voice).catch(() => {});
  }, [id, isOn]);

  return {
    talk,
    summary,
    begin(level: Level) {
      setDone(0);
      begin(roundAt(0, at), level);
    },
    end,
  };
}
