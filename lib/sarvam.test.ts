import assert from "node:assert/strict";
import { test } from "node:test";
import { check, sameWords } from "./sarvam.ts";

test("punctuation and spaces don't make two sentences different", () => {
  assert.ok(sameWords("ಮೀಟರ್ ಹಾಕಿ.", "ಮೀಟರ್ ಹಾಕಿ"));
  assert.ok(!sameWords("ಮೀಟರ್ ಹಾಕು", "ಮೀಟರ್ ಹಾಕಿ"));
});

test("a failed check gives no verdict instead of breaking the turn", async (t) => {
  t.mock.method(console, "error", () => {});
  delete process.env.SARVAM_API_KEY;
  assert.equal(await check("ಮೀಟರ್ ಹಾಕಿ", "en"), null);
  assert.equal(await check("", "en"), null);
});
