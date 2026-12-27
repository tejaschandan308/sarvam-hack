// Every conversation with set rounds: what each answer does, and what to say next. Which rounds there are is up to trip.ts.
// Nothing here touches the browser, so all of it can be tested.

import { text } from "./explain.ts";
import { fixFor } from "./mistakes.ts";
import { patternFor } from "./patterns.ts";
import type { Event } from "./progress.ts";
import { gestureFor } from "./reactions.ts";
import type { CoffeeResult } from "./results.ts";
import { stopOf } from "./rounds.ts";
import type { Answer, Task } from "./talk.ts";
import { moveOn, orderIn, roundIn, type Trip } from "./trip.ts";
import { idsHeard } from "./words.ts";

type Heard = Exclude<CoffeeResult, { heard: null }>;

export function stallTask(trip: Trip, events: Event[]): Task {
  const { task, reply, hint, others, ways, replies } = orderIn(trip);
  return {
    id: roundIn(trip),
    goal: task,
    status: null,
    line: reply,
    hint,
    isFirst: !events.some(({ kind }) => kind === "said"),
    others,
    ways,
    answer: replies[0].id,
  };
}

/** What picking the right words does. Nobody spoke, so there's nothing to check. reply is which of the good answers it was. */
export function pickedAt(trip: Trip, reply: string = orderIn(trip).replies[0].id): Heard {
  const order = orderIn(trip);
  // The sentence they put together, which isn't always the one we'd have said.
  const other = order.replies[0].id === reply ? null : order.replies.find(({ id }) => id === reply)!;
  return { heard: other?.latin ?? order.reply.roman, spoken: other?.kn ?? order.reply.kannada, outcome: "right", reply, mistake: false };
}

/** isShown: the line was on the screen. before is what they'd said up to now. */
export function answerStall(trip: Trip, { heard, spoken, outcome, reply: which, mistake }: Heard, isShown: boolean, before: Event[]): Answer & { trip: Trip } {
  const id = roundIn(trip);
  const scene = stopOf(id);
  const { reply, done: gained, missed } = orderIn(trip);
  const said = { roman: heard, kannada: spoken };
  const miss = outcome === "right" ? null : (missed[outcome] ?? missed.other!);
  const isUnheard = outcome === "unclear" || outcome === "english";
  const { trip: moved, next } = miss ? { trip, next: { scene, line: miss.answer } } : moveOn(trip, which ?? "");
  const better = !miss && mistake ? reply : undefined;
  // Don't give the line away while they're still working it out.
  const shown = miss && isShown ? reply : better;
  const gesture = gestureFor(outcome);

  return {
    trip: moved,
    next,
    result: {
      kind: isUnheard ? "unheard" : miss ? "wrong" : better ? "better" : "correct",
      text: miss ? miss.title : gained,
      said: miss ? said : undefined,
      line: better,
      fix: better && fixFor(spoken || heard, better),
      pattern: miss || better ? null : patternFor(id, idsHeard(heard), scene, before),
      reply: miss ? null : which,
    },
    reaction: { first: "listen", then: "listen", gesture },
    messages: [
      {
        from: "you",
        scene,
        line: { ...said, meaning: {} },
        reason: miss?.title,
        feedback: shown ? { kind: miss ? "retry" : "better", line: shown } : { kind: miss ? "unchecked" : "correct" },
      },
      { from: "them", scene: next.scene, line: next.line, fare: null },
    ],
    isDone: !miss,
    did: miss ? null : id,
    understood: isUnheard ? null : { transcript: heard, isGuess: false },
    needsHelp: miss !== null,
  };
}
