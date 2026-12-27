"use client";

import { useEffect, useState } from "react";
import type { Level } from "./journey.ts";
import { progress, useProgress, visitsSoFar, wordsMet } from "./learning.ts";
import { WHO, type CoffeeResult, type Message } from "./results.ts";
import { stopOf } from "./rounds.ts";
import type { Stop } from "./scene.ts";
import type { Script } from "./scripts.ts";
import { answerStall, pickedAt, stallTask } from "./stall.ts";
import { errandTrip, orderIn, roundIn, sayIn, shownDeal, tripTo, twistFor } from "./trip.ts";
import { useTalk } from "./useTalk.ts";
import { loadClip, type VoicePlayer } from "./useVoice.ts";

/** Any conversation with set rounds, one after another. An errand is several of them in a row. */
export function useStall({ voice, script, onMessages, onOver }: {
  voice: VoicePlayer;
  /** Some letters are made from Kannada script, so the server has to send that too. */
  script: Script;
  onMessages: (messages: Message[]) => void;
  onOver: () => void;
}) {
  const [spot, setSpot] = useState<Stop | "errand">("coffee");
  const [trip, setTrip] = useState(() => tripTo("coffee"));
  const id = roundIn(trip);
  const scene = stopOf(id);
  const order = orderIn(trip);
  const { talk, summary, begin, end } = useTalk<CoffeeResult & { heard: string }>({
    spot,
    scene,
    voice,
    url: "/api/coffee",
    fields: { order: id, script, deal: JSON.stringify(trip.deal) },
    task: stallTask(trip, useProgress()),
    clues: order.hint,
    deal: shownDeal(trip),
    money: trip.money,
    done: trip.done,
    total: trip.steps.length,
    onAnswer(result, { isShown }) {
      const { trip: next, ...answer } = answerStall(trip, result, isShown, progress());
      setTrip(next);
      return answer;
    },
    picked: (reply) => pickedAt(trip, reply),
    onMessages,
    onOver,
  });
  const isOn = talk.round !== null;

  useEffect(() => {
    if (!isOn) return;
    // Saved files, so he can answer the moment we know what you said.
    for (const { answer } of Object.values(order.missed)) loadClip(answer.kannada, WHO[scene].voice).catch(() => {});
  }, [id, isOn]);

  return {
    talk,
    summary,
    money: trip.money,
    deal: shownDeal(trip),
    /** What they'll say first there this time. What's different about it is settled here, once per visit. */
    walkUpTo(to: Stop | "errand") {
      const visits = visitsSoFar()[to] ?? 0;
      const next = to === "errand" ? errandTrip(visits) : tripTo(to, twistFor(to, visits, wordsMet()));
      setSpot(to);
      setTrip(next);
      return sayIn(next);
    },
    /** first is from walkUpTo, when it starts right after that. */
    begin: (level: Level, first = sayIn(trip)) => begin(first, level),
    end,
  };
}
