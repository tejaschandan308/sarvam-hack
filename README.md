# sarvam-hack

Swalpa is a voice game for learning everyday Kannada in a clay Bengaluru. On your first ride you need an
auto to Koramangala. Manju opens at ₹250, locals pay ₹120, and the fare only comes down when you bargain
in Kannada. Agree on a price and he takes you to the coffee stall,
where you order in Kannada too. Bluff twice and he leaves without you.

![The street at blue hour: the ride is done and the coffee stall is next](docs/explore/app.jpg)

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
4. Manju answers with one of the lines written in that file, and `bulbul:v4-flash` speaks it. His lines are fixed
   so that every word can be taught first and explained when you tap it.

The coffee stall has three rounds: order a coffee, ask for less sugar and ask what it costs. The sugar round
reuses words from bargaining, so it hides the line until you need it. `/api/coffee` hears you
with `saaras:v4`, and `lib/judge.ts` decides what you said: two models read your reply side by side, one
for what you meant and one for how you said it. The seller's lines are saved audio, so
he answers right away.

Each question is its own round: learn two or three words, hear and read the question, answer it, and see
whether you got it right. Nothing moves on until you tap. Dotted words show what they mean when you tap them,
and the words are in `lib/words.ts`. A ride has five rounds, listed as `LESSON` in `lib/negotiate.ts`. The
look comes from `docs/learning` and `docs/clay`.

The street is the way through the app: a check is a conversation you've finished, gold is the next one, and
Biscuit waits beside it. Only a fare you agreed on or a coffee you paid for counts as finished, and it's saved
in the browser. The coffee stall is always open, so you can practise there first. The fruit stall and the bus
stop have no conversation yet, so they say "Coming soon". The screen is `components/Explore.tsx`, and its
design is in `docs/explore`.

In Review, each reply has one of three marks: correct, understood but there's a better way to say it, or
try again. It checks grammar, not pronunciation, and speech recognition can fix a mistake before the
check sees it. Stars count both the fare and how many sentences were correct.

The people and autos are in `public/art/clay`, from the design in `docs/clay`. The street in
`public/art/explore` is the one from `docs/explore` with its shine and road reflections toned down. Explore
shows all of it, and the drive after a ride shows the same street from closer up (`components/World.tsx`).

The phrases, fares and driver's lines are in `lib/scene.ts` and `lib/negotiate.ts`.
The coffee stall is in `lib/coffee.ts`, and its lines are in `content/coffee.json`.

## Languages and letters

There are two separate settings, both under the language button and both saved in the browser:

- **Language** is what the app explains things in: English, Hindi, Tamil, Telugu or Malayalam.
- **Read Kannada in** is the letters the Kannada is written in: English letters, the language's own script, or
  Kannada script. Until the learner picks one, it follows the language. Once picked, it stays when they change
  language.

Neither one touches saved progress, or the Kannada that is spoken and understood.

Each language is one file in `content/meanings`, such as `hi.json`. It has the meaning of every word, line, task and
note, and everything the app itself says, under fixed ids. Components get meanings from `useExplain()` and the
app's own words from `useText()`. English fills any gaps, and a test fails if a screen has English written into it.
What the learner says is explained live, in the same language.

Kannada on screen goes through `<Kannada>` or `useSpell()`, never a script picked by the component. The spellings are
made from the Kannada by rule, in `lib/devanagari.ts` and `lib/indic.ts`, so they also work for whatever the learner
says. Sarvam's transliteration doesn't go from one Indian script to another. Tamil has one letter for p and b, so
a small ³ marks the soft sound where a reader would get it wrong: without it, "banni" (come) reads as "pig".

To add a language:

1. Run `npm run draft-meanings ta` with its code. Sarvam Translate drafts everything from `en.json`.
2. Correct the draft. Single words are often wrong: "sala", meaning "times", came back as "sugar" in Hindi, Tamil and
   Telugu. A line that lost a blank such as `{fare}`, or a Kannada quote such as `[Meter haaki]`, is not saved and
   the script fails, because its sample price would show instead of the real one. Running it again only fills in
   what's missing, so corrections stay.
3. Run `npm run check-meanings ta`. It puts every line back into English next to the original, one word at a time.
4. Add the language to `LANGUAGES` in `lib/explain.ts`, and its letters to `SCRIPTS` in `lib/scripts.ts`.
5. Have someone who reads the language check it. So far no native reader has checked any of the four.

## My Kannada

The notebook lists every word a learner has met, today or ever, with a level:

- **Heard**: it was played out loud.
- **Practised**: they said it and were understood, with that word on screen at some point in the round.
- **Recalled**: they said it and were understood, without seeing it first.

Only words Sarvam really heard count. Asking for less sugar with "kammi" finishes the round, but says nothing
about "kadime". `lib/progress.ts` has the rules, and `lib/learning.ts` saves small events in the browser under
`swalpa:learning:v1`: word id, place, round, date and whether there was help. Recordings and transcripts are
never saved. Progress stays on one device and goes if the browser's site data is cleared.

## Limits

Every reply spends Sarvam credits, so `lib/limits.ts` caps how much one visitor and everyone together can
play in a day. The counts live in Vercel's runtime cache, which can lose one now and then, so treat the caps
as close, not exact. On the production site, `/test` and the routes only it uses return 404.

## Saved audio

`npm run voice-lines content/first-turn.json` reads a list of `{ "id", "text", "voice" }` lines and saves each one
in `public/audio` as `<id>.mp3`, plus a slower `<id>-slow.mp3`. `voice` is `driver` unless you write `tutor` or `seller`.

It skips files that already exist, so if you change a line or a voice, delete its old files first. Write
numbers as words: the voice misreads digits. Have a native speaker check the lines before you make the audio.
