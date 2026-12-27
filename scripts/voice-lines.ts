// Turns a JSON list of lines into saved audio, so the game can play them without waiting.
// Usage: npm run voice-lines content/first-turn.json

import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { hasPrice } from "../lib/lines.ts";
import { isVoice, speak, type Voice } from "../lib/sarvam.ts";

const OUT = join(import.meta.dirname, "../public/audio");
const PACES = { "": 1, "-slow": 0.75 };

const source = process.argv[2];
if (!source) {
  console.error("Say which lines to voice, for example: npm run voice-lines content/first-turn.json");
  process.exit(1);
}

const lines = readLines(JSON.parse(await readFile(source, "utf8")));
let made = 0;
let skipped = 0;
let failed = 0;
for (const { id, text, voice } of lines) {
  // It changes every time, so the app has it voiced when it's needed.
  if (hasPrice(text)) continue;
  await Promise.all(
    Object.entries(PACES).map(async ([suffix, pace]) => {
      const name = `${id}${suffix}.mp3`;
      const path = join(OUT, name);
      if (existsSync(path)) return void skipped++;
      try {
        const clip = await speak(text, voice, pace);
        await mkdir(dirname(path), { recursive: true });
        await writeFile(path, clip);
        console.log(`made ${name}`);
        made++;
      } catch (error) {
        console.error(`failed ${name}: ${error instanceof Error ? error.message : error}`);
        failed++;
      }
    }),
  );
}
console.log(`${made} made, ${skipped} already there, ${failed} failed`);
if (failed > 0) process.exitCode = 1;

/** Checks every line before spending anything. */
function readLines(value: unknown): { id: string; text: string; voice: Voice }[] {
  if (!Array.isArray(value)) throw new Error("Expected a list of { id, text } lines");
  const seen = new Set<string>();
  return value.map((line, i) => {
    const { id, text, voice = "driver" } = line ?? {};
    const problem =
      typeof id !== "string" || !/^[a-z0-9_-]+(\/[a-z0-9_-]+)*$/.test(id)
        ? "needs an id made of small letters, numbers, dashes and slashes"
        : seen.has(id)
          ? "has an id that's already used"
          : typeof text !== "string" || !/\p{Script=Kannada}/u.test(text)
            ? "needs text in Kannada script"
            : /\p{Nd}/u.test(text)
              ? "has digits, which the voice misreads. Write the number in words"
              : !isVoice(voice)
                ? "has an unknown voice"
                : null;
    if (problem) throw new Error(`Line ${i + 1} (${id}) ${problem}`);
    seen.add(id);
    return { id, text, voice };
  });
}
