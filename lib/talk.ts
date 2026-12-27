// What a conversation screen shows, and the shape of one answer. The rules in ride.ts and stall.ts fill these in,
// useTalk.ts runs them, and the components only draw them.

import type { Meaning } from "./explain.ts";
import type { Help } from "./help.ts";
import type { Part } from "./frame.ts";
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
  /** The words that give it away, by id. They're left out of it once they've said it. */
  hint: string[];
  /** They've said those words to someone else before. */
  isFamiliar: boolean;
  /** The first reply of this conversation. */
  isFirst: boolean;
};

/** What the screen may show of it. line and parts are never both there, and with neither it's all up to them. */
export type ShownTask = Pick<Task, "goal" | "status" | "isFirst"> & {
  help: Help;
  /** All of it. */
  line: Line | null;
  /** All but the missing words. A gap may have a clue: how its words start. */
  parts: Part[] | null;
  /** They've said the missing part to someone else, which is worth telling them. */
  isFamiliar: boolean;
};

/** Picking the missing words instead of remembering them, or instead of speaking. */
export type Bank = {
  /** Null while it's closed. Picked words are gone from it. */
  words: Word[] | null;
  toggle: () => void;
  /** False if it's not the next word. That costs nothing. */
  pick: (id: string) => boolean;
  /** Every word is in. They can say the line now, or send it as it is. */
  isReady: boolean;
  send: () => void;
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
  bank: Bank;
  mic: Mic;
  face: Face;
  reaction: Reaction;
  /** Their voice is playing right now. */
  isTalking: boolean;
  /** Plays their line again, or stops it. */
  hearThem: () => void;
  /** Plays your line, or stops it. */
  hearLine: () => void;
  /** One more step of help, or the whole line if part of it is there. */
  getHelp: () => void;
  /** Shows the whole line and says it. */
  showLine: () => void;
};
