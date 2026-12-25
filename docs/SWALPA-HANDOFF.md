# Swalpa • A rainy evening in Bengaluru

Design handoff for the team working on sarvam-hack. This branch adds the art and a standalone preview. It leaves the live game and its voice routes alone.

## See it first

Run the current Next.js app with npm run dev and visit [/swalpa/preview.html](http://localhost:3000/swalpa/preview.html). Press Play. The 14-second reel uses illustrative captions and a timed ambience track. It makes zero model calls. In the actual game, let the player decide how long the negotiation takes.

## What to carry into the game

1. Open on the empty road. Use the frame with the parked auto as the reduced-motion alternative. Let the player skip the arrival. Keep the microphone permission tied to explicit interaction.
2. Cut to Manju when the auto stops. Keep the mechanical fare, the latest dialogue and a single helpful phrase visible. Preserve the Kannada script, transliteration, English toggle, accessible history, playback and microphone controls in the DOM. Use real values from the game. The ₹120 is a mission goal.
3. The first successful walk-away makes Manju raise his eyebrows and drop his price. In the demo he goes from ₹250 to ₹220. On the second bluff he looks away. Hold for about 0.6 s once his line ends, then cut to the rear view. The dog stays behind. At 1.4 s show “He called your bluff.” At 2.42 s reveal the torn receipt. At 3.13 s stamp WALKING. Make retry available immediately.
4. When replies simply run out, change the headline and omit any claim about two bluffs. A deal gets the smile, the real agreed fare and savings. Never mock a speech-recognition error or an accent.

## Integration map

All runtime artwork is in public/swalpa. No dependencies or secrets. On the client, use the renderer from street.mjs or move that module into the source tree and change its asset URL base to /swalpa/. It currently resolves images relative to import.meta.url. Next serves public files at the site root. Keep demo.mjs and preview.html together with the public renderer for the reference player. The fonts are system fallbacks and will vary across devices.

- street.webp is the clean plate. auto.webp has two views, front on the left and rear on the right. Both share one transparent sheet. manju.webp has six 512 px poses in reading order. Avoid fetching the full-size older PNG too.
- await loadArt() once. Call drawStreet(ctx, art, phase, elapsedSeconds, reducedMotion) from requestAnimationFrame with phase equal to 'arrival', 'departure' or 'empty'. Stop the loop on unmount, skip, page hide or scene change. A 390 × 800 logical canvas at up to 2× device resolution matches the reel. Use a fixed aspect ratio with object-fit: cover. Keep controls in the safe area. The demo uses 3.45 s of arrival including a brief parked hold. The departure lasts 5 s. Skip straight to the result in reduced motion.
- drawManju(ctx, art, pose, x, y, size) paints a square close-up into the current coordinate system. Pose choices are listen, quote, surprise, laugh, deadpan and deal. Use listen for recording and retries, quote for a price, surprise then laugh for lowball, deadpan for a repeat and deal on success. Keep network waits neutral. Cancel pose timers on reset.
- street.mp3 contains rain and engine cues at fixed times for this reel only. Use the first 3.45 s on arrival and the part from 9 s on departure if reusing it. Stop playback before recording. Keep the existing Sarvam voice pipeline for dialogue. Never wait for ambience to finish.
- The snapshot at 8ed94ba uses app/api/turn/route.ts and lib/negotiate.ts. Check the current branch before editing. Expose next.move in the successful server response along with the actual resolved intent and an exit reason. Where the move is leave, distinguish a repeated bluff using the PRE-turn state (a fare was quoted, used includes walk_away, heard.inKannada is true, and the resolved intent is walk_away). Otherwise it is an exhausted reply budget. The final state alone is ambiguous. Do not ask the language model to set prices or decide the ending.

## Verification

Use the existing tests and typecheck. Check a first bluff, a repeated bluff, a first bluff with one reply left, a genuine deal, a network failure and restart during departure. Reconfirm the demo's short Kannada captions with a fluent speaker before recording the final submission. Test on iPhone Safari and Android Chrome with sound both enabled and muted. Keep any game edits on the active development branch and leave merging to the owner.
