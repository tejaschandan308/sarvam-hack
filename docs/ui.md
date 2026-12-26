# Changing how Swalpa looks

For anyone redesigning the screens. The logic is done and tested separately, so the look can change without touching it.

## What to change

- `app/page.tsx`: which screen to draw, and what is on it
- `components`: every screen and its parts
- `app/globals.css`: all styles
- `public/art`: the pictures

Leave `lib`, `content` and `app/api` alone. If a design needs something they don't give you, add it there first and
pass it in, instead of working it out in a component. `npm test` fails if a component starts using the game's logic.

## What each screen gets

`useApp()` in `lib/useApp.ts` returns everything, and `app/page.tsx` hands it out. `app.screen` is one of:

| Screen | Component | Its props |
| --- | --- | --- |
| `home`, `pushing-in` | `Explore` | `app.street`: `journey` is the stage of each place, the next one, and the steps done |
| `talk` | `Conversation` with Manju | `app.ride.talk`, plus the fare for `FareTag` |
| `coffee` | `Conversation` with the seller | `app.coffee.talk`, and `app.coffee.recap` once he's said goodbye |
| `ending` | `Ending` | `app.ending`: the fare, what they saved, why he left, and the `recap` |
| `words` | `Notebook` | `app.words`: every word, today's words, the counts and a word's page |

`MenuSheet` is the sheet over any screen. `app.sheet.view` says what's in it, and null means closed.

## Stages

Each place has three: learn the lines, use hints, then on your own. `lib/journey.ts` works them out and the screens only
show them. `components/Stage.tsx` has every piece, so they can be redesigned in one file:

- **`StageName`**: a `Place`. `number` is 1 to 3, `stage` is `learn`, `hints` or `alone`, and `count` of `total` lines are
  through it. `isDone` means every line has been said from memory, so only then does a sign get a check. It's on both
  signs on the street and on the button at the end, so people know what they're walking into.
- **`Recap`**: what they said, how (`read`, `hint` or `memory`), and `ahead`, one line on what changes next time.
- **`NextPlace`**: `app.next`, straight on to the next place. It's a suggestion. Both signs always work.
- **`Links`**: the street, their words and the review.

`talk.intro` is one line on what's different this time. It's there until the first reply, then null.

## A conversation

Both conversations are one `Talk`, described in `lib/talk.ts`. These are the states to design for:

- **`round`**: what they say. With `isLast` it's goodbye, and nothing is left to answer.
- **`task.help`**: 2 shows the line to say in `task.line`. With 1 and 0 that is null, and `task.words` are the only
  words to show. 1 has the hint, and 0 has only words they've never met, if any.
- **`mic.state`**: `idle`, `starting`, `recording`, `thinking`. `mic.notice` is why nothing came of it.
- **`result`**: null, or how the last answer went.

| `result.kind` | What happened | Also there |
| --- | --- | --- |
| `correct` | It worked | sometimes `pattern` |
| `better` | It worked, with something to improve | `line`, sometimes `fix` |
| `wrong` | He understood, but it didn't help | `said` |
| `unheard` | English, or he couldn't make it out | `said` |

- **`face`, `reaction`, `isTalking`**: how they look right now. `reaction` is a new object for every answer, so an
  animation can start from it. `Character` turns these into pictures. If you add a face for the seller, name it
  `listen`, `quote` or `laugh`, and he uses it by himself.
- **`isSilent`**: the sound didn't play, so say that the line can be read.

What to call: `mic.press`, `hearThem`, `hearLine`, `getHelp`, and `play(line, voice)` for any other line.

## Keep these

They look like details, but the learning depends on them.

1. **Show only what `task` gives you.** What's on the screen decides whether a word counts as remembered or read. If
   `task.line` is null, don't show the line anywhere, and always show everything in `task.words`.
2. **Never play a voice by yourself.** They speak, and then it's quiet until the learner taps something.
3. **Always show the text of what they say**, with dotted words that explain themselves. `Sentence` does this.
4. **All text goes through `useText()` or `useExplain()`, and all Kannada through `<Kannada>`, `<Sentence>` or
   `useSpell()`.** That is how five languages and six kinds of letters keep working. New text is a new id in all five
   files in `content/meanings`.
5. **`unheard` must not look like a mistake.** It may have been the microphone.
6. **Results stay in a `role="status"` element that is always there**, or screen readers miss them.
7. **With reduced motion, only faces and numbers change.** Use `prefersStill()`. Laughter is never about a mistake.
8. **`<main>` is `stage` plus the screen's name**, buttons are at least 44 pixels, and Kannada has no letter spacing.

## Before you finish

`npm run typecheck`, `npm test` and `npm run build`. Then look at 360 by 640 with large text, in Malayalam and Tamil,
which are the longest, and once with reduced motion.

Still to draw: the seller handing over the coffee. The moment for it is when `app.coffee.talk.done` goes from 1 to 2.
