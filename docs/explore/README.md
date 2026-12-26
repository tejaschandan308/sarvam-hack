# Explore · Bengaluru at blue hour

**Approved on 26 December 2026.** The street is the learning path. Keep the miniature clay look with a slightly more matte finish, warm light from the shops and quieter reflections on the road. The key visual cue is the yellow next stop. The other signs should recede. Keep Biscuit and the existing cast. The prior pixel and print experiments are retired.

![Indiranagar with the completed auto ride, active coffee stop, and two future stops](reference.jpg)

## What to open

- [reference.jpg](reference.jpg) shows the approved layout. The final lighting adjustment is still to do.
- [assets/street.webp](assets/street.webp) is the clean art without labels or the dog. Keep labels, progress, pawprints, and Biscuit separate so they can move and localise.
- Open [index.html](index.html) locally with its assets directory. It starts just after the ride. Tap the locked fruit stall, follow the hint to coffee and choose the second reply to see an unlock. Use the top-right menu to restart from the auto. This standalone study uses a private sample key, no microphone and no server. Its English quiz illustrates navigation only.

## How to integrate with the existing app

1. Start with Home in [app/page.tsx](../../app/page.tsx). Preserve onStart, onCoffee, onTab and onLanguage. Scope the new overview to Explore. Keep existing close-ups, real speech checks, bargaining, dotted words and the notebook. Keep the current Koramangala destination consistent with the lesson. Indiranagar is an example chapter in this concept.
2. Use the positions in stops and lines in the prototype as a starting point. Use accessible React buttons over the clean portrait artwork, with at least 44 px tap targets. Reuse the existing learner assets and coffee audio. Keep the language shortcut and both navigation tabs visible. Translate all labels through the current app text system and preserve the independent reading script setting. Test English, Hindi, Tamil, Telugu and Malayalam.
3. Use actual completed conversations to mark progress. A fresh learner starts at the auto. A check means replay, gold means next, and a locked stop explains how to open it. Keep existing direct access to coffee for practice. Make sure replay, changing language or backing out does not award or erase progress.
4. Fruit and bus are future examples of reusing a price question. Until their real lessons exist, label them as upcoming or omit them. Preserve a useful next action after coffee. Do not count a sample multiple-choice answer toward spoken recall.
5. Keep motion small. Follow Biscuit along the pawprints and move towards the selected storefront before handing off to the existing lesson. Skip movement for reduced motion. Check small screens, enlarged text, long labels and safe areas. Allow vertical scrolling if needed.

The image and prototype are references for the working branch. Keep the existing app available while the design is reviewed. The package includes Nunito and Fraunces licences. Progression logic and approximate label sizes were checked separately. Full browser and device testing is still needed.
