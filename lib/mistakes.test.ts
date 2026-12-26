import assert from "node:assert/strict";
import { test } from "node:test";
import { fixFor } from "./mistakes.ts";

const daily = { roman: "Naanu manege hogteeni.", kannada: "ನಾನು ಮನೆಗೆ ಹೋಗ್ತೀನಿ." };
const order = { roman: "Sakkare swalpa kadime haaki.", kannada: "ಸಕ್ಕರೆ ಸ್ವಲ್ಪ ಕಡಿಮೆ ಹಾಕಿ." };

test("a wrong ending is about the ending, in either letters", () => {
  const word = { roman: "hogteeni", kannada: "ಹೋಗ್ತೀನಿ" };
  assert.deepEqual(fixFor("ನಾನು ಮನೆಗೆ ಹೋಗ್ತಾಳೆ", daily), { text: "fix-ending", word });
  assert.deepEqual(fixFor("naanu manege hogtaale", daily), { text: "fix-ending", word });
  assert.deepEqual(fixFor("ಕೋರಮಂಗಲ ಹೋಗ್ಬೇಕು", { roman: "Koramangala-kke hogbeku.", kannada: "ಕೋರಮಂಗಲಕ್ಕೆ ಹೋಗ್ಬೇಕು." }), {
    text: "fix-ending", word: { roman: "koramangala-kke", kannada: "ಕೋರಮಂಗಲಕ್ಕೆ" },
  });
});

test("one other word, one missing word, or the wrong order", () => {
  assert.deepEqual(fixFor("Sakkare swalpa jaasti haaki", order), { text: "fix-word", word: { roman: "kadime", kannada: "ಕಡಿಮೆ" } });
  assert.deepEqual(fixFor("sakkare swalpa kadime", order), { text: "fix-missing", word: { roman: "haaki", kannada: "ಹಾಕಿ" } });
  assert.deepEqual(fixFor("ಸ್ವಲ್ಪ ಕಡಿಮೆ ಹಾಕಿ", order), { text: "fix-missing", word: { roman: "sakkare", kannada: "ಸಕ್ಕರೆ" } });
  assert.deepEqual(fixFor("haaki sakkare swalpa kadime", order), { text: "fix-order" });
});

test("anything else is left to the better line", () => {
  assert.equal(fixFor("kadime sakkare maadi", order), null);
  assert.equal(fixFor("sakkare swalpa kadime haaki", order), null);
  assert.equal(fixFor("", order), null);
  // Digits can't be compared with a number in words, so never say that's what is missing.
  assert.equal(fixFor("100 ರೂಪಾಯಿ ಕೊಡ್ತೀನಿ", { roman: "Nooru rupaayi kodteeni.", kannada: "ನೂರು ರೂಪಾಯಿ ಕೊಡ್ತೀನಿ." }), null);
  // The spellings don't line up, so there's no telling which word is which.
  assert.equal(fixFor("ನಾನು ಮನೆ ಹೋಗ್ತೀನಿ", { ...daily, roman: "Naanu mane ge hogteeni." }), null);
});
