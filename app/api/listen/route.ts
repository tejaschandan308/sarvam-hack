import type { TextId } from "../../../lib/explain.ts";
import { BAD_RECORDING, errorMessage, readAudio } from "../../../lib/request.ts";
import { listen } from "../../../lib/sarvam.ts";

/** ms is how long the Sarvam call took. An empty transcript means nobody spoke. */
export type ListenResult = { transcript: string; ms: number } | { error: TextId };

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const recording = readAudio(form);
  const keyterms = parseKeyterms(form?.get("keyterms") ?? null);
  if (!recording || !keyterms) return Response.json({ error: BAD_RECORDING }, { status: 400 });

  try {
    const startedAt = performance.now();
    const transcript = await listen(recording.audio, recording.type, keyterms);
    const ms = Math.round(performance.now() - startedAt);
    return Response.json({ transcript, ms } satisfies ListenResult);
  } catch (error) {
    console.error("Listening failed", error);
    return Response.json({ error: errorMessage(error) }, { status: 502 });
  }
}

/** An optional JSON list. Sarvam takes up to 50 terms of 64 characters. */
function parseKeyterms(value: FormDataEntryValue | null): string[] | null {
  if (value === null) return [];
  try {
    const terms: unknown = JSON.parse(String(value));
    const valid =
      Array.isArray(terms) &&
      terms.length <= 50 &&
      terms.every((term) => typeof term === "string" && term.length > 0 && term.length <= 64);
    return valid ? terms : null;
  } catch {
    return null;
  }
}
