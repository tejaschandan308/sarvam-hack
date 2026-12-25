// All calls to Sarvam. Server only: this reads the API key.

import { SarvamAIClient } from "sarvamai";
import { DRIVER_LINES, type Heard, type Move } from "./negotiate.ts";
import { fillFare, INTENTS, type Intent, type Line } from "./scene.ts";

const CHAT_MODEL = "sarvam-105b-conversations";
const VOICES = { driver: "chetan_kn_conversation", tutor: "chaitra_kn_conversation" } as const;
export type Voice = keyof typeof VOICES;

export const isVoice = (value: unknown): value is Voice =>
  typeof value === "string" && Object.hasOwn(VOICES, value);

let cached: SarvamAIClient | undefined;
function client() {
  const apiSubscriptionKey = process.env.SARVAM_API_KEY;
  if (!apiSubscriptionKey) throw new Error("SARVAM_API_KEY is not set");
  return (cached ??= new SarvamAIClient({ apiSubscriptionKey, timeoutInSeconds: 20, maxRetries: 1 }));
}

export async function transcribe(audio: Blob, contentType: string): Promise<string> {
  const { transcript } = await client().speechToText.transcribe({
    // Sarvam rejects types with codec details, and the SDK sends the blob's own type.
    file: new File([audio], `reply.${contentType.split("/")[1]}`, { type: contentType }),
    model: "saaras:v4",
    // Kannada words come back in Kannada script, English and Hindi in Latin letters.
    mode: "codemix",
    language_code: "kn-IN",
    // No keyterms: with them, a silent recording comes back as "Koramangala".
  });
  // A muted mic comes back as this "hmm", which must not count as agreeing.
  return transcript.replace(/^ಹ್ಞೂ[.]?$/, "").trim();
}

export async function speak(text: string, voice: Voice): Promise<Buffer> {
  const { audios } = await client().textToSpeech.convert({
    text,
    language_code: "kn-IN",
    model: "bulbul:v4-flash",
    speaker: VOICES[voice],
    output_audio_codec: "mp3",
    speech_sample_rate: 24000,
    // Slower for phrases the learner is about to copy.
    pace: voice === "tutor" ? 0.85 : 1,
  });
  return Buffer.from(audios[0], "base64");
}

async function askForJson(
  system: string,
  user: string,
  properties: Record<string, unknown>,
  temperature: number,
): Promise<Record<string, unknown>> {
  const response = await client().chat.completionsV2({
    model: CHAT_MODEL,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    temperature,
    max_tokens: 400,
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "reply",
        strict: true,
        schema: {
          type: "object",
          properties,
          required: Object.keys(properties),
          additionalProperties: false,
        },
      },
    },
  });
  return JSON.parse(response.choices[0].message.content ?? "");
}

const UNDERSTAND = `A learner is bargaining in Kannada with an auto driver in Bengaluru, for a ride to Koramangala. You read a speech transcript of what the learner said and label it. The learner makes mistakes, so go by what they were trying to say.

Pick one intent:
- destination: says where they want to go
- ask_price: asks how much it costs
- too_costly: says the price is high
- ask_reduce: asks him to lower the price, without naming an amount
- offer: names an amount they will pay (put the number in "offer")
- meter: asks to go by the meter
- local: says they live here, travel this way daily, or know the usual fare
- walk_away: says no thanks, or that they will find another auto
- accept: agrees to the price or says let's go
- greeting: only a greeting or small talk
- other: anything else

If they name an amount they will pay, the intent is offer. "offer" is null unless they named an amount in rupees.
"roman" is the transcript in simple English letters, the way people type Kannada on WhatsApp. "english" is a short plain translation.`;

export async function understand(
  transcript: string,
  fare: number | null,
): Promise<{ heard: Heard; line: Line }> {
  if (!/\p{Script=Kannada}/u.test(transcript)) {
    return {
      heard: { intent: "other", offer: null, inKannada: false },
      line: { kannada: transcript, roman: transcript, english: transcript },
    };
  }
  const price = fare === null ? "He has not named a price yet." : `His current price: ${fare} rupees.`;
  const reply = await askForJson(
    UNDERSTAND,
    `${price}\nTranscript: ${transcript}`,
    {
      intent: { type: "string", enum: INTENTS },
      offer: { type: ["integer", "null"] },
      roman: { type: "string" },
      english: { type: "string" },
    },
    0,
  );
  return {
    heard: {
      intent: INTENTS.includes(reply.intent as Intent) ? (reply.intent as Intent) : "other",
      offer: typeof reply.offer === "number" ? reply.offer : null,
      inKannada: true,
    },
    line: { kannada: transcript, roman: String(reply.roman), english: String(reply.english) },
  };
}

const DRIVER = `You are Manjunath, an auto driver in Bengaluru, bargaining with a passenger at the roadside. You are witty and a bit dramatic, never rude or crude. You speak everyday Bengaluru Kannada, not bookish Kannada.

You get what the passenger said and a direction for your reply. Reply to what they actually said, and follow the direction. Say one or two short sentences, 12 words at most, simple enough for a beginner.

Write {fare} exactly like that wherever the fare goes. Never write any amount yourself.

"kannada" is your reply in Kannada script. "roman" is the same reply in simple English letters, the way people type Kannada on WhatsApp. "english" is what it means in plain English.`;

export async function driverReply(move: Move, fare: number | null, heard: Line): Promise<Line> {
  const example = DRIVER_LINES[move];
  const { direction, ...fallback } = example;
  const fill = (line: Line) => (fare === null ? line : fillFare(line, fare));
  try {
    const reply = await askForJson(
      DRIVER,
      `Passenger said: ${heard.kannada} (${heard.english})
Direction: ${direction}
Example of a good reply: ${JSON.stringify(fallback)}
Write your own reply, in the same style.`,
      { kannada: { type: "string" }, roman: { type: "string" }, english: { type: "string" } },
      0.6,
    );
    const line = {
      kannada: String(reply.kannada),
      roman: String(reply.roman),
      english: String(reply.english),
    };
    return fill(isUsable(line, fallback) ? line : fallback);
  } catch (error) {
    console.error("Driver reply failed, using the hand-written line", error);
    return fill(fallback);
  }
}

/** The fare must appear where it should, and nowhere may he invent a number. */
export function isUsable(line: Line, fallback: Line): boolean {
  const needsFare = fallback.kannada.includes("{fare}");
  return (
    /\p{Script=Kannada}/u.test(line.kannada) &&
    line.kannada.length <= 160 &&
    [line.kannada, line.roman, line.english].every(
      (text) => text.split("{fare}").length - 1 === (needsFare ? 1 : 0) && !/\p{Nd}/u.test(text),
    )
  );
}
