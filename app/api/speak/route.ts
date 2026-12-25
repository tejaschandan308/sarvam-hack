import { spend } from "../../../lib/limits.ts";
import { isVoice, speak, type Voice } from "../../../lib/sarvam.ts";

const canSpeak = (text: string) => text.length <= 200 && /\p{Script=Kannada}/u.test(text);

/** ?text=…&voice=driver, at the voice's usual pace. A GET, so the clip can be cached. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const text = params.get("text")?.trim() ?? "";
  const voice = params.get("voice");
  if (!isVoice(voice) || !canSpeak(text)) return new Response("Bad request", { status: 400 });
  if (!(await spend(request, "letters", text.length))) return new Response("Limit reached", { status: 429 });
  // The same line always sounds the same, so don't pay for it twice.
  return audio(text, voice, undefined, "public, max-age=31536000, s-maxage=31536000, immutable");
}

/** { text, pace } in the driver's voice. The game doesn't use this yet, so the public site doesn't have it. */
export async function POST(request: Request) {
  if (process.env.VERCEL_ENV === "production") return new Response("Not found", { status: 404 });
  const body = await request.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const pace = body?.pace ?? 1;
  if (!canSpeak(text) || typeof pace !== "number" || pace < 0.5 || pace > 2) {
    return new Response("Bad request", { status: 400 });
  }
  return audio(text, "driver", pace, "no-store");
}

async function audio(text: string, voice: Voice, pace: number | undefined, cache: string) {
  try {
    const clip = await speak(text, voice, pace);
    return new Response(new Uint8Array(clip), {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": cache },
    });
  } catch (error) {
    console.error("Text to speech failed", error);
    return new Response("Could not make the audio", { status: 502 });
  }
}
