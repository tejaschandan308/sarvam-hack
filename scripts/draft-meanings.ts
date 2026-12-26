// Drafts what everything means in another language with Sarvam Translate, from content/meanings/en.json.
// Usage: npm run draft-meanings hi
// It only fills in what's missing, so corrections are kept. Someone who reads the language has to check a draft.

import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import en from "../content/meanings/en.json" with { type: "json" };
import { translate } from "../lib/sarvam.ts";

const GROUP = 12;
/** Stand in for {fare} and the rest, so a sentence reads naturally to the translator. */
const SAMPLES: Record<string, string> = {
  fare: "₹150", before: "₹250", left: "₹380", count: "7", total: "8",
  line: "Meter haaki", meaning: "less", reason: "That was English", language: "English",
  speaker: "Manju", place: "Darshini", hear: "Hear it", speak: "Tap to speak", finish: "Tap to finish",
};
const NAMES = /\{(\w+)\}/g;
/** Kannada quoted in a note, such as [Meter haaki]. It has to come back as it was. */
const QUOTES = /\[[^\]]+\]/g;
const withSamples = (text: string) => text.replace(NAMES, (_, name) => SAMPLES[name]);

/** Puts {fare} and the rest back where their stand-ins ended up. */
function restore(original: string, translated: string): string {
  return [...original.matchAll(NAMES)].reduce((text, [blank, name]) => {
    const number = SAMPLES[name].replace("₹", "");
    return SAMPLES[name].startsWith("₹")
      ? text.replace(new RegExp(`₹\\s?${number}|${number} (रुपये|रुपए)`), blank)
      : text.replace(SAMPLES[name], blank);
  }, translated);
}
/** Sarvam allows 60 requests a minute. */
const WAIT_MS = 1100;

const code = process.argv[2];
if (!/^[a-z]{2,3}$/.test(code ?? "")) {
  console.error("Say which language to draft, for example: npm run draft-meanings hi");
  process.exit(1);
}

type Meanings = Record<string, Record<string, string>>;
const path = join(import.meta.dirname, `../content/meanings/${code}.json`);
const pause = () => new Promise((resolve) => setTimeout(resolve, WAIT_MS));

async function translateAll(lines: string[]): Promise<string[]> {
  const together = await translate(lines, `${code}-IN`);
  await pause();
  if (together) return together;
  if (lines.length === 1) throw new Error(`Could not translate "${lines[0]}"`);
  const half = Math.ceil(lines.length / 2);
  return [...(await translateAll(lines.slice(0, half))), ...(await translateAll(lines.slice(half)))];
}

const done: Meanings = existsSync(path) ? JSON.parse(await readFile(path, "utf8")) : {};
const draft: Meanings = {};
let made = 0;

for (const [kind, meanings] of Object.entries(en as Meanings)) {
  const missing = Object.keys(meanings).filter((id) => !done[kind]?.[id]);
  const drafted: Record<string, string> = {};
  for (let i = 0; i < missing.length; i += GROUP) {
    const ids = missing.slice(i, i + GROUP);
    const lines = await translateAll(ids.map((id) => withSamples(meanings[id])));
    ids.forEach((id, n) => {
      const text = restore(meanings[id], lines[n]);
      for (const blank of [...(meanings[id].match(NAMES) ?? []), ...(meanings[id].match(QUOTES) ?? [])]) {
        if (!text.includes(blank)) console.warn(`${id} lost its ${blank}: ${text}`);
      }
      // It likes to end single words with a full stop.
      drafted[id] = /[.?!]$/.test(meanings[id]) ? text : text.replace(/[।.]$/, "");
      made++;
    });
  }
  draft[kind] = Object.fromEntries(Object.keys(meanings).map((id) => [id, done[kind]?.[id] ?? drafted[id]]));
}
await writeFile(path, `${JSON.stringify(draft, null, 2)}\n`);
console.log(`${made} drafted in ${path}. Have someone who reads it check every one.`);
