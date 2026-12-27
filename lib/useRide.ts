"use client";

import { useState } from "react";
import type { Language } from "./explain.ts";
import type { Level } from "./journey.ts";
import { progress } from "./learning.ts";
import { choices, hintFor, LESSON, roundsDone } from "./negotiate.ts";
import type { Message, TurnResult } from "./results.ts";
import { answerRide, dealOf, forgiven, lineFor, NEW_RIDE, pickedIn, rideTask } from "./ride.ts";
import { OPENING_LINE, type Phrase } from "./scene.ts";
import { useTalk } from "./useTalk.ts";
import type { VoicePlayer } from "./useVoice.ts";

/** The ride with Manju. */
export function useRide({ voice, language, onMessages, onOver }: {
  voice: VoicePlayer;
  /** For the meaning of whatever they say. */
  language: Language;
  onMessages: (messages: Message[]) => void;
  onOver: () => void;
}) {
  const [ride, setRide] = useState(NEW_RIDE);
  const { game } = ride;
  const { talk, summary, begin, end } = useTalk<TurnResult & { heard: object }>({
    spot: "auto",
    scene: "auto",
    clues: hintFor(lineFor(ride)),
    deal: dealOf(game),
    money: null,
    voice,
    url: "/api/turn",
    fields: { state: JSON.stringify(game), language },
    task: rideTask(ride),
    done: roundsDone(game),
    total: LESSON.length,
    onAnswer(result, { level }) {
      const { ride: next, ...answer } = answerRide(ride, level < 3 ? forgiven(ride, result) : result, progress());
      setRide(next);
      return answer;
    },
    picked: () => pickedIn(ride),
    onMessages,
    onOver,
  });

  return {
    talk,
    summary,
    ride,
    /** Other things to say, once he has named a price. */
    choices: talk.round?.isLast ? [] : choices(game),
    choose: (chosen: Phrase) => setRide({ ...ride, chosen }),
    begin: (level: Level) => begin({ scene: "auto", line: OPENING_LINE }, level),
    /** Keeps how it went, for the ending and the review. */
    end,
    reset: () => setRide(NEW_RIDE),
  };
}
