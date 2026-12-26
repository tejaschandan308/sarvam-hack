import { isLanguage } from "../../../lib/explain.ts";
import { driverLine, guide, isFree, negotiate, whyHeLeft, type Exit, type GameState, type Move } from "../../../lib/negotiate.ts";
import { spend } from "../../../lib/limits.ts";
import { BAD_RECORDING, errorMessage, NO_MORE_TODAY, readAudio } from "../../../lib/request.ts";
import { check, misheard, transcribe, understand } from "../../../lib/sarvam.ts";
import { INTENTS, isFare, MAX_REPLIES, PHRASES, type Line } from "../../../lib/scene.ts";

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

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const recording = readAudio(form);
  const state = parseState(form?.get("state"));
  const picked = form?.get("language");
  const language = isLanguage(picked) ? picked : "en";
  if (!recording || !state) return Response.json({ error: BAD_RECORDING }, { status: 400 });
  if (!(await spend(request, "turns"))) return Response.json({ error: NO_MORE_TODAY }, { status: 429 });

  try {
    const { heard: transcript, verbatim } = await transcribe(recording.audio, recording.type);
    if (!transcript) return Response.json({ heard: null } satisfies TurnResult);

    const [understood, checked, guess] = await Promise.all([
      understand(transcript, state.fare, language),
      check(verbatim, language),
      misheard(transcript),
    ]);
    // Small talk is a fair start, but once he has named a price it gets them nowhere.
    const isStuck = ({ heard }: typeof understood) =>
      isFree(negotiate(state, heard).move) || (heard.intent === "greeting" && state.fare !== null);
    // Only guess when stuck, so a real sentence is never swapped for a phrase.
    const guessed = guess !== null && isStuck(understood);
    const { heard, line } = guessed
      ? { heard: { intent: guess.intent, offer: null, inKannada: true }, line: guess }
      : understood;
    const next = negotiate(state, heard);

    let feedback: Feedback = { kind: "unchecked" };
    if (guessed) {
      feedback = { kind: "correct" };
    } else if (isStuck(understood)) {
      const phrase = PHRASES.find((p) => p.intent === heard.intent) ?? guide(state);
      feedback = { kind: "retry", line: phrase };
    } else if (checked) {
      feedback = checked.correct ? { kind: "correct" } : { kind: "better", line: checked.better };
    }
    return Response.json({
      heard: line,
      spoken: guessed ? "" : verbatim,
      isGuess: guessed,
      inKannada: heard.inKannada,
      feedback,
      driver: isFree(next.move) ? null : driverLine(next.move, next.state.fare),
      state: next.state,
      move: next.move,
      exit: whyHeLeft(state, heard, next.state),
    } satisfies TurnResult);
  } catch (error) {
    console.error("Turn failed", error);
    return Response.json({ error: errorMessage(error) }, { status: 502 });
  }
}

function parseState(value: unknown): GameState | null {
  if (typeof value !== "string") return null;
  try {
    const { fare, used, repliesLeft, status } = JSON.parse(value);
    const valid =
      status === "playing" &&
      (fare === null || isFare(fare)) &&
      Array.isArray(used) &&
      used.length <= INTENTS.length &&
      used.every((intent) => INTENTS.includes(intent)) &&
      Number.isInteger(repliesLeft) &&
      repliesLeft >= 1 &&
      repliesLeft <= MAX_REPLIES;
    return valid ? { fare, used, repliesLeft, status } : null;
  } catch {
    return null;
  }
}
