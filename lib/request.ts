// Shared by the routes that take a recording from the browser.

import { SarvamAIError } from "sarvamai";

const AUDIO_TYPES = ["audio/webm", "audio/mp4", "audio/ogg", "audio/wav"];
const MAX_AUDIO_BYTES = 1_000_000;

export const NO_MORE_TODAY = "No more rides today. Come back tomorrow.";
export const BAD_RECORDING = "Something was wrong with that recording. Try again.";

/** The recording from a form, or null if it isn't one we can send on. */
export function readAudio(form: FormData | null): { audio: Blob; type: string } | null {
  const audio = form?.get("audio");
  if (!(audio instanceof Blob) || audio.size > MAX_AUDIO_BYTES) return null;
  // Browsers add codec details, such as "audio/webm;codecs=opus".
  const type = audio.type.split(";")[0];
  return AUDIO_TYPES.includes(type) ? { audio, type } : null;
}

export function errorMessage(error: unknown): string {
  const status = error instanceof SarvamAIError ? error.statusCode : undefined;
  if (status === 402) return "The Sarvam account is out of credits.";
  if (status === 429) return "Too many people are bargaining right now. Wait a few seconds and try again.";
  return "That didn't go through. Try saying it again.";
}
