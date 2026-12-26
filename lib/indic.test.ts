import assert from "node:assert/strict";
import { test } from "node:test";
import { inMalayalam, inTamil, inTelugu } from "./indic.ts";

test("Telugu has a letter for every Kannada sound", () => {
  assert.equal(inTelugu("ಸ್ವಲ್ಪ ಕಡಿಮೆ ಮಾಡಿ."), "స్వల్ప కడిమె మాడి.");
  assert.equal(inTelugu("ಹೇಳಿ, ಎಲ್ಲಿಗೆ ಹೋಗ್ಬೇಕು?"), "హేళి, ఎల్లిగె హోగ్బేకు?");
});

test("Tamil marks a soft sound only where it would be read hard", () => {
  // Without the mark, "come" is read as "pig".
  assert.equal(inTamil("ಬನ್ನಿ"), "ப³ன்னி");
  assert.equal(inTamil("ದುಡ್ಡು"), "து³ட்³டு");
  assert.equal(inTamil("ಹೋಗ್ಬೇಕು"), "ஹோக்³பே³க்கு");
  assert.equal(inTamil("ಕಡಿಮೆ"), "கடிமெ");
  assert.equal(inTamil("ತುಂಬಾ"), "தும்பா");
});

test("Tamil and Malayalam write a hard sound twice after a vowel", () => {
  assert.equal(inTamil("ಸಾಕು"), "ஸாக்கு");
  assert.equal(inMalayalam("ಬೇಕು"), "ബേക്കു");
  assert.equal(inTamil("ಮತ್ತೆ"), "மத்தெ");
  assert.equal(inMalayalam("ಮತ್ತೆ"), "മത്തെ");
});

test("a nasal takes the shape of the sound after it, and a last consonant its own letter", () => {
  assert.equal(inTamil("ಒಂದು"), "ஒந்து");
  assert.equal(inMalayalam("ಒಂದು"), "ഒന്ദു");
  assert.equal(inMalayalam("ನಮ್"), "നം");
  assert.equal(inMalayalam("ಅದಿರ್ಲಿ"), "അദിർലി");
});

test("numbers and anything that isn't Kannada stay as they are", () => {
  for (const spell of [inTamil, inTelugu, inMalayalam]) assert.equal(spell("೧೫೦ okay?"), "150 okay?");
});
