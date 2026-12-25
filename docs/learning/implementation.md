# The first loop · a little less

The skill is asking for a small reduction and recognising a question about quantity. Completing an auto ride only shows that the player navigated the ride. The strongest signal is a later unaided request to a different character.

## What belongs on each screen

1. **Explore.** Home alone has three destinations, Explore, My Kannada and Practise. Keep the immersive scene free of tabs. The puppy in the backpack marks the notebook. The three main word states use short written labels alongside colour. Mastery is a fourth, longer-term state.
2. **In the conversation.** During character audio show one short English meaning. During the player's turn show one line in Latin letters, one short meaning and the existing Hear it and microphone controls. Underline the target phrase or add one “What do the words mean?” action. Opening it pauses playback and preserves the turn. It never spends a reply or opens a mic. The reference isolates this interaction, so its “Try it at the coffee stall” shortcut is for preview only. Preserve the real game progression.
3. **Word by word.** Show a sheet over the current scene, three or four word rows, one selected row and one usage note. “Kadime maadi” is a polite request to reduce something. A direct word-for-word English rendering would be awkward. Show the natural meaning and keep a useful pair together. A word can open My Kannada. Return to the exact turn when dismissed. Do not expose a full answer during an unaided test without logging help.
4. **My Kannada.** Today contains distinct words encountered on the device's local calendar date. All words includes earlier days. New words are saved automatically. Use a scrollable list sorted by last encounter, with a definition and one status per row. Empty state has one button to meet Manju. Tap an entry to hear it, reveal native spelling, compare the auto and coffee examples and start a relevant practice. Keep the optional word audio separate from phrase playback. The same three moves work on the post-ride screen through a quiet “Review my words” link.
5. **Practise.** Aim for one relaxed minute, no countdown. Start with meaning recognition, progress to saying a phrase from memory, then listen and reply in another setting. One hint should help without solving it. Offer the whole phrase on the next request. Accept a natural alternative. Make retries free of game penalties. A learner should be able to leave and return to Explore at any time.
6. **Finish.** Show the two uses side by side in meaning, not a long correction panel. Return to the updated notebook. If help was used, offer the phrase again later.

## Production data rules

Use stable vocabulary IDs and a hand-checked, language-specific decomposition for each authored line. See examples.json for a starter. Map the existing ask_reduce tactic to the first phrase and coffee/reply-less to the second. The provided roman spellings follow the project's learner-friendly convention. Ask a fluent speaker to check the words, usage notes, alternatives and audio before release. Do not mechanically split arbitrary model replies. Only tag authored phrases or verified matches. Keep the original scene content as the canonical source for dialogue.

Store a small event record locally under a new versioned key. Keep only a word ID, sense, scene, turn ID, device date, assistance level, event kind and time. Do not store recordings or full transcripts. Deduplicate by turn and word. Restore user progress across reloads. Opening this prototype must never modify live progress.

| Label | Minimum evidence in the actual game |
| --- | --- |
| Heard | A reviewed example played or was encountered in the scene. A prefetch does not count. |
| Practised | Said the target with the line, model audio or another revealing hint available. |
| Recalled | Successfully supplied the target before any answer or hint was shown. Keep self-reported evidence distinct from speech-verified evidence. |
| Mastered | Proposed threshold for testing only. Independent successful uses on three separate dates across at least two contexts, including one delayed use. Keep it reviewable. |

Record recognition separately. A multiple-choice success cannot prove free recall. A successful intent alone cannot prove each target word. For example, if someone uses kammi in place of kadime, credit the request, avoid awarding kadime and accept that alternative where appropriate. If recognition is uncertain, retry without penalty. Track optional help for that attempt. Never downgrade previous progress when a hint is used.

Queue words for the next day after assisted practice, then roughly 3 and 7 days after successful unaided attempts. Adjust after observing actual users. Aim for a small daily set. On day one there is no fake streak or sample history in production.

## Engineering notes

- Review the latest app/page.tsx, components/Coffee.tsx, lib/scene.ts, lib/coffee.ts, lib/useVoice.ts and lib/useMic.ts on the active branch. Reuse the existing single player, hearing safeguards and coffee question. The demo reuses public/audio/coffee/ask.mp3 and public/audio/coffee/reply-less-slow.mp3.
- Prevoice checked isolated words and missing examples through the existing server-side audio tooling. Use the natural full recording beside each usage. Do not serve model keys to the browser. Do not cut arbitrary words out of connected speech.
- In real practice, stop any speaker before starting the mic. Offer “Check it myself” for privacy or unavailable audio. Detect the player's target words from reliable transcript matches separately from semantic success. An unavailable service leaves progress unchanged. If showing a model answer, first ask the player to commit their attempt.
- Build with accessible HTML. Use the original clay palette, the existing Kannada-capable font, 44 px or larger controls, safe areas and reduced-motion support. Allow scrolling and large text. The reference canvas is for layout only. Sample artwork is bundled separately. The production app needs no new graphics library.
- Verify both scene routes, earlier-day records, recognition versus recall, alternative word choice, hint tracking, completion before and after midnight, back navigation, duplicate callbacks and blocked microphones. Check 360 × 640 and 390 × 844. Run the repository's tests, typecheck and build.
- Useful evaluation after a day away: can a beginner recognise “eshtu” in the seller's question and ask for a smaller amount without copying? Track correct intent and independently recalled terms separately.
