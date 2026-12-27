"use client";

import { useEffect, useState } from "react";
import { wordsOf } from "./build.ts";
import { text } from "./explain.ts";
import { levelEnd, levelFor, takeawayOf, type Best, type Level } from "./journey.ts";
import { achieve, bestSoFar, pass, say, useBest, useSeen, visit } from "./learning.ts";
import { REACT_MS, WAITING, type Face } from "./reactions.ts";
import { WHO, type Message } from "./results.ts";
import type { Scene } from "./scene.ts";
import type { Answer, Result, Round, Talk, Task } from "./talk.ts";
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
export function useTalk<T extends { heard: unknown }>({ scene, voice, url, fields, task, done, total, onAnswer, picked, onMessages, onOver }: {
  scene: Scene;
  voice: VoicePlayer;
  /** Where replies go, and what goes with them. */
  url: string;
  fields: Record<string, string>;
  task: Task;
  done: number;
  total: number;
  /** level is the one they picked. isShown: the whole line was on the screen. */
  onAnswer: (answer: T, about: { level: Level; isShown: boolean }) => Answer;
  /** What the line they were given does when they can't say it now. */
  picked: () => T;
  onMessages: (messages: Message[]) => void;
  /** They've said goodbye. */
  onOver: () => void;
}) {
  const who = WHO[scene].voice;
  const best = useBest();
  const lesson = useLesson(voice, who, onOver);
  const tip = useTip();
  const [reaction, setReaction] = useState(WAITING);
  const [face, setFace] = useState<Face>(WAITING.first);
  /** The level they picked, how far they were when they walked up, and the lines they've got done since. */
  const [start, setStart] = useState<{ level: Level; best: Best }>({ level: 1, best: {} });
  const [goes, setGoes] = useState<string[]>([]);
  const { round, result } = lesson;
  const level = levelFor(best, scene, task.id, start.level);
  const { help, more, reset: resetHelp } = useHelp(task.id, STARTS[level]);
  const build = useBuild(task, round?.line);
  const mic = useMic<T>({ url, fields, onStart: lesson.hush, onAnswer: take });
  const isOn = round !== null;

  const isTalking = isOn && voice.now?.voice === who && voice.now.state === "playing";
  useEffect(() => {
    if (isTalking || lesson.failed) setFace(reaction.then);
  }, [isTalking, lesson.failed]);

  const isYourTurn = isOn && !round.isLast;
  const line = help === 2 ? task.line : null;
  const isBuilding = help === 1 && level === 2;
  const words = help === 1 && level === 3 ? wordsOf(task.line) : null;

  // Saying a word that's on the screen isn't remembering it, so this has to follow what's shown.
  useSeen(isOn ? [...idsIn(round.line.roman), ...(result ? wordsInResult(result) : [])] : [], round);
  useSeen(isYourTurn && help === 2 ? idsIn(task.line.roman) : [], round);
  useSeen(isYourTurn && help === 1 ? [...idsIn(task.line.roman), ...(isBuilding ? build.cards : [])] : [], round, true);

  // Ready before they're tapped, so they play right away.
  const clips = !isYourTurn ? [] : line ? [line.kannada] : words ? words.map(({ kannada }) => kannada) : isBuilding ? build.cards.map((id) => word(id).kannada) : [];
  useEffect(() => {
    for (const clip of clips) loadClip(clip, "tutor").catch(() => {});
  }, [clips.join()]);

  /** isSaid: out loud. Otherwise they couldn't speak, and it goes on as if they had. */
  function take(answer: T, isSaid = true) {
    const { next, result, reaction, messages, isDone, did, understood, needsHelp } = onAnswer(answer, { level: start.level, isShown: line !== null });
    if (did) {
      const isGiven = did === task.id;
      achieve(did, { level: isGiven ? level : levelFor(best, scene, did, start.level), isOwn: isSaid && !(isGiven && help === 2) });
      setGoes((all) => [...all.filter((id) => id !== did), did]);
    }
    if (!isSaid) pass();
    else if (understood) say(understood.transcript, { isGuess: understood.isGuess, isDone });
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

  /** On without speaking, as if they'd said the line. */
  function goOn() {
    lesson.hush();
    mic.setNotice(null);
    take(picked(), false);
  }

  const talk: Talk = {
    scene,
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
        slots: build.slots,
        words: build.cards.map(word),
        placed: build.placed,
        wrong: build.wrong,
        clues: build.clues,
        gone: build.gone,
        pick(id) {
          sayWord(id);
          build.place(id);
        },
        takeBack: build.takeBack,
        check: !build.isFull ? null : () => {
          if (build.check()) goOn();
        },
      },
      words,
      needsTip: tip.isNeeded && done === 0 && help === 2 && level === 1,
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
      if (line) void hearLine();
    },
    getHelp: help === 0 ? more : isBuilding && !build.isHinted ? build.showHint : null,
    goOn: isBuilding ? null : goOn,
    onWord: tip.tapped,
  };

  return {
    talk,
    /** What to look back on. It stays after they leave, for the ending. */
    summary: {
      takeaway: takeawayOf(scene, goes, start.level, best),
      level: levelEnd(scene, start.level, start.best, best),
    },
    /** Starts from the first round. */
    begin(first: Round, level: Level) {
      setStart({ level, best: bestSoFar() });
      setGoes([]);
      setReaction(WAITING);
      setFace(WAITING.first);
      resetHelp();
      build.reset();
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
