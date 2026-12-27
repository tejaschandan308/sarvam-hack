# How Swalpa works

Notes for anyone changing the code. The [README](../README.md) has the short version. If you're only changing how it
looks, start with [ui.md](ui.md).

## How a turn works

1. Your recording goes to `/api/turn`, and Sarvam `saaras:v4` turns it into text twice: once cleaned up,
   and once word for word, so your mistakes are kept.
2. `sarvam-105b-conversations` works out what you were trying to say (too costly, use the meter, and so on).
   At the same time `gemma4`, on the same Sarvam key, checks the word-for-word version for mistakes.
   It also catches phrases that were heard as nonsense, such as "Meter haaki" coming back as "Meet Rocky".
3. `lib/negotiate.ts` decides the new fare. This is plain code, so the AI can't give away a free ride.
   A ride has eight replies, and only Kannada he understands uses one up. English, silence, a failed request or
   something he can't make out are free and aren't scored. He keeps waiting for an answer to the same question.
   If the first model sends back something broken, a second one is asked, so a reply isn't lost over it.
4. Manju answers with one of the lines written in that file, and `bulbul:v4-flash` speaks it. His lines are fixed
   so that every word can be explained when you tap it.

The coffee stall has three rounds: order a coffee, ask for less sugar and ask what it costs. The sugar round
reuses words from bargaining, so if you've said them to Manju it leaves them out: "Sakkare [a little less] haaki". `/api/coffee` hears you
with `saaras:v4`, and `lib/judge.ts` decides what you said: two models read your reply side by side, one
for what you meant and one for how you said it. The seller's lines are saved audio, so
he answers right away.

Each question is its own round, on one screen. He speaks, and your answer is right under his line. Tap a
word to see what it means. Nobody says it for you unless you tap "Hear it". You tap to speak and tap to finish, and what he says
back starts the next round, with one short line on how it went. If the browser won't play his voice by itself, his
line is still there to read, with a button to hear it. Dotted words show what they mean when you tap them, and the words are in
`lib/words.ts`. A ride has five rounds, listed as `LESSON` in `lib/negotiate.ts`. The
look comes from `docs/learning` and `docs/clay`.

## Where things are

- **Rules**: `lib/ride.ts` and `lib/stall.ts` say what each answer does, on top of `lib/negotiate.ts` and
  `lib/coffee.ts`. `lib/journey.ts` says how far you've got. They are plain functions that never touch the browser, so the tests play whole conversations.
- **Running them**: `lib/useTalk.ts` runs either conversation: the voices, the microphone, the help, the reactions and
  what gets noted. `lib/useRide.ts` and `lib/useCoffee.ts` give it the rules. `lib/useApp.ts` puts them together with
  the street, the menu, My Kannada and the settings.
- **Drawing them**: `app/page.tsx` and `components`. They get everything as props and decide nothing.
  `lib/architecture.test.ts` fails if a component starts using the game's logic, or the logic a component.

## The street

The street is the way through the app. Tapping a place opens a sheet with what you'll do there, how far along you are and
a start button. Each place has three stages, and the sheet says in plain words what to expect:

1. **Learning the lines**: the whole line is there to say.
2. **With gaps**: the words that matter most are left out, and the gap has how they start and what they mean. "Show
   me" brings back the whole line and says it, or you can pick the words from a few.
3. **On your own**: only what to do. A hint is still one tap away, and it's only what the words mean.

A stage ends when every line there has been said that way or better, not when a conversation does. Agreeing to ₹250 at
once finishes the ride with two of five lines learned, and asking to see a line in stage 2 leaves that line there. A
line said from memory counts at once, whatever stage it's in, and nothing is ever taken away.

The gold marker is the suggested next step: both places at stage 1, then both at stage 2, then both at stage 3. Both
places are always open, and Biscuit waits by the next one. A conversation ends with what you got done, one thing to take
with you, and what comes next. The thing to take away is never a line you're about to say from memory.

The rules are in `lib/journey.ts`. For each line it keeps the best way it was ever said and when, in the browser under
`swalpa:lines:v1`. For anyone who played before that was saved, it's worked out from the words they'd said and the
conversations they'd finished, and the old progress stays as it was. The screen is `components/Explore.tsx`, and how
everything looks is in [ui.md](ui.md).

### What counts as what

- The whole line was on screen, or they tapped a gap or "Show me" to see it: **read**.
- They saw the line with a gap, or opened the words to pick from, then said it: **with a hint**. The words
  they saw the start of count as said with help.
- Nothing but what to do was on screen: **from memory**.
- They picked the words and sent them without speaking: the conversation goes on, but it only counts as read, and no word
  counts as said. This follows the same bargaining rules and uses no Sarvam credits.

## Feedback

Manju shows how he took what you said before he answers: he nods when it worked, shakes his head when it didn't, and
tilts it when he couldn't make you out. He laughs when you beat him to a better price or make a silly offer, never at
a mistake. `lib/reactions.ts` picks the reaction from his move, and `components/Character.tsx` plays it. The fare hangs
next to him and counts down when you win a round (`components/FareTag.tsx`), so the screen below doesn't repeat it.
With reduced motion, only his face and the number change.

The coffee seller nods, shakes his head and tilts it for the same reasons. He has one face, so it doesn't change.

Under his picture is one short line about your last answer:

- **It worked**: how the sentence is built, such as "Say the thing first, then haaki", the first two times you use it
  there. After that only his reaction. The lines are `patterns` in `content/meanings`, and `lib/patterns.ts` picks one.
  It never quotes a word that the next round asks for.
- **He understood, but there's a better way**: the better line, and the one thing to change if there is only one.
  `lib/mistakes.ts` finds it by comparing the two sentences, so it can't make up a rule.
- **It didn't work**: why, and what was heard, so you can tell a mistake from a mishearing.

In Review, each reply has one of three marks: correct, understood but there's a better way to say it, or
try again. It checks grammar, not pronunciation, and speech recognition can fix a mistake before the
check sees it. Stars count both the fare and how many sentences were correct.

The people and autos are in `public/art/clay`, from the design in `docs/clay`. The `manju` files are its `listen`,
`quote` and `laugh` pictures with his head cut out, so it can move, and the auto painted in behind it. The `seller`
files are its `coffee` picture done the same way. The street in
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

A reply he understood counts for the words in it even if it didn't bring the price down. The level never goes down.
If you've recalled a word but then needed help with it twice in a row, it's marked for revision. None of
this is on the page. It has only the words and what they mean, starting with the ones you've said. The levels decide how
much help a line starts with.

Only words Sarvam really heard count. Asking for less sugar with "kammi" finishes the round, but says nothing
about "kadime". `lib/progress.ts` has the rules, and `lib/learning.ts` saves small events in the browser under
`swalpa:learning:v1`: word id, place, round, date and whether there was help. Recordings and transcripts are
never saved. Progress stays on one device and goes if the browser's site data is cleared.

## Help that fades

The stages above decide how much help a line starts with. A line that's further along than its place gets less, so
nobody has to read out what they already know.

- **A line they've never said here** starts whole, unless they know its words from somewhere else. The sugar line starts
  with a gap, because the missing words were already said to Manju. `lib/help.ts` works that out from their words, and
  there's always something to go on the first time.
- **A word they've never met** is always shown, at any stage.
- **More help** is always one tap away and never costs a reply, and a wrong answer brings the next step by itself. It
  only means that line wasn't said from memory this time.

## When something goes wrong

- **A bad connection**: a recording that doesn't get through is sent once more by itself. After 30 seconds it gives up,
  says so, and you can tap again. None of this uses up a reply (`lib/send.ts`).
- **A call, or another app, while you talk**: the recording is thrown away, because half a sentence would only be
  misheard (`lib/recorder.ts`).
- **Storage is blocked**, as in some private windows: everything works, and is forgotten when you leave.
- **A script doesn't load**, which can happen right after a new version goes live: the page loads itself again, twice at
  most, and never once the buttons work (`lib/reload.ts`).
- **The screen breaks**: `app/error.tsx` offers to try again. Progress is saved as you go.

## Limits

Every reply spends Sarvam credits, so `lib/limits.ts` caps how much one visitor and everyone together can
play in a day. This has nothing to do with the eight replies in a ride, so the free ones count here too. The counts live in Vercel's runtime cache, which can lose one now and then, so treat the caps
as close, not exact. On the production site, `/test` and the routes only it uses return 404.

## Saved audio

`npm run voice-lines content/first-turn.json` reads a list of `{ "id", "text", "voice" }` lines and saves each one
in `public/audio` as `<id>.mp3`, plus a slower `<id>-slow.mp3`. `voice` is `driver` unless you write `tutor` or `seller`.

It skips files that already exist, so if you change a line or a voice, delete its old files first. Write
numbers as words: the voice misreads digits. Have a native speaker check the lines before you make the audio.
