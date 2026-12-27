# Changing how Swalpa looks

For anyone redesigning the screens. The logic is done and tested separately, so the look can change without touching it.

## What to change

- `app/page.tsx`: which screen to draw, and what is on it
- `components`: every screen and its parts
- `app/globals.css`: all styles
- `public/art`: the pictures

Leave `lib`, `content` and `app/api` alone. If a design needs something they don't give you, add it there first and
pass it in, instead of working it out in a component. `npm test` fails if a component starts using the game's logic.

## The look

It's called Monsoon: a rainy Bengaluru evening, with clay characters. Colours, radii, shadows and gaps are variables at
the top of `app/globals.css`, so change them there and not in a rule.

- **Navy** is the evening and whatever a character says. **Ivory** is yours: your line, sheets, the notebook. **Gold** is
  the one thing to do next. **Forest green** only means it worked.
- **Fraunces** is for headings and the line you're about to say, **Nunito** for everything else. Neither has Indian
  letters, so those come from the Anek fonts.
- `Icon`, `Action`, `Play`, `Sentence`, `Steps` and `Sheet` are shared by every screen. Use them before adding another.

Getting around should take almost no thought. One objective, one gold button, and nothing on screen that isn't needed now.

## What each screen gets

`useApp()` in `lib/useApp.ts` returns everything, and `app/page.tsx` hands it out. `app.screen` is one of:

| Screen | Component | Its props |
| --- | --- | --- |
| `home`, `pushing-in` | `Explore` | `app.street`: which place is next. Tapping a marker opens a `LessonSheet` |
| `talk` | `Conversation`, wherever you are | `app.talk`, plus the fare or the money left for `FareTag`. `app.talk.scene` is who you're with |
| `ending` | `Ending` | `app.ending`: which place, how the ride went, what it did for the `level`, the `takeaway`, and what's next |
| `words` | `Notebook` | `app.words`: every word, today's words and a word's page |

`MenuSheet` is the sheet over any screen. `app.sheet.view` says what's in it, and null means closed.

Each place is a `Place` from `lib/journey.ts`, with three `levels`: done, now or locked. The marker shows the one they're at,
and the sheet lists all three. Done ones can be played again. The gold marker is a suggestion, and every place that's open always works. Jayanagar opens after
Level 1 of the four places in Koramangala, and its name isn't on the street until then.

## A conversation

Every conversation is one `Talk`, described in `lib/talk.ts`. `Bubble` is their side, `Reply` is yours and `Feedback` is
the line between. These are the states to design for:

- **`round`**: what they say. With `isLast` it's goodbye, and nothing is left to answer. `isStuck` means it won't go on
  by itself, usually because the sound is blocked. Only then is there a Continue button.
- **`task`**: `line` is the whole line to say, `cards` is the line to put together and the words to do it with, `words` is
  a hint on their own, and with none of those it's all up to them. `level` is how this line is played, and `needsTip` says when to mention that words can be tapped.
- **`cards.clues`** is what goes in each blank after a hint, and `cards.gone` is a card it took away. `cards.whole` is the line while they're still learning it. `cards.wrong` is
  which blanks are about to be emptied. `cards.check` is null until the line is full, and then it takes the place of the microphone. The `wrong` animation in the CSS is as long as `WRONG_MS` in `lib/useBuild.ts`.
- **`getHelp`** is null once there's nothing more to show. **`quiet`** is for when they can't speak: `isOn` means only cards and
  no microphone, and `toggle` changes it. It's null in Level 2, where they can already pick. Null means no button.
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

What to call: `mic.press`, `hearThem`, `hearLine`, `getHelp`, `quiet.toggle`, `task.cards.pick`, `takeBack` and `check`, and `play(line, voice)` for any other line.

For motion and sound, `talk.stage` says where the conversation is and what's being bought. [connect.md](connect.md) has every value.

## Keep these

They look like details, but the learning depends on them.

1. **Show only what `task` gives you.** What's on the screen decides whether a word counts as remembered or read. If
   `task.line` is null, don't show the line anywhere, or which card goes where.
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

Still to draw: a picture made for the endings, which are put together from the clay pieces in `public/art/learning`, and the
seller handing over the coffee. The moment for it is when `app.talk.done` goes from 1 to 2 there.
The fruit seller, the shopkeeper and the conductor each have one picture, so they don't listen, frown or laugh yet. [connect.md](connect.md) says where they are.
