# Swalpa

**A voice game that teaches you everyday Kannada by making you use it.** Built with Sarvam AI.

### [Play it here](https://sarvam-hack-eta.vercel.app)

It works in a phone or laptop browser, with no sign-up. You'll need a microphone.

![Four screens: the street, the three levels of a ride, the price coming down, and building a sentence from cards](docs/screens.webp)

You're new to Bengaluru and need an auto to Koramangala. Manju wants ₹250. Locals pay ₹120. The fare only
comes down when you bargain with him, out loud, in Kannada. Agree on a price and he drops you at the coffee
stall, where you order in Kannada too. Bluff about leaving twice and he drives off without you.

*Swalpa* means "a little" in Kannada, which is how much you need to get started.

## Why Swalpa

Plenty of people move to Bengaluru and never get past "Kannada gothilla" ("I don't know Kannada"). The words
they need are small ones, and they need them out loud, with someone waiting for an answer. So Swalpa skips
the grammar tables and puts you in conversations you'd really have.

It's made for someone who knows no Kannada at all:

- **Learn a line by saying it.** What you can say is right under the question. Tap a word to see what it means.
- **Three levels in each place.** First you learn the lines, then you build them from cards, then you talk on your own. Hints stay one tap away, and if you can't speak out loud, you can answer with cards.
- **Help is one tap away.** Any word with dots under it shows what it means.
- **Mistakes are fine.** If Manju understood you, it counts, and you see a better way to say it.

## What's in it

- **Koramangala:** bargaining with Manju, ordering a filter coffee, guiding Manju to your door, and talking to your house help.
- **Jayanagar, once you've done those:** buying fruit, getting groceries and taking the bus. Then a ₹200 errand that puts them together.
- **No two visits the same:** next time the bananas are sold out, or your turn is on the right, so you have to listen.
- **Five languages:** the app explains Kannada in English, Hindi, Tamil, Telugu or Malayalam.
- **Kannada in letters you can read:** English letters, your language's own script, or Kannada script.
- **My Kannada:** every word you've met, marked as heard, practised or recalled. "Recalled" means you said it
  without seeing it first.

## How it uses Sarvam

| Sarvam model | What it does here |
|---|---|
| `saaras:v4` speech to text | Hears what you say. In the auto it listens twice, once tidied up and once word for word, so fewer mistakes get hidden |
| `sarvam-105b-conversations` | Works out what you were trying to say, even when the Kannada is rough |
| `gemma4`, through Sarvam's API | Checks the sentence for mistakes, and rescues phrases that were misheard |
| `bulbul:v4-flash` text to speech | Gives Manju, the coffee seller, Lakshmi and the tutor their Kannada voices |
| `sarvam-translate:v1` | Drafted the Hindi, Tamil, Telugu and Malayalam, which were then corrected and checked against the English |

One reply in the auto goes like this:

```mermaid
flowchart LR
  A[You speak] --> B[saaras:v4<br>speech to text]
  B --> C[sarvam-105b-conversations<br>what you meant]
  B --> D[gemma4<br>how you said it]
  C --> E[Bargaining rules<br>plain code]
  E --> F[bulbul:v4-flash<br>Manju answers]
  D --> G[Feedback and<br>saved words]
```

## Choices worth a look

- **The AI never sets the price.** Models work out what you said, and plain, tested code decides the fare. Nobody
  can talk Manju into a free ride. See [`lib/negotiate.ts`](lib/negotiate.ts).
- **Manju's lines are written by hand.** That way every word he says can be taught first and explained on tap.
- **Misheard isn't the same as wrong.** "Meter haaki" (put the meter on) once came back as "Meet Rocky". The app
  now catches that instead of marking you down.
- **Tamil has one letter for both p and b.** Written plainly, "banni" (come) reads as "pig", so a small ³ marks the
  soft sound. See [`lib/indic.ts`](lib/indic.ts).
- **Your voice isn't kept.** Swalpa sends each recording to Sarvam to be understood and doesn't save it. Your word
  list stays in your own browser.

## What it can't do yet

- It checks your words and grammar, not your pronunciation. Speech recognition can also tidy up a mistake
  before the check sees it.
- No native reader has checked the Hindi, Tamil, Telugu and Malayalam yet.
- The Kannada in Jayanagar is waiting for a check by a fluent speaker, and its characters have stand-in pictures.
- Progress stays on one device.
- There's a daily limit on replies, because each one uses Sarvam credits.

## Run it yourself

You need Node 22.18 or newer and a [Sarvam API key](https://indus.sarvam.ai/key-management).

```bash
npm install
cp .env.example .env.local   # then paste your key into .env.local
npm run dev
```

Open http://localhost:3000. Browsers only allow the microphone on localhost or https, so to play on your
phone, use the [live link](https://sarvam-hack-eta.vercel.app).

`npm test` runs the tests, and `npm run typecheck` checks types.

## Find your way around

It's a Next.js app in TypeScript, hosted on Vercel.

| Where | What |
|---|---|
| [`app`](app) | The game's screens and its API routes |
| [`components`](components) | The street, the lessons, the conversations and My Kannada |
| [`lib`](lib) | Bargaining rules, Sarvam calls, scripts and progress, with tests beside them |
| [`content`](content) | The meanings in each language, and the lines for every conversation but the ride |
| [`docs`](docs) | Design references, and [how it works](docs/how-it-works.md) in more detail |
