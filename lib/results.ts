// What the server sends back for a reply, and how a conversation is kept for the review.

import type { Meaning, TextId } from "./explain.ts";
import type { Exit, GameState, Move } from "./negotiate.ts";
import type { Outcome } from "./order.ts";
import type { Voice } from "./sarvam.ts";
import type { Line, Scene } from "./scene.ts";

/**
 * correct: good Kannada. better: he understood, but there is a better way to say it.
 * retry: not Kannada, or nothing that helps the bargaining. unchecked: the check failed.
 */
export type Feedback =
  | { kind: "correct" }
  | { kind: "unchecked" }
  | { kind: "better" | "retry"; line: Line };

export type TurnResult =
  | { heard: null }
  | {
      heard: Line;
      /** Word for word in Kannada script, even the English. Empty if there is nothing better than heard. */
      spoken: string;
      /** Speech recognition got it wrong, so heard is the phrase we think they said. */
      isGuess: boolean;
      inKannada: boolean;
      feedback: Feedback;
      /** Null if he's still waiting for an answer to his last line. */
      driver: Line | null;
      state: GameState;
      /** What he did, so the screen can show the right face. */
      move: Move;
      exit: Exit | null;
    };

/**
 * mistake: he understood, but there is a better way to say it.
 * spoken: the same reply in Kannada script, only for letters that are made from that.
 * reply: which of the good answers it was, by its id. Null when it wasn't one.
 */
export type CoffeeResult = { heard: null } | { heard: string; spoken: string; outcome: Outcome; reply: string | null; mistake: boolean };

/** Who you talk to in each place. */
export const WHO = {
  auto: { place: "manju", speaker: "manju", voice: "driver" },
  coffee: { place: "darshini", speaker: "coffee-seller", voice: "seller" },
  way: { place: "manju", speaker: "manju", voice: "driver" },
  house: { place: "lakshmi", speaker: "lakshmi", voice: "helper" },
  fruit: { place: "fruit-stall", speaker: "fruit-seller", voice: "fruit" },
  shop: { place: "grocery-shop", speaker: "shopkeeper", voice: "grocer" },
  bus: { place: "the-bus", speaker: "conductor", voice: "conductor" },
} satisfies Record<Scene, { place: TextId; speaker: TextId; voice: Voice }>;

export type Message =
  | { from: "them"; scene: Scene; line: Line; fare: number | null }
  | {
      from: "you";
      scene: Scene;
      line: Line;
      feedback: Feedback;
      /** Why it didn't work, if it didn't. */
      reason?: Meaning;
      /** It didn't use up a reply, so it isn't scored either. */
      isFree?: boolean;
    };

/** Everything written in Kannada in these messages, corrections included. */
export const romansIn = (messages: Message[]): string =>
  messages.map((message) => `${message.line.roman} ${message.from === "you" && "line" in message.feedback ? message.feedback.line.roman : ""}`).join(" ");
