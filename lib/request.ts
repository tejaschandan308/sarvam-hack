// Shared by the routes that take a recording from the browser.

import { SarvamAIError } from "sarvamai";
import type { TextId } from "./explain.ts";

const AUDIO_TYPES = ["audio/webm", "audio/mp4", "audio/ogg", "audio/wav"];
const MAX_AUDIO_BYTES = 1_000_000;

// Errors are sent as ids, so the browser can show them in the learner's language.
export const NO_MORE_TODAY: TextId = "no-more-today";
export const BAD_RECORDING: TextId = "bad-recording";

/** The recording from a form, or null if it isn't one we can send on. */
export function readAudio(form: FormData | null): { audio: Blob; type: string } | null {
  const audio = form?.get("audio");
  if (!(audio instanceof Blob) || audio.size > MAX_AUDIO_BYTES) return null;
  // Browsers add codec details, such as "audio/webm;codecs=opus".
  const type = audio.type.split(";")[0];
  return AUDIO_TYPES.includes(type) ? { audio, type } : null;
}

export function errorMessage(error: unknown): TextId {
  const status = error instanceof SarvamAIError ? error.statusCode : undefined;
  if (status === 402) return "no-credits";
  if (status === 429) return "too-busy";
  return "failed";
}
