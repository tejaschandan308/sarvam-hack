"use client";

import { useEffect, useState } from "react";
import { wordsOf } from "./build.ts";
import type { Deal } from "./deal.ts";
import { text } from "./explain.ts";
import { cluesOf, levelEnd, levelFor, takeawayOf, type Best, type Level } from "./journey.ts";
import { achieve, bestSoFar, moveTo, pass, say, useBest, useSeen, useVisits, visit } from "./learning.ts";
import type { Spot } from "./neighbourhoods.ts";
import { REACT_MS, WAITING, type Face } from "./reactions.ts";
import { WHO, type Message } from "./results.ts";
import type { Scene } from "./scene.ts";
import type { Answer, Phase, Result, Round, Stage, Talk, Task } from "./talk.ts";
import { useBuild } from "./useBuild.ts";
import { useHelp } from "./useHelp.ts";
import { useLesson } from "./useLesson.ts";
import { useMic } from "./useMic.ts";
import { useTip } from "./useTip.ts";
import { loadClip, type VoicePlayer } from "./useVoice.ts";
import { idsIn, word } from "./words.ts";

/** What each level starts a line with: all of it, some of it, or only what to do. */
const STARTS = { 1: 2, 2: 1, 3: 0 } as const;

/**
 * Runs one conversation: the voices, the microphone, the help, the reactions and what gets noted. What an answer
 * means is up to onAnswer. The screen gets talk, and nothing on it has to know any of this.
 */
export function useTalk<T extends { heard: unknown }>({ spot, scene, voice, url, fields, task, clues, deal, money, done, total, onAnswer, picked, onMessages, onOver }: {
  /** What it's part of. On an errand, scene changes along the way. */
  spot: Spot;
  /** Where this round is. */
  scene: Scene;
  voice: VoicePlayer;
  /** Where replies go, and what goes with them. */
  url: string;
  fields: Record<string, string>;
  task: Task;
  /** The words that give the line away. */
  clues: string[];
  deal: Deal;
  /** What's left to spend. Null when nobody is counting. */
  money: number | null;
  done: number;
  total: number;
  /** level is the one they picked. isShown: the whole line was on the screen. */
  onAnswer: (answer: T, about: { level: Level; isShown: boolean }) => Answer;
  /** What the line they put together does when they can't say it now. reply is which good answer it was. */
  picked: (reply: string) => T;
  onMessages: (messages: Message[]) => void;
  /** They've said goodbye. */
  onOver: () => void;
}) {
  const best = useBest();
  const errands = useVisits().errand;
  const lesson = useLesson(voice, onOver);
  const tip = useTip();
  const [reaction, setReaction] = useState(WAITING);
  const [face, setFace] = useState<Face>(WAITING.first);
  /** The level they picked, how far they were when they walked up, and the lines they've got done since. */
  const [start, setStart] = useState<{ level: Level; best: Best }>({ level: 1, best: {} });
  const [goes, setGoes] = useState<string[]>([]);
  /** For the art and the sound: which conversation this is, how many good answers there were, and how the last one was given. */
  const [last, setLast] = useState<Pick<Stage, "session" | "turn" | "input" | "isHelped">>({ session: 0, turn: 0, input: null, isHelped: false });
  const { round, result } = lesson;
  /** After the last answer, it's whoever is saying goodbye. */
  const at = round?.scene ?? scene;
  const who = WHO[at].voice;
  const level = levelFor(best, scene, task.id, start.level);
  const { help, more, reset: resetHelp } = useHelp(task.id, STARTS[level]);
  const build = useBuild(task, round?.line);
  /** They can't speak now. It lasts until they say they can, or the conversation is over. */
  const [isQuiet, setQuiet] = useState(false);
  const mic = useMic<T>({ url, fields, onStart: lesson.hush, onAnswer: take });
  const isOn = round !== null;

  const isTalking = isOn && voice.now?.voice === who && voice.now.state === "playing";
  useEffect(() => {
    if (isTalking || lesson.failed) setFace(reaction.then);
  }, [isTalking, lesson.failed]);

  const isYourTurn = isOn && !round.isLast;
  const whole = help === 2 ? task.line : null;
  const isBuilding = isQuiet || (help === 1 && level === 2);
  const line = isBuilding ? null : whole;
  const words = !isBuilding && help === 1 ? wordsOf(task.line) : null;
  const cards = isBuilding ? build.cards : [];

  // Saying a word that's on the screen isn't remembering it, so this has to follow what's shown.
  useSeen(isOn ? [...idsIn(round.line.roman), ...(result ? wordsInResult(result) : [])] : [], round);
  const isShown = whole !== null;
  const shown = isYourTurn && (help > 0 || isBuilding) ? [...idsIn(task.line.roman), ...cards] : [];
  useSeen(isShown ? shown : [], round);
  useSeen(isShown ? [] : shown, round, true);

  // Ready before they're tapped, so they play right away.
  const clips = !isYourTurn ? [] : line ? [line.kannada] : words ? words.map(({ kannada }) => kannada) : cards.map((id) => word(id).kannada);
  useEffect(() => {
    for (const clip of clips) loadClip(clip, "tutor").catch(() => {});
  }, [clips.join()]);

  /** isSaid: out loud. Otherwise it came from cards, and it goes on as if they had. */
  function take(answer: T, isSaid = true) {
    const { next, result, reaction, messages, isDone, did, understood, needsHelp } = onAnswer(answer, { level: start.level, isShown });
    if (did) {
      const isGiven = did === task.id;
      achieve(did, { level: isGiven ? level : levelFor(best, scene, did, start.level), isOwn: isSaid && !(isGiven && isShown), clues: isGiven ? clues : cluesOf(scene, did) });
      setGoes((all) => [...all.filter((id) => id !== did), did]);
    }
    setLast(({ session, turn }) => ({ session, turn: turn + (next && result.kind !== "wrong" && result.kind !== "unheard" ? 1 : 0), input: isSaid ? "voice" : "cards", isHelped: help > 0 || isBuilding }));
    if (!isSaid) pass();
    else if (understood) say(understood.transcript, { isGuess: understood.isGuess, isDone });
    if (next) moveTo(next.scene);
    onMessages(messages);
    setReaction(reaction);
    setFace(reaction.first);
    // On their own, the words come by themselves when it didn't work.
    if (needsHelp && help === 0) more();
    if (next) void lesson.begin(next, result, REACT_MS);
    else lesson.again(result);
  }

  async function hearLine() {
    mic.setNotice(null);
    if ((await voice.play(task.line, "tutor")) === "failed") mic.setNotice(text("sound-failed-say"));
  }

  /** A card. If the sound doesn't work, it can still be read. */
  const sayWord = (id: string) => void voice.say(word(id).kannada, "tutor");

  /** They put the line together. If it's right it's their answer, as if they'd said it. */
  function check() {
    lesson.hush();
    mic.setNotice(null);
    const reply = build.check();
    if (reply !== null) take(picked(reply), false);
    // He shakes his head, and keeps the face he had.
    else {
      setLast((was) => ({ ...was, input: "cards", isHelped: true }));
      setReaction({ ...reaction, gesture: "shake" });
    }
  }

  function toggleQuiet() {
    mic.setNotice(null);
    setQuiet(!isQuiet);
  }

  const how = mic.notice ? "unheard" : build.isWrong ? "wrong" : result?.kind;
  const phase: Phase = round?.isLast ? "complete"
    : mic.state === "thinking" ? "checking"
    : mic.state !== "idle" ? "listening"
    : how === "wrong" ? "retry"
    : how === "unheard" ? "unheard"
    : how ? "accepted" : "asking";

  const talk: Talk = {
    scene: at,
    stage: { ...last, scene: at, round: task.id, phase, reply: (phase === "accepted" || phase === "complete") && result?.reply || null, deal, money },
    round,
    // A problem with the microphone is about now, and this is about the last answer.
    result: mic.notice ? null : result,
    isSilent: lesson.failed,
    isStuck: lesson.isStuck,
    done,
    total,
    task: {
      goal: task.goal,
      status: task.status,
      isFirst: task.isFirst,
      level,
      line,
      cards: !isBuilding ? null : {
        whole,
        slots: build.slots,
        words: build.cards.map(word),
        placed: build.placed,
        wrong: build.wrong,
        clues: build.clues,
        gone: build.gone,
        pick(id) {
          if (build.isWrong) return;
          sayWord(id);
          build.place(id);
        },
        takeBack: build.takeBack,
        check: build.isFull ? check : null,
      },
      words,
      needsTip: tip.isNeeded && done === 0 && isShown && level === 1,
    },
    mic,
    face: mic.state === "idle" ? face : "listen",
    reaction,
    isTalking,
    speaking: voice.speaking,
    play: voice.play,
    stop: lesson.hush,
    hearThem: () => (voice.speaking === round?.line.kannada ? lesson.hush() : lesson.hear()),
    hearLine: () => {
      if (whole) void hearLine();
    },
    getHelp: isBuilding ? (isShown || build.isHinted ? null : build.showHint) : help === 0 ? more : null,
    quiet: isQuiet || !isBuilding ? { isOn: isQuiet, toggle: toggleQuiet } : null,
    onWord: tip.tapped,
  };

  return {
    talk,
    /** What to look back on. It stays after they leave, for the ending. */
    summary: {
      takeaway: takeawayOf(spot, goes, start.level, best, errands),
      /** Null after an errand, which has no levels. */
      level: spot === "errand" ? null : levelEnd(spot, start.level, start.best, best),
    },
    /** Starts from the first round. */
    begin(first: Round, level: Level) {
      setStart({ level, best: bestSoFar() });
      setGoes([]);
      setLast(({ session }) => ({ session: session + 1, turn: 0, input: null, isHelped: false }));
      setReaction(WAITING);
      setFace(WAITING.first);
      resetHelp();
      build.reset();
      setQuiet(false);
      tip.check();
      void lesson.begin(first);
    },
    /** Leaves, whatever is going on. */
    end() {
      lesson.end();
      mic.reset();
      visit(null);
    },
  };
}

/** Every word a result shows. What it heard you say doesn't count, because that came from you. */
const wordsInResult = ({ line, fix, pattern }: Result): string[] => [
  ...(line ? idsIn(line.roman) : []),
  ...(fix?.word ? idsIn(fix.word.roman) : []),
  ...[...(pattern?.en ?? "").matchAll(/\[([^\]]+)\]/g)].flatMap(([, quoted]) => idsIn(quoted)),
];
