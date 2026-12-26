import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { LANGUAGES, type Language } from "./explain.ts";
import { SCRIPTS, scriptsFor, spelled, type Script } from "./scripts.ts";
import { quoting, word } from "./words.ts";

const scripts = Object.keys(SCRIPTS) as Script[];

test("a language offers English letters, its own and Kannada, and never hides the ones in use", () => {
  assert.deepEqual(scriptsFor("devanagari", "devanagari"), ["latin", "devanagari", "kannada"]);
  assert.deepEqual(scriptsFor("latin", "latin"), ["latin", "kannada"]);
  // Picked in Hindi, then switched to English meanings.
  assert.deepEqual(scriptsFor("latin", "devanagari"), ["latin", "devanagari", "kannada"]);
  assert.deepEqual(scriptsFor("devanagari", "kannada"), ["latin", "devanagari", "kannada"]);
});

test("every word is only in the letters they picked", () => {
  const letters: Record<string, RegExp> = { latin: /^[\w-]+$/, kannada: /^\p{Script=Kannada}+$/u };
  for (const script of scripts) {
    const only = letters[script] ?? new RegExp(`^[³\\p{Script=${script[0].toUpperCase()}${script.slice(1)}}]+$`, "u");
    for (const id of Object.keys(LANGUAGES.en.meanings.words)) assert.match(spelled(word(id), script), only, `${script} ${id}`);
  }
});

test("Kannada quoted in a note follows the letters, whatever language the note is in", () => {
  const { hi, en } = LANGUAGES;
  assert.equal(quoting(en.meanings.notes.haaki, "latin"), "It means put or add. Meter haaki means turn on the meter.");
  assert.equal(quoting(en.meanings.notes.haaki, "devanagari"), "It means put or add. मीटर हाकि means turn on the meter.");
  assert.equal(quoting(hi.meanings.notes.haaki, "latin"), "इसका मतलब है डालिए या लगाइए। “Meter haaki” यानी मीटर चालू कीजिए।");
  assert.equal(quoting(hi.meanings.notes.haaki, "kannada"), "इसका मतलब है डालिए या लगाइए। “ಮೀಟರ್ ಹಾಕಿ” यानी मीटर चालू कीजिए।");
});

const quotes = (note: string) => (note.match(/\[[^\]]+\]/g) ?? []).map((quote) => quote.toLowerCase()).sort();

test("every language quotes the same Kannada in its notes, and only words we know", () => {
  for (const language of Object.keys(LANGUAGES) as Language[]) {
    for (const [id, note] of Object.entries(LANGUAGES[language].meanings.notes)) {
      assert.deepEqual(quotes(note), quotes(LANGUAGES.en.meanings.notes[id]), `${language} ${id}`);
      for (const script of scripts) assert.doesNotMatch(quoting(note, script), /undefined|\[/, `${language} ${id}`);
    }
  }
});

test("no screen picks the letters for itself", () => {
  for (const file of readdirSync("components").filter((name) => name.endsWith(".tsx") && name !== "Kannada.tsx")) {
    // The three ways of writing a line, side by side, and the test page.
    if (file === "HoldToTalk.tsx") continue;
    const code = readFileSync(`components/${file}`, "utf8");
    assert.doesNotMatch(code, />\{[\w.]*\broman\}/, file);
    assert.doesNotMatch(code, /line: [\w.]*\.?roman\b/, file);
  }
});
