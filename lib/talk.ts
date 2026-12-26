// What a conversation screen shows, and the shape of one answer. The rules in ride.ts and stall.ts fill these in,
// useTalk.ts runs them, and the components only draw them.

import type { Meaning } from "./explain.ts";
import type { Help } from "./help.ts";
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
  /** Its most useful words, by id. */
  hint: string[];
  /** The hint words that decide how much help there is, if that's not all of them. */
  unsure?: string[];
  /** Words they've used somewhere else before, to remind them. */
  reminder: string[] | null;
  /** The first reply of this conversation. */
  isFirst: boolean;
};

/** What the screen may show of it. line and words are never both there. */
export type ShownTask = Pick<Task, "goal" | "status" | "isFirst"> & {
  help: Help;
  /** Null while it's up to them. */
  line: Line | null;
  /** The words to show instead: the hint, and any they've never met. */
  words: Word[];
  reminder: Word[] | null;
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
  /** Rounds behind you, out of how many. */
  done: number;
  total: number;
  /** What's different this time. Only there until their first reply. */
  intro: Meaning | null;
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
  /** One more step of help. */
  getHelp: () => void;
};
