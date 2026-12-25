# Swalpa · From a lower fare to less sugar

Tejas approved the clay look and the learning flow. The first test is whether someone can reuse **swalpa kadime** (“a little less”) at the coffee stall after bargaining with Manju. The screens are design references. The app still needs implementation.

## Start here

1. Read [the beginner conversation brief](Swalpa-Beginner-UX.md) and watch [the 25-second ride](Swalpa-Beginner-Flow.mp4). Keep one speaker and one thought on screen. On the learner’s turn, retain Hear it and Tap to speak.
2. Open [prototype.html](prototype.html) locally in a browser or watch [the 34-second walkthrough](Swalpa-Mobile.mp4). In My Kannada, select Kadime, compare the examples, then try Practise. The demo has seeded words, two coffee audio clips and a self-check. It never records the learner.
3. Use [the implementation notes](implementation.md) and [the vocabulary examples](examples.json) to build this path with real React controls. [The overview](screens.png) and [interaction reference](interaction-reference.js) show additional states. Six reusable WebP assets are in [public/art/learning](../../public/art/learning/). Keep the existing [clay world](../clay/README.md).

## 1. During the ride

Show the word breakdown only on request. Closing it returns to the same turn, without submitting a reply or starting the microphone.

![Manju and the word-by-word explanation](Swalpa-Phrase.jpg)

## 2. After the ride

Save each encountered word once per day in Today. Keep older words in All words. Tap a word to see how its meaning carries across scenes. Make the native spelling available on demand.

![Today's words and two uses of kadime](Swalpa-Notebook.jpg)

## 3. At the coffee stall

Let learners who bargained try from memory. Keep the existing Coffee.tsx progression from a task to a word hint to a complete phrase. Beginners who skipped bargaining should get a model phrase. Track help separately from success. A correct coffee order alone does not prove that the learner recalled a specific word.

![Recall a phrase and try it in another setting](Swalpa-Practice.jpg)

## What to polish

The screens have too much empty space, especially between the prompt and the action in Practise. Group related controls near the prompt, keep the primary action easy to reach and let content height adapt to the phone. Check short screens and larger text. Keep the spare space free of extra translations and stats.

The prototype skips some turns to demonstrate navigation. Preserve the live game, audio safeguards, rate limits and existing scoring. For the first playable pass, test both routes to coffee, returning from a word without losing a turn, and whether a repeat visit shows the correct words after midnight.
