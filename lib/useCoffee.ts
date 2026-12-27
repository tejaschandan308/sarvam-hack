"use client";

import { useEffect, useState } from "react";
import { ORDER_IDS, orderOf } from "./coffee.ts";
import type { Level } from "./journey.ts";
import { progress, useProgress } from "./learning.ts";
import type { CoffeeResult, Message } from "./results.ts";
import type { Script } from "./scripts.ts";
import { answerStall, orderAt, pickedAt, roundAt, stallTask } from "./stall.ts";
import { useTalk } from "./useTalk.ts";
import { loadClip, type VoicePlayer } from "./useVoice.ts";

/** Order a coffee, say how you like it, and pay. */
export function useCoffee({ voice, script, onMessages, onOver }: {
  voice: VoicePlayer;
  /** Some letters are made from Kannada script, so the server has to send that too. */
  script: Script;
  onMessages: (messages: Message[]) => void;
  onOver: () => void;
}) {
  const [done, setDone] = useState(0);
  const id = orderAt(done);
  const { talk, summary, begin, end } = useTalk<CoffeeResult & { heard: string }>({
    scene: "coffee",
    voice,
    url: "/api/coffee",
    fields: { order: id, script },
    task: stallTask(done, useProgress()),
    done,
    total: ORDER_IDS.length,
    onAnswer(result, { isShown }) {
      const { done: next, ...answer } = answerStall(done, result, isShown, progress());
      setDone(next);
      return answer;
    },
    picked: () => pickedAt(done),
    onMessages,
    onOver,
  });
  const isOn = talk.round !== null;

  useEffect(() => {
    if (!isOn) return;
    // Saved files, so he can answer the moment we know what you said.
    for (const { answer } of Object.values(orderOf(id).missed)) loadClip(answer.kannada, "seller").catch(() => {});
  }, [id, isOn]);

  return {
    talk,
    summary,
    begin(level: Level) {
      setDone(0);
      begin(roundAt(0), level);
    },
    end,
  };
}
