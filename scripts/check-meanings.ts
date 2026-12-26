// Puts a language's meanings back into English with Sarvam Translate, next to what they should say.
// Usage: npm run check-meanings ta
// A line that comes back different isn't always wrong, but it's where to look first. It doesn't replace a reader.

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import en from "../content/meanings/en.json" with { type: "json" };
import { translate } from "../lib/sarvam.ts";

/** Words go one at a time: in a list, Sarvam reads some of them together and the answers slip out of line. */
const GROUP: Record<string, number> = { words: 1 };
const LINES = 7;
/** Sarvam allows 60 requests a minute. */
const WAIT_MS = 1100;

const code = process.argv[2];
if (!/^[a-z]{2,3}$/.test(code ?? "")) {
  console.error("Say which language to check, for example: npm run check-meanings ta");
  process.exit(1);
}

type Meanings = Record<string, Record<string, string>>;
const meanings: Meanings = JSON.parse(await readFile(join(import.meta.dirname, `../content/meanings/${code}.json`), "utf8"));

async function back(lines: string[]): Promise<string[]> {
  const english = await translate(lines, "en-IN", `${code}-IN`);
  await new Promise((resolve) => setTimeout(resolve, WAIT_MS));
  if (english) return english;
  if (lines.length === 1) return ["(nothing came back)"];
  const half = Math.ceil(lines.length / 2);
  return [...(await back(lines.slice(0, half))), ...(await back(lines.slice(half)))];
}

for (const [kind, texts] of Object.entries(en as Meanings)) {
  const ids = Object.keys(texts);
  console.log(`\n${kind}`);
  const group = GROUP[kind] ?? LINES;
  for (let i = 0; i < ids.length; i += group) {
    const some = ids.slice(i, i + group);
    const english = await back(some.map((id) => meanings[kind][id]));
    some.forEach((id, n) => console.log(`${id} | ${texts[id]} | ${meanings[kind][id]} | ${english[n]}`));
  }
}
