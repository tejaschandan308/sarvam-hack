// All calls to Sarvam. Server only: this reads the API key.

import { SarvamAIClient, SarvamAIError } from "sarvamai";
import { LANGUAGES, type Language } from "./explain.ts";
import type { Heard } from "./negotiate.ts";
import { INTENTS, PHRASES, type Intent, type Line, type Phrase } from "./scene.ts";

const CHAT_MODEL = "sarvam-105b-conversations";
// Checks the learner's grammar and spots misheard phrases. It did better on both than Sarvam's own chat models.
const JUDGE_MODEL = "gemma4";
/** Every speaker the game uses. Swap one here, then make its saved audio again. */
const VOICES = {
  driver: "chetan_kn_conversation",
  tutor: "chaitra_kn_conversation",
  /** The older man at the coffee stall. */
  seller: "prajwal_kn_narration",
  /** Lakshmi, who helps at home. */
  helper: "sahana_kn_customer",
  fruit: "yashas_kn_sales",
  grocer: "spoorthi_kn_customer",
  conductor: "manjunath_kn_ivr",
} as const;
export type Voice = keyof typeof VOICES;

export const isVoice = (value: unknown): value is Voice =>
  typeof value === "string" && Object.hasOwn(VOICES, value);

/** A turn makes two calls in a row, and the browser waits 30 seconds for both. */
const SLOWEST_S = 12;

let cached: SarvamAIClient | undefined;
function client() {
  const apiSubscriptionKey = process.env.SARVAM_API_KEY;
  if (!apiSubscriptionKey) throw new Error("SARVAM_API_KEY is not set");
  return (cached ??= new SarvamAIClient({ apiSubscriptionKey, timeoutInSeconds: SLOWEST_S, maxRetries: 1 }));
}

/** What they said, in English letters. */
export async function listen(audio: Blob, contentType: string, keyterms: string[]): Promise<string> {
  const { transcript } = await client().speechToText.transcribe({
    file: asFile(audio, contentType),
    model: "saaras:v4",
    mode: "translit",
    language_code: "kn-IN",
    // Careful: with keyterms, silence and street noise can come back as one of the phrases.
    ...(keyterms.length > 0 && { keyterms }),
  });
  // A muted mic comes back as "Aa."
  return transcript.replace(/^Aa\.?$/, "").trim();
}

/** Sarvam rejects types with codec details, and the SDK sends the blob's own type. */
const asFile = (audio: Blob, contentType: string) =>
  new File([audio], `reply.${contentType.split("/")[1]}`, { type: contentType });

export type Transcripts = { heard: string; verbatim: string };

/**
 * Two versions of the same reply. "heard" puts Kannada in Kannada script and English in
 * Latin letters, but tidies up mistakes. "verbatim" keeps the mistakes, but writes English
 * in Kannada script too.
 */
export async function transcribe(audio: Blob, contentType: string): Promise<Transcripts> {
  const [heard, verbatim] = await Promise.all([run(audio, contentType, "codemix"), wordForWord(audio, contentType)]);
  return { heard, verbatim };
}

/** All of it in Kannada script, mistakes and English included. Empty if it fails, because a turn can do without it. */
export const wordForWord = (audio: Blob, contentType: string): Promise<string> =>
  run(audio, contentType, "verbatim").catch((error) => {
    console.error("Verbatim transcript failed", error);
    return "";
  });

async function run(audio: Blob, contentType: string, mode: "codemix" | "verbatim"): Promise<string> {
  const { transcript } = await client().speechToText.transcribe({
    file: asFile(audio, contentType),
    model: "saaras:v4",
    mode,
    language_code: "kn-IN",
    // No keyterms: with them, a silent recording comes back as "Koramangala".
  });
  // A muted mic comes back as this "hmm", which must not count as agreeing.
  return transcript.replace(/^ಹ್ಞೂ[.]?$/, "").trim();
}

// Slower for phrases the learner is about to copy.
const USUAL_PACE = { driver: 1, tutor: 0.85, seller: 1, helper: 1, fruit: 1, grocer: 1, conductor: 1 } as const;

/** Spoken Kannada as mp3. pace runs from 0.5 to 2. */
export async function speak(text: string, voice: Voice, pace: number = USUAL_PACE[voice]): Promise<Buffer> {
  const { audios } = await client().textToSpeech.convert({
    text,
    language_code: "kn-IN",
    model: "bulbul:v4-flash",
    // The SDK doesn't list the voices Sarvam added in December 2026 yet.
    speaker: VOICES[voice] as typeof VOICES.driver,
    output_audio_codec: "mp3",
    speech_sample_rate: 24000,
    pace,
  });
  return Buffer.from(audios[0], "base64");
}

// Steps in if Sarvam ever turns down the usual voice. A Hindi one, because no other Kannada voice is a man's.
const BACKUP_DRIVER = "kabir_hi_conversational";

const FEELINGS = {
  happy: "<happy> ",
  angry: "<angry> ",
  confused: "<confused> ",
  sigh: "[SIGH] ",
  laugh: "[LAUGH] ",
} as const;
export type Emotion = keyof typeof FEELINGS;

export const isEmotion = (value: unknown): value is Emotion =>
  typeof value === "string" && Object.hasOwn(FEELINGS, value);

/** The driver's voice with feeling, as mp3. Its model name comes from the environment, because it isn't public. */
export async function react(reaction: string, emotion: Emotion | null): Promise<Buffer> {
  const model = process.env.SARVAM_EXPRESSIVE_MODEL;
  if (!model) throw new Error("SARVAM_EXPRESSIVE_MODEL is not set");
  const say = async (speaker: string) => {
    // Streaming, because the whole clip arrives sooner than from the plain endpoint.
    const clip = await client().textToSpeech.convertStream(
      {
        text: (emotion ? FEELINGS[emotion] : "") + reaction,
        language_code: "kn-IN",
        model: model as "bulbul:v4-flash",
        speaker: speaker as typeof VOICES.driver,
        output_audio_codec: "mp3",
      },
      { timeoutInSeconds: 90 },
    );
    return Buffer.from(await clip.arrayBuffer());
  };
  try {
    return await say(VOICES.driver);
  } catch (error) {
    if (!(error instanceof SarvamAIError && error.statusCode === 400 && /speaker/i.test(error.message))) throw error;
    const clip = await say(BACKUP_DRIVER);
    console.warn(`${VOICES.driver} was turned down, so ${BACKUP_DRIVER} spoke instead`);
    return clip;
  }
}

/**
 * Lines sent together give each other context, which short ones need. Null if they came back joined up,
 * because then nobody can tell which is which.
 */
export async function translate(lines: string[], to: string, from = "en-IN"): Promise<string[] | null> {
  const { translated_text } = await client().text.translate({
    input: lines.join("\n"),
    // The other model, mayura:v1, sounds more casual, but it made things up in our lines.
    model: "sarvam-translate:v1",
    source_language_code: from as "en-IN",
    // Manju and the coffee seller are men. Without this, they sometimes talk as women.
    speaker_gender: "Male",
    target_language_code: to as "hi-IN",
  }, { timeoutInSeconds: 30 });
  const translated = translated_text.split("\n").map((line) => line.trim()).filter(Boolean);
  return translated.length === lines.length ? translated : null;
}

export type Model = typeof CHAT_MODEL | typeof JUDGE_MODEL | "sarvam-105b";

export async function askForJson(
  model: Model,
  system: string,
  user: string,
  properties: Record<string, unknown>,
  temperature: number,
): Promise<Record<string, unknown>> {
  const response = await client().chat.completionsV2({
    model,
    // Null stops these two thinking first, which is too slow here. The SDK's types don't list it.
    ...(model !== CHAT_MODEL && { reasoning_effort: null as unknown as undefined }),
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

/** Asks the usual model, and the bigger one only if the answer is broken. A reply shouldn't be lost over that. */
async function askEither(...question: DropFirst<Parameters<typeof askForJson>>): Promise<Record<string, unknown>> {
  try {
    return await askForJson(CHAT_MODEL, ...question);
  } catch (error) {
    // Anything else, such as no credits, would fail again.
    if (!(error instanceof SyntaxError)) throw error;
    console.error(`${CHAT_MODEL} gave an unusable answer`);
    return askForJson("sarvam-105b", ...question);
  }
}
type DropFirst<T extends unknown[]> = T extends [unknown, ...infer Rest] ? Rest : never;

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

If they name an amount they will pay, the intent is offer. "offer" is null unless they named an amount in rupees. "Rupaayi kodteeni" or "ishtu kodteeni" without a number means the number was misheard: the intent is offer and "offer" is null, so never fill in his price. Agreeing first, as in "sari, kodteeni", is accept.
"roman" is the transcript in simple English letters, the way people type Kannada on WhatsApp. "meaning" is a short plain translation into {language}.`;

export async function understand(
  transcript: string,
  fare: number | null,
  language: Language,
): Promise<{ heard: Heard; line: Line }> {
  const inKannada = isKannada(transcript);
  const price = fare === null ? "He has not named a price yet." : `His current price: ${fare} rupees.`;
  const reply = await askEither(
    UNDERSTAND.replace("{language}", LANGUAGES[language].english),
    `${price}\nTranscript: ${transcript}`,
    {
      intent: { type: "string", enum: INTENTS },
      offer: { type: ["integer", "null"] },
      roman: { type: "string" },
      meaning: { type: "string" },
    },
    0,
  );
  return {
    heard: {
      intent: INTENTS.includes(reply.intent as Intent) ? (reply.intent as Intent) : "other",
      offer: typeof reply.offer === "number" ? reply.offer : null,
      inKannada,
    },
    line: {
      kannada: transcript,
      // The model turns English into Kannada here, which isn't what they said.
      roman: inKannada ? String(reply.roman) : transcript,
      meaning: { [language]: String(reply.meaning) },
    },
  };
}

// Offers are left out: a price has to be heard properly, never guessed.
const GUESSABLE = PHRASES.filter((phrase) => phrase.intent !== "offer");

const MISHEARD = `Speech recognition wrote down what a beginner in Kannada said to an auto driver, and it often mishears. It splits words in the wrong place and swaps in English words or names that sound close. Decide if the transcript is a misheard version of one of these phrases:
${GUESSABLE.map((phrase) => `- ${phrase.intent}: ${phrase.roman}`).join("\n")}

Go only by sound: read the transcript and the phrase aloud and compare them. For example, "Heli, elli gay hog bake" is "Heli, ellige hogbeku" misheard.
Answer none if the transcript makes sense as something else a person would say, if it only means the same thing in another language, or if a word like beda, illa or alla makes it mean the opposite. When unsure, answer none.`;

/** The phrase they probably said, when it was heard as nonsense: "Meter haaki" came back as "Meet Rocky". */
export async function misheard(transcript: string): Promise<Phrase | null> {
  try {
    const { phrase } = await askForJson(
      JUDGE_MODEL,
      MISHEARD,
      transcript,
      { phrase: { type: "string", enum: [...GUESSABLE.map(({ intent }) => intent), "none"] } },
      0,
    );
    return GUESSABLE.find(({ intent }) => intent === phrase) ?? null;
  } catch (error) {
    console.error("Checking for a misheard phrase failed", error);
    return null;
  }
}

const JUDGE = `A beginner is learning everyday spoken Bengaluru Kannada and is bargaining with an auto driver. You get a transcript of what they said to him. Decide if it is correct.

Informal, short and English-mixed sentences are fine, and so is any spelling of a spoken form. The transcript has no commas or full stops, so it may be two short sentences in a row. When a more common or more polite version exists, the sentence is still correct. A sentence is wrong only if the verb does not match the person, a case ending is wrong or missing, or the word order or words make no sense.
Example: "ನಾನು ಮನೆಗೆ ಹೋಗ್ತೀನಿ" is correct. "ನಾನು ಮನೆಗೆ ಹೋಗ್ತಾಳೆ" is wrong, fixed: "ನಾನು ಮನೆಗೆ ಹೋಗ್ತೀನಿ".

"verdict" is correct or wrong. "fixed" is what a native speaker would say to mean the same thing, in Kannada script, changing as little as possible, with numbers as words. "roman" is "fixed" in simple English letters, the way people type Kannada on WhatsApp. "meaning" is what "fixed" means, in plain {language}.`;

export type Check = { correct: true } | { correct: false; better: Line };

/** Was that good Kannada? Null when the check itself failed, so nobody is marked wrong by accident. */
export async function check(verbatim: string, language: Language): Promise<Check | null> {
  if (!isKannada(verbatim)) return null;
  try {
    const reply = await askForJson(
      JUDGE_MODEL,
      JUDGE.replace("{language}", LANGUAGES[language].english),
      verbatim,
      {
        verdict: { type: "string", enum: ["correct", "wrong"] },
        fixed: { type: "string" },
        roman: { type: "string" },
        meaning: { type: "string" },
      },
      0,
    );
    const better = {
      kannada: String(reply.fixed),
      roman: String(reply.roman),
      meaning: { [language]: String(reply.meaning) },
    };
    // It sometimes says "wrong" and then repeats the same sentence.
    if (reply.verdict === "correct" || sameWords(better.kannada, verbatim)) return { correct: true };
    if (!isKannada(better.kannada) || better.kannada.length > 160) return null;
    return { correct: false, better };
  } catch (error) {
    console.error("Checking the sentence failed", error);
    return null;
  }
}

const isKannada = (text: string) => /\p{Script=Kannada}/u.test(text);

export function sameWords(a: string, b: string): boolean {
  const letters = (text: string) => text.replace(/[^\p{L}\p{M}\p{N}]/gu, "");
  return letters(a) === letters(b);
}
