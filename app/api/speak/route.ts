import { isVoice, speak } from "../../../lib/sarvam.ts";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const text = params.get("text")?.trim() ?? "";
  const voice = params.get("voice");
  if (!isVoice(voice) || text.length > 200 || !/\p{Script=Kannada}/u.test(text)) {
    return new Response("Bad request", { status: 400 });
  }
  try {
    const audio = await speak(text, voice);
    return new Response(new Uint8Array(audio), {
      headers: {
        "Content-Type": "audio/mpeg",
        // The same line always sounds the same, so don't pay for it twice.
        "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      },
    });
  } catch (error) {
    console.error("Text to speech failed", error);
    return new Response("Could not make the audio", { status: 502 });
  }
}
