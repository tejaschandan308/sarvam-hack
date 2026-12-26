// How Manju takes what you just said. It follows his move in the bargaining, never the words themselves.

import type { Move } from "./negotiate.ts";

export type Face = "listen" | "quote" | "laugh";
export type Gesture = "nod" | "shake" | "tilt";

/** first: before he says anything. then: while he talks, and after. */
export type Reaction = { first: Face; then: Face; gesture?: Gesture };

export const WAITING: Reaction = { first: "listen", then: "listen" };

/** isRight: it got them somewhere. isClean: and there was nothing to correct. */
export function reactionTo(move: Move, isRight: boolean, isClean: boolean): Reaction {
  // He laughs when you beat him to a better price, or at a silly offer. Never at a mistake.
  const pleased = isClean ? "laugh" : "listen";
  if (move === "deal") return { first: pleased, then: isClean ? "laugh" : "quote", gesture: "nod" };
  if (move === "quote") return { first: "listen", then: "quote", gesture: isRight ? "nod" : undefined };
  if (isRight) return { first: pleased, then: "quote", gesture: "nod" };
  if (move === "lowball") return { first: "laugh", then: "laugh", gesture: "shake" };
  if (move === "not_kannada" || move === "unclear" || move === "ask_destination") {
    return { first: "listen", then: "listen", gesture: "tilt" };
  }
  return { first: "quote", then: "quote", gesture: "shake" };
}
