# Swalpa · Make the first conversation easy

**Claude Code implementation brief**
Work on the current development branch. Keep the clay world, real Sarvam calls, rate limits and deterministic bargaining rules. Simplify the interface across the street, ride, results and coffee. This replaces the earlier instructions to show all language forms during the turn.

The reference video is an illustrative 25-second sequence. It skips several negotiation turns and uses prerecorded audio for the learner. Drive the app with actual events and variable speech lengths. Never make a recording on a timer or auto-submit the model answer.

## The one rule

**Give the player one sentence to focus on at a time.** While a character speaks, play Kannada audio and display its meaning in English. When the player can answer, give them one large Kannada phrase in familiar Latin letters, plus a smaller English meaning. Keep the Kannada script, full transliteration, alternative responses, corrections and transcript available on demand.

## Build a single conversation panel

Use the same component for Manju and the coffee seller. Let the scene provide the actor portrait, current line, recommended reply, actions and optional fare. Let the scene own the recording, scoring and routing. Avoid mounting multiple audio players.

At 390 × 812 the character fills roughly the top 57% of the screen. Keep Biscuit visible. Place a small back button with the speaker name at top left and a single ••• button at top right. Put all dialogue in one warm cream panel anchored to the bottom with rounded upper corners. Remove the floating dialogue panel above the character. The first thing a beginner reads should be what the person just said.

| Moment | Panel | Action |
| --- | --- | --- |
| Street | Get an auto to Koramangala · Speak Kannada with a little help. | Meet Manju. The pin does the same thing. |
| Manju speaks | MANJU · Where do you want to go? | Kannada audio. Skip audio stops playback and reveals the reply. |
| Your turn | YOUR TURN · **Koramangala-kke hogbeku.** · I need to go to Koramangala. | Hear it plays the example slowly. Tap to speak starts the mic. |
| Tutor speaks | Keep the same phrase in place. Show Listen first and a playing indicator. | Allow stop. Never open the mic automatically. |
| Mic starting | Keep the prompt. Show Allow microphone access if the browser asks. | Ignore double taps. |
| Recording | Keep the same phrase large and stationary. Show Recording with input levels. | Replace the mic in place with Tap to finish. |
| Sending | Keep the phrase. Show a small busy indicator. | Prevent duplicate submissions and permit exit. |
| New quote | Manju says his next line. Show one English caption such as “That’ll be ₹250.” | Highlight the amount inline. Never repeat the same number in three places. |
| Reply to quote | **Tumba jaasti aaytu!** · That’s too much! | Hear it and Tap to speak. Other replies available on request. |
| Next turn | **Swalpa kadime maadi.** · Bring it down a little. | When the amount changes show the new fare once. Use the real returned price. |
| Retry | One helpful reason and one short phrase, e.g. “I missed that. Try again.” | Keep the same mic and example control. |
| Final reply | If a fare exists, make the default **Sari, hogona.** · Okay, let’s go. | Show “Last chance to accept ₹X”. Do not recommend another price drop here. |
| Ride won | Deal at ₹X. You saved ₹Y. | Get a coffee. Put stats and replay in Review. |
| Ride lost | “He called your bluff” or “Out of replies”, then a single useful tip. | Try again. Keep Review optional. |
| Coffee seller speaks | “How much sugar shall I add?” | Same listening behavior as Manju. |
| Coffee, assisted | **Sakkare swalpa kadime haaki.** · A little less sugar, please. | Same example and mic controls. |
| Coffee, recall | If the player used ask_reduce earlier, start with “Ask for less sugar”. | Keep the word hint first, then reveal the complete phrase and audio control. Advance one level after a miss. |
| Success | Seller’s short English meaning while speaking. Then “You ordered coffee in Kannada.” | Back to the street. Offer Review separately. |

The video demonstrates the assisted coffee path. Display the actual dialogue returned by the game. Keep numeric offers, negation and specifics intact when shortening English.

## Help and choice

- While bargaining, preserve agency. Offer one secondary “Other replies” link when a fare is on the table. Show intents in plain English first, such as “Ask for the meter”, “Offer ₹150”, “Accept ₹180” and “Walk away”. Selecting an intent only changes the practice phrase. Keep free speech available. Never spend a turn on browsing, hearing or choosing.
- The ••• sheet contains Repeat their question, See the original, Phrases, Conversation and Language. Put Kannada script, Latin spelling and translation in See the original, with the three forms clearly labelled. Retain native-script access and existing language preferences. A new player should never need to set a mode. Keep the last question accessible after audio ends.
- Keep the wallet and scoring breakdown off the speaking screen. Retain the underlying game state. Show a discreet countdown only for the last two replies. Explain the reply budget in Help. Use a goal price, not a claim about what locals pay.
- A successful response should move the conversation forward. Put grammar suggestions in Review. If a misunderstood phrase blocks progress, give a specific fix immediately. Never imply pronunciation was evaluated or mark a network failure as a language mistake.
- Keep the first-use disclosure that Sarvam AI processes audio visible before the mic is used. No mic access on initial page load. Provide a recovery path for blocked permissions, playback failure, connection loss and exhausted daily limits.

## Implementation notes from the reviewed branch

The reviewed claude/laughing-goodall-tyk0ri branch includes coffee. Recheck for newer work before making changes.

| File | Change |
| --- | --- |
| app/page.tsx | Simplify Home, Talk and Ending. Reuse World, DrivingAuto, existing poses and state. Remove stacked driver text, last answer, grade, suggested answer and multiple action groups from the active view. |
| components/Coffee.tsx | Share the conversation panel and preserve the existing word hint before the full answer. Preserve the existing coffee backend and recall condition. |
| lib/useVoice.ts | say() currently resolves when playback starts. Expose loading, playing and ended/error events per playback request, with a role and request ID. Use ended, skip or error for turn transitions. Never interpret a null speaking value during loading as the end of a line. |
| lib/useMic.ts and components/MicButton.tsx | Keep the existing tap-to-start, tap-to-stop flow. Only show Recording when the stream is actually ready. Stop tutor audio first. Cancel stale playback and reset async work on scene changes. |
| lib/negotiate.ts | In the guided presentation, prioritize accept when a fare exists and one reply remains, even after a missed turn. The existing suggest() can put another tactic first. Do not change settlement logic. |
| app/globals.css | Keep warm clay styling and Anek Kannada. Use about 30–34 px for the main line, 17–18 px for the meaning, a high-contrast 56–60 px mic action, and at least 44 px secondary hit areas. Allow generous line height for native script. |

Keep the caption readable until the audio ends and for a reasonable reading window. Let the user advance early. For a blocked or slow clip, keep the text and a visible way to continue. Replace the fixed final-line timer with audio completion plus a fallback. An old clip finishing must never interrupt a new turn. Honour reduced motion, dynamic type and safe areas. Shrink the portrait before shrinking text. Allow scrolling as a fallback on small screens.

## Done when

1. A first-time user can identify who is speaking, hear the suggested answer and know when the mic is recording without opening a tutorial.
2. No default screen shows both complete character and learner sentences in three language forms. The next phrase stays visible while recording. Example playback and an open mic never overlap.
3. A player can choose their own intent, accept the fare, lose by bluffing twice, recover from a miss and order coffee with or without prior practice.
4. Check slow and failed TTS, double taps, muted audio, mic denial, 429 responses, interrupted navigation and the final reply. Include automated checks for the last-turn suggestion and stale playback completion. Run npm test, npm run typecheck and the production build.
5. Inspect 360 × 640 and 390 × 844, including a long reply and enlarged text. Check iPhone Safari and Android Chrome if available. Share a recording of one unassisted first turn and note any untested cases. Do not merge or deploy without the owner's go-ahead.
