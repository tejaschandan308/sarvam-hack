"use client";

import { useEffect, useState } from "react";
import { text } from "./explain.ts";
import { helpFor } from "./help.ts";
import { introTo, placeOf, recapOf, startingHelp, type Go } from "./journey.ts";
import { achieve, bestSoFar, newWords, say, useBest, useProgress, useSeen, visit } from "./learning.ts";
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
export function useTalk<T extends { heard: unknown }>({ scene, voice, url, fields, task, done, total, onAnswer, onMessages, onOver }: {
  scene: Scene;
  voice: VoicePlayer;
  /** Where replies go, and what goes with them. */
  url: string;
  fields: Record<string, string>;
  task: Task;
  done: number;
  total: number;
  onAnswer: (answer: T, help: ShownTask["help"]) => Answer;
  onMessages: (messages: Message[]) => void;
  /** They've said goodbye. */
  onOver?: () => void;
}) {
  const who = WHO[scene].voice;
  const events = useProgress();
  const best = useBest();
  const lesson = useLesson(voice, who, onOver);
  const [reaction, setReaction] = useState(WAITING);
  const [face, setFace] = useState<Face>(WAITING.first);
  /** The place as it was when they walked up, and what they've said since. */
  const [start, setStart] = useState(() => placeOf({}, scene));
  const [goes, setGoes] = useState<Go[]>([]);
  const { help, more, reset: resetHelp } = useHelp(task.id, startingHelp(best, scene, task.id, helpFor(events, task.unsure ?? task.hint)));
  const mic = useMic<T>({ url, fields, onStart: lesson.hush, onAnswer: take });
  const { round, result } = lesson;
  const isOn = round !== null;

  const isTalking = isOn && voice.now?.voice === who && voice.now.state === "playing";
  useEffect(() => {
    if (isTalking || lesson.failed) setFace(reaction.then);
  }, [isTalking, lesson.failed]);

  const isYourTurn = isOn && !round.isLast;
  const line = help === 2 ? task.line : null;
  // A word they've never met is always shown, because nobody can remember that.
  const fresh = isYourTurn ? newWords(task.line.roman) : [];
  const words = line ? [] : idsIn(task.line.roman).filter((id) => fresh.includes(id) || (help === 1 && task.hint.includes(id)));
  const reminder = help === 1 ? task.reminder : null;

  // Saying a word that's on the screen isn't remembering it, so this has to follow what's shown.
  useSeen(isOn ? [...idsIn(round.line.roman), ...(result ? wordsInResult(result) : [])] : [], round);
  useSeen(isYourTurn ? [...(line ? idsIn(line.roman) : words), ...(reminder ?? [])] : [], round);

  // Ready for "Hear it", so it plays right away.
  useEffect(() => {
    if (isYourTurn && line) loadClip(line.kannada, "tutor").catch(() => {});
  }, [isYourTurn, line?.kannada]);

  function take(answer: T) {
    const { next, result, reaction, messages, isDone, did, understood, needsHelp } = onAnswer(answer, help);
    if (did) {
      const isShown = help === 2 && did === task.id;
      const how = achieve(did, { isShown, isGuess: understood?.isGuess ?? false });
      setGoes((all) => [...all.filter(({ id }) => id !== did), { id: did, how }]);
    }
    if (understood) say(understood.transcript, { isGuess: understood.isGuess, isDone });
    onMessages(messages);
    setReaction(reaction);
    setFace(reaction.first);
    if (needsHelp) more();
    if (next) void lesson.begin(next, result, REACT_MS);
    else lesson.again(result);
  }

  async function hearLine() {
    if (!line) return;
    mic.setNotice(null);
    if ((await voice.play(line, "tutor")) === "failed") mic.setNotice(text("sound-failed-say"));
  }

  const talk: Talk = {
    scene,
    round,
    // A problem with the microphone is about now, and this is about the last answer.
    result: mic.notice ? null : result,
    isSilent: lesson.failed,
    done,
    total,
    intro: isOn && done === 0 && !result ? introTo(start, !events.some(({ kind }) => kind === "said")) : null,
    task: { goal: task.goal, status: task.status, isFirst: task.isFirst, help, line, words: words.map(word), reminder: reminder && reminder.map(word) },
    mic,
    face: mic.state === "idle" ? face : "listen",
    reaction,
    isTalking,
    speaking: voice.speaking,
    play: voice.play,
    stop: lesson.hush,
    hearThem: () => (voice.speaking === round?.line.kannada ? lesson.hush() : lesson.hear()),
    hearLine: () => void hearLine(),
    getHelp: more,
  };

  return {
    talk,
    /** How it went. It stays after they leave, for the ending. */
    recap: recapOf(scene, goes, start, placeOf(best, scene)),
    /** Starts from the first round. */
    begin(first: Round) {
      setStart(placeOf(bestSoFar(), scene));
      setGoes([]);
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
