import { errorMessage } from "../../../lib/request.ts";
import { isEmotion, react } from "../../../lib/sarvam.ts";

// The voice can take up to 90 seconds before we give up on it.
export const maxDuration = 100;

/** { reaction, emotionTag } in the driver's voice, as mp3. The X-Ms header says how long Sarvam took. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const reaction = typeof body?.reaction === "string" ? body.reaction.trim() : "";
  const emotion = body?.emotionTag ?? null;
  // Sarvam's limit is 500 characters with the emotion tag, and tags in the line itself would be acted out.
  const canSay = reaction.length <= 480 && /\p{Script=Kannada}/u.test(reaction) && !/[<>[\]]/.test(reaction);
  if (!canSay || (emotion !== null && !isEmotion(emotion))) {
    return Response.json({ error: "He can't say that line." }, { status: 400 });
  }

  const startedAt = performance.now();
  try {
    const clip = await react(reaction, emotion);
    return new Response(new Uint8Array(clip), {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
        "X-Ms": String(Math.round(performance.now() - startedAt)),
      },
    });
  } catch (error) {
    console.error("Live voice failed", error);
    return Response.json({ error: errorMessage(error) }, { status: 502 });
  }
}
