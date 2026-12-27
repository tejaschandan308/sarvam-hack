// One short line about how a sentence is built, right after they've said it, so they can build others like it.
// The lines are in content/meanings, once per language. Have a native speaker check any change.

import { meaningOf, type Meaning } from "./explain.ts";
import type { Event } from "./progress.ts";
import type { OrderId } from "./rounds.ts";
import type { Intent, Scene } from "./scene.ts";

/** By what they just did: the words each line quotes. They must never be the hint for the next round. */
export const PATTERNS: Partial<Record<Intent | OrderId, string[]>> = {
  destination: ["hogbeku"],
  too_costly: ["tumba"],
  ask_reduce: ["swalpa", "kadime"],
  meter: ["haaki"],
  offer: ["kodteeni"],
  coffee: ["kodi"],
  sugar: ["swalpa", "kadime"],
  pay: ["eshtaaytu"],
  straight: ["hogi"],
  left: ["tirugi"],
  stop: ["illi"],
  clean: ["gudisi"],
  time: ["gantege"],
  dayoff: ["paravaagilla"],
  price: ["eshtu", "aagutte"],
  less: ["swalpa", "kadime"],
  settle: ["togolli"],
  rice: ["kodi"],
  bag: ["beda"],
  total: ["maadla"],
  going: ["hogutta"],
  tell: ["bandaaga"],
};

/** After that they've got it, and it would only be more to read. */
const TIMES = 2;

/**
 * said is the words they really used. Another way of saying it is fine too, but then this pattern isn't what they
 * just did. before is everything up to this reply.
 */
export function patternFor(did: Intent | OrderId, said: string[], scene: Scene, before: Event[]): Meaning | null {
  const words = PATTERNS[did];
  if (!words?.every((word) => said.includes(word))) return null;
  const last = words.at(-1);
  const times = before.filter((event) => event.kind === "said" && event.word === last && event.scene === scene).length;
  return times < TIMES ? meaningOf("patterns", did) : null;
}
