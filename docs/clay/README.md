# Swalpa · Clay Bengaluru

**Approved visual direction, 25 Dec 2026.** Use this kit for the hackathon build. It supersedes the rainy graphic novel treatment on codex/swalpa-street. That branch is a historical study. The game remains a voice-first Kannada adventure, with Claude Code responsible for implementation. This handoff adds assets and specifications only.

## Start here

1. From the working branch, inspect the current app and preserve any ongoing edits. Fetch codex/swalpa-clay and bring over only docs/clay and public/art/clay if they are absent. Resolve conflicts with newer work before proceeding. No need to switch branches.
2. Open the two approved targets below and the composition check. Use the WebPs from public/art/clay at their native ratios. Build the interface in React and CSS. All required art for this first loop is here. No image generator, external art account, paid design service, new renderer or design chat is needed.
3. Ship the neighbourhood and working voice encounter first, then both outcomes, then the one-turn coffee challenge. Preserve the actual speech, coaching and bargaining behavior. A static screenshot with invisible buttons fails the brief.

[Home target](home.jpg) · [Conversation → ride → coffee target](flow.jpg) · [Layout coordinates and colour tokens](layout.json)

![First ride through Koramangala](home.jpg)

![Manju, the ride, and the darshini](flow.jpg)

## Build the stage

A tabletop city in warm morning light. Sculpted figures, tiny imperfections, rounded edges, lush trees, a purple train and the giant steel tumbler on the coffee shop. The coffee cup lets the player recognise where the auto is going. Keep the neighbourhood visible. One obvious action per screen.

The reference JPGs are targets only. The following proof uses the actual WebPs, without UI or grounding shadows. Read left to right, top row first. Meet, five positions during a successful ride, two positions during a departure without the passenger.

![Layer composition check](positions.jpg)

Everything in layout.json uses the 941 × 1672 street coordinate system. Render a single positioned world group with uniform scale s = max(viewportWidth / 941, viewportHeight / 1672). Centre and clip it. For a child at x, y, width use left = x, top = y, width as given and translate(-50%, -100%) inside this scaled group. This puts its feet at the anchor. Alternatively map positions and widths to percentages of that same group. Never scale the HUD with the world. At very short heights keep the stage near 9:16 and allow vertical scrolling or crop decorative edges. On desktop centre a portrait play area. Use safe-area insets.

| Public asset under /art/clay/ | Role |
| --- | --- |
| street.webp | Clean street, coffee shop and market. Reuse across both outcomes. |
| meet.webp | One transparent group with driver, auto, player and puppy. Place once at meet. |
| listen.webp, quote.webp, laugh.webp | Matching square close-ups. Keep the faces at the same scale. Swap at dialogue boundaries. |
| ride.webp | Rear auto carrying the puppy. Only for a successful deal. |
| waiting.webp + depart.webp | Stationary player with puppy and a separate empty rear auto. Only for a failed negotiation. |
| coffee.webp | Square portrait of vendor, sugar spoon and coffee. |

For the cutouts, add soft contact shadows under wheels and feet. Keep their width proportional to the sprite. The images are static layers. The ears, arms and spoon are part of the pictures. Avoid promising limb animation or lip sync. The first loop uses pose swaps and a short path.

## Screen behavior

- **Home** — Use street + meet. Draw a honey yellow marker over the roof at pin. Both the marker and Get an auto run the same start action. Leave the mic off until the player opts in. Keep the first prompt about the destination. The price bubble in the target shows a later turn.
- **Talk** — Push in towards the driver for about 300 ms, then cut to quote or listen. Place a square portrait between the header and the reply controls. Use the extra height for the live line above, a replay control, transliteration, Kannada script and optional English. Keep tap-to-record and mic status. A visible hint can play example audio. Keep alternatives, history and feedback available without obscuring the face. Recording or unclear speech → listen. Price quoted or revised → quote. Clear low offer → laugh briefly. Never laugh at a learner's mistake. Biscuit is the puppy. A hint shortcut on him is optional. The normal hint must work independently.
- **Deal** — Show the real agreed fare. Return to the same street, remove meet, animate ride using drive.keys. Each at is elapsed time / duration. Interpolate x, y and width together. Stop by the coffee stall, then show the vendor. Offer skip. Use the wallet only if backed by game state. The reference starts each run at ₹500 and shows ₹350 after an example ₹150 deal. Compute from the settled price once. If no wallet is implemented, show the actual fare instead.
- **Drive-off** — Place waiting and run depart along the same path, fading the vehicle on the last bend. No wallet deduction. For two bluffs show “He called your bluff.” For exhausted replies show “Out of replies.” Give an immediate retry. Never take the player's dog away in this ending.
- **Coffee** — Use coffee.webp and ask the player to request less sugar. First show the meaning and a hint button. Recall the earlier request to reduce the price. If the phrase was never taught, offer a guided example first. Check natural Kannada with a fluent speaker. Accept a reasonable paraphrase. This is a new context, so keep it independent of auto pricing and bargaining prompts. “Sugar?” and the amounts in the JPGs are illustrative.
- **Motion and interruptions** — Respect reduced motion, stop animation on unmount and reset, silence character audio before recording, and let voice and text continue if a visual fails. Use real buttons, screen-reader labels, visible focus and accessible live updates.

## Visual details

Use the colours in layout.json. Cream controls have a subtle inset highlight and a small warm downward shadow. Use dark brown rounded bold text with the existing Anek Kannada fallback. Never add letter spacing to Kannada. Aim for 20–24 px transliteration, 16–18 px translation, at least 44 px interactive targets and a prominent 76–84 px tangerine mic. Use one warm cream reply area. Ensure long speech wraps. On low-height phones shrink artwork before hiding essential copy or actions.

## Integration and acceptance

Baseline 8ed94ba uses app/page.tsx, app/api/turn/route.ts, lib/negotiate.ts and lib/scene.ts. Recheck the working tree first. Follow the active voice pipeline and reuse existing recorder, feedback and retry handling. Keep server keys private. A renderer must never calculate bargaining outcomes from text. Expose the existing resolved move to the view if absent. For leave, distinguish the second bluff using the pre-turn state, a quoted price, a previous walk_away and a current resolved Kannada walk_away. A first bluff on the last reply can also end a run. Do not assume every exit was a second bluff.

Check npm test and npm run typecheck, then the production build. Inspect 390 × 844 and 360 × 640, desktop, actual iPhone Safari and Android Chrome where available. Test permission denial, replay, an unclear recording, ₹250 → first bluff ₹220 → second bluff, exhausted replies, a deal, one wallet deduction, skip, immediate restart and hint-free coffee recall. Compare screenshots against the two references. Report what was tested and any missing native-language or device checks. Leave merging to the owner.
