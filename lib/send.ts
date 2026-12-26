// Sends a recording and always comes back with something the screen can say, however bad the connection is.

import type { TextId } from "./explain.ts";

/** A reply takes a second or two. The server gives up on Sarvam before this. */
const GIVE_UP_MS = 30_000;
const RETRY_AFTER_MS = 700;

type Failure = { error: TextId };
type Options = { signal?: AbortSignal; giveUpMs?: number; retryAfterMs?: number };

/**
 * Tries once more when the request never got to us, because a phone often drops the first one after a pause.
 * The server keeps nothing between replies, so sending one twice is safe.
 */
export async function send<T extends object>(url: string, audio: Blob, fields: Record<string, string>, options: Options = {}): Promise<T | Failure> {
  const { signal, giveUpMs = GIVE_UP_MS, retryAfterMs = RETRY_AFTER_MS } = options;
  const form = new FormData();
  form.set("audio", audio);
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  // By hand, because phones from before 2024 can't join two signals.
  const stopper = new AbortController();
  const stop = stopper.signal;
  const giveUp = () => stopper.abort();
  const timer = setTimeout(giveUp, giveUpMs);
  signal?.addEventListener("abort", giveUp);
  try {
    return await tryTwice();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", giveUp);
  }

  async function tryTwice(): Promise<T | Failure> {
    for (let isRetry = false; ; isRetry = true) {
      let failure: Failure;
      try {
        const response = await fetch(url, { method: "POST", body: form, signal: stop });
        if (response.headers.get("content-type")?.includes("json")) return await response.json();
        // A page from Vercel instead of our JSON. On 429 it's their own limit on fast tapping.
        failure = { error: response.status === 429 ? "too-many-tries" : "failed" };
        if (response.status < 500) return failure;
      } catch {
        if (stop.aborted) return { error: "failed" };
        failure = { error: "offline" };
      }
      if (isRetry) return failure;
      await new Promise((resolve) => setTimeout(resolve, retryAfterMs));
      if (stop.aborted) return { error: "failed" };
    }
  }
}
