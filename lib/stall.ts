// The coffee stall: what each answer does, and what to say next. The orders themselves are in coffee.ts.
// Nothing here touches the browser, so all of it can be tested.

import { GOODBYE, ORDER_IDS, orderOf, REUSED, type OrderId } from "./coffee.ts";
import { text } from "./explain.ts";
import type { Help } from "./help.ts";
import { fixFor } from "./mistakes.ts";
import { patternFor } from "./patterns.ts";
import type { Event } from "./progress.ts";
import { gestureFor } from "./reactions.ts";
import type { CoffeeResult } from "./results.ts";
import type { Answer, Round, Task } from "./talk.ts";
import { idsHeard } from "./words.ts";

/** done is how many orders are behind you. */
export const orderAt = (done: number): OrderId => ORDER_IDS[Math.min(done, ORDER_IDS.length - 1)];
export const roundAt = (done: number): Round => ({ line: orderOf(orderAt(done)).says });

export function stallTask(done: number, events: Event[]): Task {
  const id = orderAt(done);
  const { task, reply, hint } = orderOf(id);
  const hasSaid = (word: string, scene?: string) =>
    events.some((event) => event.kind === "said" && event.word === word && (!scene || event.scene === scene));
  const isSugar = id === "sugar";
  return {
    id,
    goal: task,
    status: null,
    line: reply,
    hint,
    // They know most of this line already, so they can start it from memory even the first time.
    unsure: isSugar && REUSED.every((word) => hasSaid(word)) ? [] : undefined,
    reminder: isSugar && REUSED.every((word) => hasSaid(word, "auto")) ? REUSED : null,
    isFirst: !events.some(({ kind }) => kind === "said"),
  };
}

/** help is how much of the line they could see. before is what they'd said up to now. */
export function answerStall(
  done: number,
  { heard, spoken, outcome, mistake }: Exclude<CoffeeResult, { heard: null }>,
  help: Help,
  before: Event[],
): Answer & { done: number } {
  const id = orderAt(done);
  const { reply, done: gained, missed } = orderOf(id);
  const said = { roman: heard, kannada: spoken };
  const miss = outcome === "right" ? null : missed[outcome]!;
  const isUnheard = outcome === "unclear" || outcome === "english";
  const isLast = !miss && done === ORDER_IDS.length - 1;
  const next: Round = miss ? { line: miss.answer } : isLast ? { line: GOODBYE, isLast } : roundAt(done + 1);
  const better = !miss && mistake ? reply : undefined;
  // Don't give the line away while they're still working it out.
  const shown = miss && help > 0 ? reply : better;
  const gesture = gestureFor(outcome);

  return {
    done: miss ? done : done + 1,
    next,
    result: {
      kind: isUnheard ? "unheard" : miss ? "wrong" : better ? "better" : "correct",
      text: miss ? miss.title : gained,
      said: miss ? said : undefined,
      line: better,
      fix: better && fixFor(spoken || heard, better),
      pattern: miss || better ? null : patternFor(id, idsHeard(heard), "coffee", before),
    },
    reaction: { first: "listen", then: "listen", gesture },
    messages: [
      {
        from: "you",
        scene: "coffee",
        line: { ...said, meaning: {} },
        reason: miss?.title,
        feedback: shown ? { kind: miss ? "retry" : "better", line: shown } : { kind: miss ? "unchecked" : "correct" },
      },
      { from: "them", scene: "coffee", line: next.line, fare: null },
    ],
    isDone: !miss,
    did: miss ? null : id,
    understood: isUnheard ? null : { transcript: heard, isGuess: false },
    needsHelp: miss !== null,
  };
}
