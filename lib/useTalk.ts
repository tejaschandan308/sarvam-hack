"use client";

import { useEffect, useState } from "react";
import { text } from "./explain.ts";
import { helpFor, type Help } from "./help.ts";
import { bankFor, frameOf, isGap, missingIn } from "./frame.ts";
import { placeOf, startingHelp, takeawayOf } from "./journey.ts";
import { achieve, bestSoFar, newWords, pass, say, useBest, useProgress, useSeen, visit } from "./learning.ts";
import { REACT_MS, WAITING, type Face } from "./reactions.ts";
import { WHO, type Message } from "./results.ts";
import type { Scene } from "./scene.ts";
import type { Answer, Result, Round, ShownTask, Talk, Task } from "./talk.ts";
import { useHelp } from "./useHelp.ts";
import { useLesson } from "./useLesson.ts";
import { useMic } from "./useMic.ts";
import { loadClip, type VoicePlayer } from "./useVoice.ts";
import { idsIn, word } from "./words.ts";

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
  onAnswer: (answer: T, help: ShownTask["help"]) => Answer;
  /** What the line they were given does when it's picked word by word instead of said. */
  picked: () => T;
  onMessages: (messages: Message[]) => void;
  /** They've said goodbye. */
  onOver: () => void;
}) {
  const who = WHO[scene].voice;
  const events = useProgress();
  const best = useBest();
  const lesson = useLesson(voice, who, onOver);
  const [reaction, setReaction] = useState(WAITING);
  const [face, setFace] = useState<Face>(WAITING.first);
  /** The place as it was when they walked up, and the lines they've got done since. */
  const [start, setStart] = useState(() => placeOf({}, scene));
  const [goes, setGoes] = useState<string[]>([]);
  /** The words they're picking, and how many they have. It closes by itself when the task changes. */
  const [bank, setBank] = useState<{ task: string; picked: number } | null>(null);
  const startsWith = startingHelp(best, scene, task.id, helpFor(events, task.hint));
  const { help: given, more, all, reset: resetHelp } = useHelp(task.id, startsWith);
  const mic = useMic<T>({ url, fields, onStart: lesson.hush, onAnswer: take });
  const { round, result } = lesson;
  const isOn = round !== null;

  const isTalking = isOn && voice.now?.voice === who && voice.now.state === "playing";
  useEffect(() => {
    if (isTalking || lesson.failed) setFace(reaction.then);
  }, [isTalking, lesson.failed]);

  const isYourTurn = isOn && !round.isLast;
  // A word they've never met is always shown, because nobody can remember that.
  const fresh = isYourTurn ? newWords(task.line.roman) : [];
  const missing = missingIn(task.line, task.hint).filter((id) => !fresh.includes(id));
  const least = missing.length === 0 ? 2 : fresh.length > 0 ? 1 : 0;
  const help = Math.max(given, least) as Help;

  // Only for a line that starts with a gap. Once it's all up to them, a hint is just what the words mean.
  const hasClue = startsWith === 1 && help === 1;

  // Picking puts the missing words back one at a time, whatever was there before.
  const toPick = missingIn(task.line, task.hint);
  const isPicking = isYourTurn && bank?.task === task.id;
  const isReady = isPicking && bank.picked === toPick.length;
  const line = isPicking ? (isReady ? task.line : null) : help === 2 ? task.line : null;
  const parts = line ? null : isPicking ? frameOf(task.line, toPick, { picked: bank.picked }) : help === 1 ? frameOf(task.line, missing, { hasClue }) : null;
  const words = isPicking && !isReady ? bankFor(task.line, toPick, round.line).filter((id) => !toPick.slice(0, bank.picked).includes(id)) : null;
  const shown = parts?.flatMap((part) => (isGap(part) ? part.filled : part)) ?? [];

  // Saying a word that's on the screen isn't remembering it, so this has to follow what's shown.
  useSeen(isOn ? [...idsIn(round.line.roman), ...(result ? wordsInResult(result) : [])] : [], round);
  useSeen(isYourTurn ? [...(line ? idsIn(line.roman) : shown.flatMap(({ roman }) => idsIn(roman))), ...(isPicking ? [...toPick, ...(words ?? [])] : hasClue ? missing : [])] : [], round);

  // Ready for "Hear it", so it plays right away.
  useEffect(() => {
    if (isYourTurn && line) loadClip(line.kannada, "tutor").catch(() => {});
  }, [isYourTurn, line?.kannada]);

  /** isSaid: out loud. Otherwise they picked the words. */
  function take(answer: T, isSaid = true) {
    const { next, result, reaction, messages, isDone, did, understood, needsHelp } = onAnswer(answer, help);
    if (did) {
      const isGiven = did === task.id;
      // Picked and never said is no more than having read it.
      achieve(did, {
        isShown: !isSaid || (isGiven && help === 2),
        isHelped: isGiven && (isPicking || shown.length > 0),
        isGuess: understood?.isGuess ?? false,
      });
      setGoes((all) => [...all.filter((id) => id !== did), did]);
    }
    if (!isSaid) pass();
    else if (understood) say(understood.transcript, { isGuess: understood.isGuess, isDone });
    setBank(null);
    onMessages(messages);
    setReaction(reaction);
    setFace(reaction.first);
    if (needsHelp) more();
    if (next) void lesson.begin(next, result, REACT_MS);
    else lesson.again(result);
  }

  function pick(id: string) {
    if (!isPicking || id !== toPick[bank.picked]) return false;
    setBank({ task: task.id, picked: bank.picked + 1 });
    return true;
  }

  async function hearLine() {
    mic.setNotice(null);
    if ((await voice.play(task.line, "tutor")) === "failed") mic.setNotice(text("sound-failed-say"));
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
    task: { goal: task.goal, status: task.status, isFirst: task.isFirst, help, line, parts, isFamiliar: task.isFamiliar && parts !== null && !isPicking },
    bank: {
      words: words?.map(word) ?? null,
      toggle: () => setBank(isPicking ? null : { task: task.id, picked: 0 }),
      pick,
      isReady,
      send() {
        lesson.hush();
        mic.setNotice(null);
        take(picked(), false);
      },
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
    getHelp() {
      setBank(null);
      if (parts) all();
      else more();
    },
    showLine() {
      setBank(null);
      all();
      void hearLine();
    },
  };

  return {
    talk,
    /** What to look back on. It stays after they leave, for the ending. */
    summary: { takeaway: takeawayOf(scene, goes, start, best), isAllKnown: placeOf(best, scene).isDone },
    /** Starts from the first round. */
    begin(first: Round) {
      setStart(placeOf(bestSoFar(), scene));
      setGoes([]);
      setBank(null);
      setReaction(WAITING);
      setFace(WAITING.first);
      resetHelp();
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
