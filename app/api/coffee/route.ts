import { beatOf, isOrderId, outcomeOf, SETTING, type Outcome } from "../../../lib/coffee.ts";
import { isLanguage, LANGUAGES } from "../../../lib/explain.ts";
import { judge } from "../../../lib/judge.ts";
import { spend } from "../../../lib/limits.ts";
import { BAD_RECORDING, errorMessage, NO_MORE_TODAY, readAudio } from "../../../lib/request.ts";
import { listen, wordForWord } from "../../../lib/sarvam.ts";

/**
 * mistake: he understood, but there is a better way to say it.
 * spoken: the same reply in Kannada script, only for languages that spell it from that.
 */
export type CoffeeResult = { heard: null } | { heard: string; spoken: string; outcome: Outcome; mistake: boolean };

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const recording = readAudio(form);
  const order = form?.get("order");
  const language = form?.get("language");
  const respells = isLanguage(language) && LANGUAGES[language].spell !== null;
  if (!recording || !isOrderId(order)) return Response.json({ error: BAD_RECORDING }, { status: 400 });
  if (!(await spend(request, "turns"))) return Response.json({ error: NO_MORE_TODAY }, { status: 429 });

  try {
    const [transcript, spoken] = await Promise.all([
      listen(recording.audio, recording.type, []),
      respells ? wordForWord(recording.audio, recording.type) : "",
    ]);
    if (!transcript) return Response.json({ heard: null } satisfies CoffeeResult);
    const verdict = await judge({ beat: beatOf(order), transcript, setting: SETTING });
    return Response.json({
      heard: transcript,
      spoken,
      outcome: outcomeOf(order, verdict),
      mistake: verdict.understood && verdict.kannadaToRepeat !== null,
    } satisfies CoffeeResult);
  } catch (error) {
    console.error("Coffee order failed", error);
    return Response.json({ error: errorMessage(error) }, { status: 502 });
  }
}
