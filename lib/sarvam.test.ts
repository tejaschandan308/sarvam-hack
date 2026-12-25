import assert from "node:assert/strict";
import { test } from "node:test";
import { check, isUsable, sameWords } from "./sarvam.ts";

const line = (kannada: string) => ({ kannada, roman: "sari, {fare} kodi", english: "okay, {fare}" });
const example = line("ಸರಿ, {fare} ಕೊಡಿ");

test("driver lines with the wrong script, a made-up price or no fare are rejected", () => {
  assert.ok(isUsable(line("ಸರಿ ಬಿಡಿ, {fare} ಕೊಡಿ"), example));
  assert.ok(!isUsable(line("Sari bidi, {fare} ಕೊಡಿ"), example));
  assert.ok(!isUsable(line("ಸರಿ, 90 ಅಥವಾ {fare} ಕೊಡಿ"), example));
  assert.ok(!isUsable(line("ಸರಿ ಬಿಡಿ"), example));
});

test("punctuation and spaces don't make two sentences different", () => {
  assert.ok(sameWords("ಮೀಟರ್ ಹಾಕಿ.", "ಮೀಟರ್ ಹಾಕಿ"));
  assert.ok(!sameWords("ಮೀಟರ್ ಹಾಕು", "ಮೀಟರ್ ಹಾಕಿ"));
});

test("a failed check gives no verdict instead of breaking the turn", async (t) => {
  t.mock.method(console, "error", () => {});
  delete process.env.SARVAM_API_KEY;
  assert.equal(await check("ಮೀಟರ್ ಹಾಕಿ"), null);
  assert.equal(await check(""), null);
});
