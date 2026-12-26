// Drafts what everything means in another language with Sarvam Translate, from content/meanings/en.json.
// Usage: npm run draft-meanings hi
// It only fills in what's missing, so corrections are kept. Someone who reads the language has to check a draft.
// A line that lost its price or another blank is not saved, and the run fails, so a sample fare can't reach a learner.

import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import en from "../content/meanings/en.json" with { type: "json" };
import { problems, restore, withSamples } from "../lib/draft.ts";
import { translate } from "../lib/sarvam.ts";

const GROUP = 12;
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
const failed: string[] = [];
let made = 0;

for (const [kind, meanings] of Object.entries(en as Meanings)) {
  const missing = Object.keys(meanings).filter((id) => !done[kind]?.[id]);
  const drafted: Record<string, string> = {};
  for (let i = 0; i < missing.length; i += GROUP) {
    const ids = missing.slice(i, i + GROUP);
    const lines = await translateAll(ids.map((id) => withSamples(meanings[id])));
    ids.forEach((id, n) => {
      const text = restore(meanings[id], lines[n]);
      const wrong = problems(meanings[id], text);
      if (wrong.length > 0) {
        failed.push(`${kind} ${id} ${wrong.join(", ")}\n  ${meanings[id]}\n  ${text}`);
        return;
      }
      // It likes to end single words with a full stop.
      drafted[id] = /[.?!]$/.test(meanings[id]) ? text : text.replace(/[।.]$/, "");
      made++;
    });
  }
  const all = Object.keys(meanings).map((id) => [id, done[kind]?.[id] || drafted[id]]);
  draft[kind] = Object.fromEntries(all.filter(([, text]) => text));
}
await writeFile(path, `${JSON.stringify(draft, null, 2)}\n`);
console.log(`${made} drafted in ${path}. Have someone who reads it check every one.`);
if (failed.length > 0) {
  console.error(`\n${failed.length} not saved. Write these in by hand, or run this again:\n\n${failed.join("\n")}`);
  process.exitCode = 1;
}
