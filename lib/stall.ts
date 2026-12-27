// The coffee stall, the way home and your house help: what each answer does, and what to say next. The rounds are in coffee.ts, way.ts and house.ts.
// Nothing here touches the browser, so all of it can be tested.

import { text } from "./explain.ts";
import { fixFor } from "./mistakes.ts";
import { patternFor } from "./patterns.ts";
import type { Event } from "./progress.ts";
import { gestureFor } from "./reactions.ts";
import type { CoffeeResult } from "./results.ts";
import { LAST, orderOf, ROUNDS, type OrderId } from "./rounds.ts";
import type { Stop } from "./scene.ts";
import type { Answer, Round, Task } from "./talk.ts";
import { idsHeard } from "./words.ts";

/** done is how many rounds are behind you. */
export const orderAt = (done: number, at: Stop = "coffee"): OrderId => ROUNDS[at][Math.min(done, ROUNDS[at].length - 1)];
export const roundAt = (done: number, at: Stop = "coffee"): Round => ({ line: orderOf(orderAt(done, at)).says });

export function stallTask(done: number, events: Event[], at: Stop = "coffee"): Task {
  const id = orderAt(done, at);
  const { task, reply, hint } = orderOf(id);
  return {
    id,
    goal: task,
    status: null,
    line: reply,
    hint,
    isFirst: !events.some(({ kind }) => kind === "said"),
  };
}

/** What picking the right words does. Nobody spoke, so there's nothing to check. */
export const pickedAt = (done: number, at: Stop = "coffee"): Exclude<CoffeeResult, { heard: null }> => {
  const { reply } = orderOf(orderAt(done, at));
  return { heard: reply.roman, spoken: reply.kannada, outcome: "right", mistake: false };
};

/** isShown: the line was on the screen. before is what they'd said up to now. */
export function answerStall(
  done: number,
  { heard, spoken, outcome, mistake }: Exclude<CoffeeResult, { heard: null }>,
  isShown: boolean,
  before: Event[],
  at: Stop = "coffee",
): Answer & { done: number } {
  const id = orderAt(done, at);
  const { reply, done: gained, missed } = orderOf(id);
  const said = { roman: heard, kannada: spoken };
  const miss = outcome === "right" ? null : missed[outcome]!;
  const isUnheard = outcome === "unclear" || outcome === "english";
  const isLast = !miss && done === ROUNDS[at].length - 1;
  const next: Round = miss ? { line: miss.answer } : isLast ? { line: LAST[at], isLast } : roundAt(done + 1, at);
  const better = !miss && mistake ? reply : undefined;
  // Don't give the line away while they're still working it out.
  const shown = miss && isShown ? reply : better;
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
      pattern: miss || better ? null : patternFor(id, idsHeard(heard), at, before),
    },
    reaction: { first: "listen", then: "listen", gesture },
    messages: [
      {
        from: "you",
        scene: at,
        line: { ...said, meaning: {} },
        reason: miss?.title,
        feedback: shown ? { kind: miss ? "retry" : "better", line: shown } : { kind: miss ? "unchecked" : "correct" },
      },
      { from: "them", scene: at, line: next.line, fare: null },
    ],
    isDone: !miss,
    did: miss ? null : id,
    understood: isUnheard ? null : { transcript: heard, isGuess: false },
    needsHelp: miss !== null,
  };
}
