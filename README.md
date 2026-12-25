# sarvam-hack

A voice game for learning everyday Kannada. In the first scene you need an auto to Koramangala.
The driver opens at ₹250, locals pay ₹120, and the fare only comes down when you bargain in Kannada.

## Run it

Needs Node 22.18 or newer and a [Sarvam API key](https://indus.sarvam.ai/key-management).

```bash
npm install
cp .env.example .env.local   # then paste your key into .env.local
npm run dev
```

Open http://localhost:3000. Browsers only allow the microphone on localhost or https, so to play on
your phone, use a deployed link.

`npm test` checks the bargaining rules. `npm run typecheck` checks types.

## How a turn works

1. Your recording goes to `/api/turn`, and Sarvam `saaras:v4` turns it into text twice: once cleaned up,
   and once word for word, so your mistakes are kept.
2. `sarvam-105b-conversations` works out what you were trying to say (too costly, use the meter, and so on).
   At the same time `gemma4`, on the same Sarvam key, checks the word-for-word version for mistakes.
   It also catches phrases that were heard as nonsense, such as "Meter haaki" coming back as "Meet Rocky".
3. `lib/negotiate.ts` decides the new fare. This is plain code, so the AI can't give away a free ride.
4. `sarvam-105b-conversations` writes the driver's reply, and `bulbul:v4-flash` speaks it.

After each reply you see one of three marks: correct, understood but there's a better way to say it, or
try again. It checks grammar, not pronunciation, and speech recognition can fix a mistake before the
check sees it. Stars count both the fare and how many sentences were correct.

The phrases, fares and driver's backup lines are in `lib/scene.ts` and `lib/negotiate.ts`.

## Saved audio

`npm run voice-lines content/first-turn.json` reads a list of `{ "id", "text", "voice" }` lines and saves each one
in `public/audio` as `<id>.mp3`, plus a slower `<id>-slow.mp3`. `voice` is `driver` unless you write `tutor`.

It skips files that already exist, so if you change a line or a voice, delete its old files first. Write
numbers as words: the voice misreads digits. Have a native speaker check the lines before you make the audio.
