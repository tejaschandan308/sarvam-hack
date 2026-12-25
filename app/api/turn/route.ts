import { negotiate, suggest, whyHeLeft, type Exit, type GameState, type Move } from "../../../lib/negotiate.ts";
import { spend } from "../../../lib/limits.ts";
import { BAD_RECORDING, errorMessage, readAudio } from "../../../lib/request.ts";
import { check, driverReply, misheard, transcribe, understand } from "../../../lib/sarvam.ts";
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
      inKannada: boolean;
      feedback: Feedback;
      driver: Line;
      state: GameState;
      /** What he did, so the screen can show the right face. */
      move: Move;
      exit: Exit | null;
    };

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const recording = readAudio(form);
  const state = parseState(form?.get("state"));
  if (!recording || !state) return Response.json({ error: BAD_RECORDING }, { status: 400 });
  if (!(await spend(request, "turns"))) {
    return Response.json({ error: "No more rides today. Come back tomorrow." }, { status: 429 });
  }

  try {
    const { heard: transcript, verbatim } = await transcribe(recording.audio, recording.type);
    if (!transcript) return Response.json({ heard: null } satisfies TurnResult);

    const [understood, checked, guess] = await Promise.all([
      understand(transcript, state.fare),
      check(verbatim),
      misheard(transcript),
    ]);
    // Small talk is a fair start, but once he has named a price it gets them nowhere.
    const isStuck = ({ heard }: typeof understood) =>
      !heard.inKannada || heard.intent === "other" || (heard.intent === "greeting" && state.fare !== null);
    // Only guess when stuck, so a real sentence is never swapped for a phrase.
    const guessed = guess !== null && isStuck(understood);
    const { heard, line } = guessed
      ? { heard: { intent: guess.intent, offer: null, inKannada: true }, line: guess }
      : understood;
    const next = negotiate(state, heard);
    const driver = await driverReply(next.move, next.state.fare, line);

    let feedback: Feedback = { kind: "unchecked" };
    if (guessed) {
      feedback = { kind: "correct" };
    } else if (isStuck(understood)) {
      const phrase = PHRASES.find((p) => p.intent === heard.intent) ?? suggest(state)[0];
      feedback = { kind: "retry", line: phrase };
    } else if (checked) {
      feedback = checked.correct ? { kind: "correct" } : { kind: "better", line: checked.better };
    }
    return Response.json({
      heard: line,
      inKannada: heard.inKannada,
      feedback,
      driver,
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
