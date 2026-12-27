// Decides what the player's reply was worth. Two models read it side by side: one for
// what they meant, one for how they said it. Plain code sets the fare, the patience and
// the tip, and only teaches Kannada from the scene file.

import type { Beat, Reply } from "./beat.ts";
import { amountIn, matchPhrase } from "./match.ts";
import { askForJson, type Emotion, type Model } from "./sarvam.ts";

const EMOTIONS: Emotion[] = ["happy", "angry", "confused", "sigh", "laugh"];

/** Who the character is, so the same judge works in every scene. */
export type Setting = {
  role: string;
  /** Anything that changes from turn to turn, such as the fare. */
  now: string;
  /** Finishes "what a beginner in Kannada said to…". */
  listener: string;
};

export type Turn = { beat: Beat; transcript: string; setting: Setting };

export const bargaining = (fare: number, patience: number): Setting => ({
  role: "You play an auto driver in Bengaluru. A passenger who is new to Kannada is bargaining with you.",
  now: `The fare is ${fare} rupees. Your patience is ${patience} out of 3.`,
  listener: "an auto driver",
});

export type Verdict = {
  understood: boolean;
  inKannada: boolean;
  matchedReplyId: string | null;
  fareDelta: number;
  patienceDelta: number;
  emotionTag: Emotion | null;
  /** What he says back in Kannada script, when no written reply fits. Null means he repeats his line. */
  reaction: string | null;
  tip: string;
  kannadaToRepeat: { latin: string; kn: string; en: string } | null;
};

/** What they meant, in whatever language, and what the driver makes of it. */
export type Meaning = { reply: string; understood: boolean; emotion: string; reaction: string };
/** How they said it: the reply it sounds like, and whether it was good Kannada. */
export type Speech = { soundsLike: string; kannada: "correct" | "wrong" | "none" };

export async function judge(turn: Turn): Promise<Verdict> {
  const { beat, transcript } = turn;
  const said = matchPhrase(transcript, beat.replies.map((reply) => ({ ...reply, roman: reply.latin })));
  if (said) return accept(said, false, null);

  const [meaning, speech] = await Promise.all([readMeaning(turn), readSpeech(turn)]);
  return decide(beat, transcript, meaning, speech);
}

export function decide(beat: Beat, transcript: string, meaning: Meaning, speech: Speech): Verdict {
  const find = (id: string) => beat.replies.find((reply) => reply.id === id && (beat.ignoresAmounts || !isOtherAmount(transcript, reply)) && !isOpposite(transcript, reply));
  const meant = find(meaning.reply) ?? beat.replies.find((reply) => isSameOffer(transcript, reply));
  const emotionTag = EMOTIONS.find((emotion) => emotion === meaning.emotion) ?? null;

  if (meant && speech.kannada !== "none") return accept(meant, speech.kannada === "wrong", emotionTag);

  // Heard as nonsense or as English, but it sounds like one of the replies: "Meet Rocky" for "Meter haaki".
  const heard = find(speech.soundsLike);
  if (heard) return accept(heard, false, emotionTag);

  const understood = speech.kannada === "correct" || (speech.kannada === "wrong" && meaning.understood);
  if (understood) {
    return {
      understood,
      inKannada: true,
      matchedReplyId: null,
      fareDelta: 0,
      patienceDelta: 0,
      emotionTag,
      reaction: canSay(meaning.reaction) ? meaning.reaction.trim() : null,
      tip: amountIn(transcript) === null ? "He got that, but it won't move the fare." : "He won't take that amount.",
      kannadaToRepeat: null,
    };
  }
  return {
    understood,
    inKannada: speech.kannada !== "none",
    matchedReplyId: null,
    fareDelta: 0,
    patienceDelta: -1,
    emotionTag: "confused",
    reaction: null,
    tip: speech.kannada === "none" ? "Say it in Kannada. Try this one." : "He didn't catch that. Try this one.",
    // The line that would have worked: the one they meant, or the first card.
    kannadaToRepeat: lineOf(meant ?? beat.replies[0]),
  };
}

function accept(reply: Reply, mistake: boolean, emotionTag: Emotion | null): Verdict {
  return {
    understood: true,
    inKannada: true,
    matchedReplyId: reply.id,
    fareDelta: reply.fareDelta ?? 0,
    patienceDelta: 0,
    emotionTag,
    reaction: null,
    tip: mistake ? "He understood. Here's a better way to say it." : "He got that.",
    kannadaToRepeat: mistake ? lineOf(reply) : null,
  };
}

const lineOf = ({ latin, kn, en }: Reply) => ({ latin, kn, en });

/** The models mix up prices that sound alike, so compare the numbers themselves. */
function isOtherAmount(transcript: string, reply: Reply): boolean {
  const said = amountIn(transcript);
  const expected = amountIn(reply.latin);
  if (said === null) return false;
  if (expected !== null) return said !== expected;
  // "Nooru kodteeni" (I'll give 100) is an offer, not a request to come down.
  return isOffer(transcript);
}

const isOffer = (text: string) => /\bkod/i.test(text);

function isSameOffer(transcript: string, reply: Reply): boolean {
  const said = amountIn(transcript);
  return said !== null && said === amountIn(reply.latin) && isOffer(transcript) && isOffer(reply.latin);
}

/** beda, -bedi, illa and alla turn a sentence around, and the models sometimes miss them. */
function isOpposite(transcript: string, reply: Reply): boolean {
  const refuses = (text: string) => /(beda|bedi|illa|alla)\b/i.test(text);
  return refuses(transcript) !== refuses(reply.latin);
}

/** Short, in Kannada script, and no price, because only the scene file sets those. */
const canSay = (text: string) =>
  /\p{Script=Kannada}/u.test(text) &&
  !/\p{Script=Latin}|\p{Nd}|ನೂರ|ನೂರು|ರೂಪಾಯಿ/u.test(text) &&
  text.trim().split(/\s+/).length <= 10;

const list = (beat: Beat) => beat.replies.map(({ id, latin, en }) => `- ${id}: ${latin} (${en})`).join("\n");
const ids = (beat: Beat) => [...beat.replies.map(({ id }) => id), "none"];

/** The second one is only used if the first gives broken JSON. */
const MEANING_MODELS: Model[] = ["sarvam-105b-conversations", "sarvam-105b"];

async function readMeaning({ beat, transcript, setting }: Turn): Promise<Meaning> {
  const hints = beat.reactionHints.map((hint) => `- ${hint}`).join("\n");
  const system = `${setting.role} You just said: "${beat.character.kn}" (${beat.character.en}) ${setting.now}

The message is speech recognition of their answer, in English letters. Be lenient: broken grammar, odd spelling and English words are fine if the meaning is clear.

Expected replies:
${list(beat)}

- reply: the expected reply that means the same. Extra words such as "anna" or "saar" don't matter. "none" if they mean something else, say the opposite, or name a different amount or a different place.
- understood: true if you get what they mean, even if it isn't an expected reply. False for nonsense.
- emotion: how you feel about it.
- reaction: what you say back to them, in 4 to 7 words of everyday spoken Bengaluru Kannada. Always write it, in Kannada script. Answer what they said. When reply is "none" you have not agreed to anything, so refuse, or steer them back to what you asked. Never mention an amount or a price. Examples of the style: "ಅಯ್ಯೋ, ಅದು ಆಗಲ್ಲ ಸಾರ್." "ಏನ್ ಸಾರ್, ತಮಾಷೆ ಮಾಡ್ತೀರಾ?" "ಅದೆಲ್ಲ ಬಿಡಿ, ಎಲ್ಲಿಗೆ ಹೇಳಿ."
${hints && `\nHow you react:\n${hints}`}`;
  const shape = {
    reply: { type: "string", enum: ids(beat) },
    understood: { type: "boolean" },
    emotion: { type: "string", enum: [...EMOTIONS, "none"] },
    reaction: { type: "string" },
  };
  for (const model of MEANING_MODELS) {
    try {
      const { reply, understood, emotion, reaction } = await askForJson(model, system, transcript, shape, 0);
      if (ids(beat).includes(String(reply)) && typeof understood === "boolean") {
        return { reply: String(reply), understood, emotion: String(emotion), reaction: String(reaction) };
      }
    } catch (error) {
      // Broken JSON is worth another model. Anything else, such as no credits, isn't.
      if (!(error instanceof SyntaxError)) throw error;
    }
    console.error(`${model} gave an unusable answer`);
  }
  throw new Error("No model gave a usable answer");
}

async function readSpeech({ beat, transcript, setting }: Turn): Promise<Speech> {
  const system = `Speech recognition wrote down, in English letters, what a beginner in Kannada said to ${setting.listener}. It often mishears: it splits words in the wrong place and swaps in English words or names that sound close.

Expected phrases:
${list(beat)}

- soundsLike: the expected phrase, if the transcript is that phrase misheard. Go only by sound: read both aloud and compare them. For example, "Heli, elli gay hog bake" is "Heli, ellige hogbeku" misheard. "none" if the transcript makes sense as something else a person would say, if it only means the same thing in another language, or if a word like beda, illa or alla makes it mean the opposite. When unsure, "none".
- kannada: "none" if every word is English, Hindi or another language. "wrong" if it is Kannada with a verb that does not match the person, a wrong or missing case ending, or words that make no sense. Otherwise "correct". An ordinary English sentence such as "Switch on the light" is "none". Informal, short and English-mixed Kannada is correct, and so is any spelling. For example, "Naanu manege hogteeni" is correct and "Naanu manege hogtaale" is wrong.`;
  try {
    const { soundsLike, kannada } = await askForJson(
      "gemma4",
      system,
      transcript,
      {
        soundsLike: { type: "string", enum: ids(beat) },
        kannada: { type: "string", enum: ["correct", "wrong", "none"] },
      },
      0,
    );
    if (kannada !== "correct" && kannada !== "wrong" && kannada !== "none") throw new Error(`Got ${kannada}`);
    return { soundsLike: String(soundsLike), kannada };
  } catch (error) {
    // Never mark someone wrong because our own check broke.
    console.error("Checking how it was said failed", error);
    return { soundsLike: "none", kannada: "correct" };
  }
}
