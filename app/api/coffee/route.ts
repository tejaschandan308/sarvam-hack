import { parseDeal } from "../../../lib/deal.ts";
import { judge } from "../../../lib/judge.ts";
import { spend } from "../../../lib/limits.ts";
import { BAD_RECORDING, errorMessage, NO_MORE_TODAY, readAudio } from "../../../lib/request.ts";
import type { CoffeeResult } from "../../../lib/results.ts";
import { beatOf, fits, isOrderId, outcomeOf, settingOf } from "../../../lib/rounds.ts";
import { isScript, SCRIPTS } from "../../../lib/scripts.ts";
import { listen, wordForWord } from "../../../lib/sarvam.ts";

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const recording = readAudio(form);
  const order = form?.get("order");
  const deal = parseDeal(form?.get("deal"));
  const script = form?.get("script");
  const respells = isScript(script) && SCRIPTS[script].spell !== null;
  if (!recording || !isOrderId(order) || !deal || !fits(order, deal)) return Response.json({ error: BAD_RECORDING }, { status: 400 });
  if (!(await spend(request, "turns"))) return Response.json({ error: NO_MORE_TODAY }, { status: 429 });

  try {
    const [transcript, spoken] = await Promise.all([
      listen(recording.audio, recording.type, []),
      respells ? wordForWord(recording.audio, recording.type) : "",
    ]);
    if (!transcript) return Response.json({ heard: null } satisfies CoffeeResult);
    const verdict = await judge({ beat: beatOf(order, deal), transcript, setting: settingOf(order, deal) });
    return Response.json({
      heard: transcript,
      spoken,
      ...outcomeOf(order, verdict, transcript, deal),
      mistake: verdict.understood && verdict.kannadaToRepeat !== null,
    } satisfies CoffeeResult);
  } catch (error) {
    console.error("Round failed", error);
    return Response.json({ error: errorMessage(error) }, { status: 502 });
  }
}
