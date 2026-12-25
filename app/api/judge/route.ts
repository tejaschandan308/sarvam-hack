import type { Beat } from "../../../lib/beat.ts";
import { bargaining, judge, type Turn, type Verdict } from "../../../lib/judge.ts";
import { errorMessage } from "../../../lib/request.ts";

export type JudgeResult = Verdict | { error: string };

export async function POST(request: Request) {
  const turn = parseTurn(await request.json().catch(() => null));
  if (!turn) return Response.json({ error: "Something was wrong with that reply. Try again." }, { status: 400 });

  const startedAt = performance.now();
  try {
    return Response.json((await judge(turn)) satisfies JudgeResult);
  } catch (error) {
    console.error("Judging failed", error);
    return Response.json({ error: errorMessage(error) }, { status: 502 });
  } finally {
    console.log(`Judged in ${Math.round(performance.now() - startedAt)} ms`);
  }
}

const isText = (value: unknown): value is string =>
  typeof value === "string" && value.trim() !== "" && value.length <= 300;
const isCount = (value: unknown, max: number): value is number =>
  Number.isInteger(value) && Number(value) >= 0 && Number(value) <= max;
const isLine = (value: any) => isText(value?.kn) && isText(value?.latin) && isText(value?.en);

function parseTurn(value: any): Turn | null {
  const { beat, transcript, fare, patience } = value ?? {};
  const valid = isBeat(beat) && isText(transcript) && isCount(fare, 10_000) && isCount(patience, 3);
  return valid ? { beat, transcript, setting: bargaining(fare, patience) } : null;
}

function isBeat(value: any): value is Beat {
  const { character, replies, reactionHints } = value ?? {};
  return (
    isLine(character) &&
    Array.isArray(replies) &&
    replies.length >= 1 &&
    replies.length <= 8 &&
    replies.every(
      (reply) =>
        isLine(reply) &&
        isText(reply.id) &&
        reply.id !== "none" &&
        (reply.fareDelta === undefined || Number.isInteger(reply.fareDelta)),
    ) &&
    new Set(replies.map((reply) => reply.id)).size === replies.length &&
    Array.isArray(reactionHints) &&
    reactionHints.length <= 8 &&
    reactionHints.every(isText)
  );
}
