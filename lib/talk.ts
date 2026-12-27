// What a conversation screen shows, and the shape of one answer. The rules in ride.ts and stall.ts fill these in,
// useTalk.ts runs them, and the components only draw them.

import type { Placed, Slot } from "./build.ts";
import type { Deal } from "./deal.ts";
import type { Meaning } from "./explain.ts";
import type { Level } from "./journey.ts";
import type { Fix } from "./mistakes.ts";
import type { Ending } from "./player.ts";
import type { Face, Reaction } from "./reactions.ts";
import type { Message } from "./results.ts";
import type { Voice } from "./sarvam.ts";
import type { Line, Scene } from "./scene.ts";
import type { Mic } from "./useMic.ts";
import type { Word } from "./words.ts";

/** One thing they say to you, with your answer right under it. */
export type Round = {
  /** Who says it. On an errand, the next round can be somewhere else. */
  scene: Scene;
  line: Line;
  /** They're only saying goodbye, so there's nothing to answer. */
  isLast?: boolean;
};

type Spellings = Pick<Line, "roman" | "kannada">;

/** How your last answer went. It sits above what they say back, so nothing stops the conversation. */
export type Result = {
  /** unheard: English, or nothing they could make out. It may not be your mistake, so it doesn't look like one. */
  kind: "correct" | "better" | "wrong" | "unheard";
  text: Meaning;
  /** Something else on the screen already says it, so it's only for screen readers. */
  isQuiet?: boolean;
  /** What it heard you say, when it didn't work. */
  said?: Spellings;
  /** A better way to say it, and the one thing to change, if it's only one. */
  line?: Line;
  fix?: Fix | null;
  /** How the sentence they just said is built. Quotes Kannada as [Meter haaki], so show it with quoting(). */
  pattern?: Meaning | null;
  /** Which of the good answers they gave, by its id. Null when it wasn't one. */
  reply?: string | null;
};

/** Your side of a round. */
export type Task = {
  /** Different for every round, so help starts again. */
  id: string;
  /** What to do, in your own language. */
  goal: Meaning;
  /** Something to know first, such as how many replies are left. */
  status: Meaning | null;
  /** A line that does it. */
  line: Line;
  /** The words that give it away, by id. In a long line, only these get cards. */
  hint: string[];
  /** The first reply of this conversation. */
  isFirst: boolean;
  /** For the cards: which answer the line is, other sentences that are just as good, and words worth having there too. */
  answer?: string;
  ways?: { words: string[]; reply: string }[];
  others?: string[];
};

/**
 * Where a round is, for anything that's drawn or animated from it.
 * asking: it's your turn. listening: you're speaking. checking: it's being worked out. accepted: your last answer worked.
 * retry: he understood, but it wasn't it. unheard: he couldn't make it out. complete: he's saying goodbye.
 */
export type Phase = "asking" | "listening" | "checking" | "accepted" | "retry" | "unheard" | "complete";

/** Everything the art, the motion and the sound need to follow a conversation. See docs/connect.md. */
export type Stage = {
  /** Goes up with every conversation, and turn with every good answer in it. Together they name an answer, so nothing is played twice. */
  session: number;
  turn: number;
  scene: Scene;
  /** Which round, by the id of its line. */
  round: string;
  phase: Phase;
  /** Which of the good answers they just gave. Null unless phase is accepted or complete. */
  reply: string | null;
  /** How they gave their last answer, right or wrong. Null before the first. */
  input: "voice" | "cards" | null;
  /** The line, or a hint, was on the screen when they did. */
  isHelped: boolean;
  /** Without the price until they've been told it. */
  deal: Deal;
  /** What's left to spend on an errand. Null anywhere else. */
  money: number | null;
};

/** What the screen may show of it. Only one of line, cards and words is ever there, and with none it's all up to them. */
export type ShownTask = Pick<Task, "goal" | "status" | "isFirst"> & {
  /** How this line is played. One they've never said is always shown first, whatever level they picked. */
  level: Level;
  /** All of it, to say. */
  line: Line | null;
  /** The line to put together from cards. */
  cards: Cards | null;
  /** After a hint on their own: its words and what they mean, but not in order. */
  words: Word[] | null;
  /** Say that words can be tapped. */
  needsTip: boolean;
};

/** Putting the line together. A wrong answer costs nothing. */
export type Cards = {
  /** While they're learning the line, all of it is there to put together. */
  whole: Line | null;
  slots: Slot[];
  /** All of them, also the ones already in the line. */
  words: Word[];
  /** By id, what's in each blank. */
  placed: Placed;
  /** Which blanks are about to be emptied, because it was checked and it's wrong. */
  wrong: number[];
  /** After a hint, what goes in each blank. */
  clues: Meaning[] | null;
  /** A wrong card that a hint took away, by id. */
  gone: string | null;
  /** Into the first empty blank, and says it. */
  pick: (id: string) => void;
  takeBack: (blank: number) => void;
  /** Gives it as their answer, or says it's wrong. Null until every blank is full. */
  check: (() => void) | null;
};

/** What one answer did. Working it out changes nothing yet. */
export type Answer = {
  /** What they say back. Null if they're still waiting for an answer to the same line. */
  next: Round | null;
  result: Result;
  reaction: Reaction;
  /** For the conversation in the menu. */
  messages: Message[];
  /** The round is over. */
  isDone: boolean;
  /** Which line's job they got done, by the id of its task. Null if none. */
  did: string | null;
  /** What was understood, to note the words in it. Null if nothing was. */
  understood: { transcript: string; isGuess: boolean } | null;
  /** The same thing is up next, so show a bit more of it. */
  needsHelp: boolean;
};

/** What anything with sound needs. Voices never overlap. */
export type Playback = {
  /** The Kannada being said now. */
  speaking: string | null;
  /** Plays a line, or stops it if it's the one playing. */
  play: (line: Pick<Line, "kannada">, voice: Voice) => Promise<Ending>;
  stop: () => void;
};

/** Everything on a conversation screen, and everything you can do there. */
export type Talk = Playback & {
  scene: Scene;
  /** Null before it starts and after you leave. */
  round: Round | null;
  result: Result | null;
  /** Their voice couldn't be played, so the line has to be read. */
  isSilent: boolean;
  /** They've said goodbye, and it won't carry on by itself. */
  isStuck: boolean;
  /** Rounds behind you, out of how many. */
  done: number;
  total: number;
  task: ShownTask;
  mic: Mic;
  face: Face;
  reaction: Reaction;
  /** Their voice is playing right now. */
  isTalking: boolean;
  /** Plays their line again, or stops it. */
  hearThem: () => void;
  /** Plays your line, or stops it. */
  hearLine: () => void;
  /** Shows what goes in each blank, or on their own, the words. It's all there in one go, so then it's null. */
  getHelp: (() => void) | null;
  /**
   * They can't speak now, so the rest of this conversation is cards and there's no microphone.
   * Null when they can already pick between the two.
   */
  quiet: { isOn: boolean; toggle: () => void } | null;
  /** They tapped a word to see what it means. */
  onWord: () => void;
  stage: Stage;
};
