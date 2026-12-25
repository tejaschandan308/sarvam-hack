import { SarvamAIError } from "sarvamai";
import { negotiate, type GameState, type Move } from "../../../lib/negotiate.ts";
import { driverReply, transcribe, understand } from "../../../lib/sarvam.ts";
import { INTENTS, isFare, MAX_REPLIES, type Intent, type Line } from "../../../lib/scene.ts";

const AUDIO_TYPES = ["audio/webm", "audio/mp4", "audio/ogg", "audio/wav"];
const MAX_AUDIO_BYTES = 1_000_000;

export type TurnResult =
  | { heard: null }
  | { heard: Line & { intent: Intent; inKannada: boolean }; driver: Line; move: Move; state: GameState };

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const audio = form?.get("audio");
  const state = parseState(form?.get("state"));
  // Browsers add codec details, such as "audio/webm;codecs=opus".
  const type = audio instanceof Blob ? audio.type.split(";")[0] : "";
  if (!(audio instanceof Blob) || !state || !AUDIO_TYPES.includes(type) || audio.size > MAX_AUDIO_BYTES) {
    return Response.json({ error: "Something was wrong with that recording. Try again." }, { status: 400 });
  }

  try {
    const transcript = await transcribe(audio, type);
    if (!transcript) return Response.json({ heard: null } satisfies TurnResult);

    const { heard, line } = await understand(transcript, state.fare);
    const next = negotiate(state, heard);
    const driver = await driverReply(next.move, next.state.fare, line);
    return Response.json({
      heard: { ...line, intent: heard.intent, inKannada: heard.inKannada },
      driver,
      ...next,
    } satisfies TurnResult);
  } catch (error) {
    console.error("Turn failed", error);
    const status = error instanceof SarvamAIError ? error.statusCode : undefined;
    const message =
      status === 402
        ? "The Sarvam account is out of credits."
        : status === 429
          ? "Too many people are bargaining right now. Wait a few seconds and try again."
          : "That didn't go through. Try saying it again.";
    return Response.json({ error: message }, { status: 502 });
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
