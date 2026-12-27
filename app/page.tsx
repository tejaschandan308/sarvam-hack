"use client";

import { useEffect } from "react";
import { Character, picturesOf } from "../components/Character.tsx";
import { Conversation } from "../components/Conversation.tsx";
import { Ending } from "../components/Ending.tsx";
import { Explore } from "../components/Explore.tsx";
import { FareTag } from "../components/FareTag.tsx";
import { MenuSheet } from "../components/MenuSheet.tsx";
import { Notebook } from "../components/Notebook.tsx";
import { art } from "../components/World.tsx";
import { LanguageContext, ScriptContext } from "../components/useExplain.ts";
import { explain, text } from "../lib/explain.ts";
import { markReady } from "../lib/reload.ts";
import { useApp } from "../lib/useApp.ts";

/** Which screen to draw. What happens on them is in lib/useApp.ts. */
export default function Page() {
  const app = useApp();
  const { screen, settings, playback, street, ride, coffee, way, house, ending, words, sheet, go, openTab } = app;
  const { language, script } = settings;
  const onStreet = () => openTab("explore");
  const around = { showMeanings: settings.showMeanings, onBack: onStreet, onMenu: () => sheet.open("menu"), onOver: app.finish };

  useEffect(markReady, []);
  useEffect(() => {
    // Have the pictures ready, so they show the moment you need them.
    const learning = ["auto", "coffee", "house", "joy"].map((name) => `/art/learning/${name}.webp`);
    for (const src of [...[...picturesOf("manju"), ...picturesOf("seller"), ...picturesOf("lakshmi"), "ride", "depart"].map(art), ...learning]) new Image().src = src;
  }, []);

  return (
    <LanguageContext value={language}>
    <ScriptContext value={script}>
    <main className={`stage ${screen}`}>
      <h1 className="sr-only">{explain(text("app"), language)}</h1>
      {(screen === "home" || screen === "pushing-in") && (
        <Explore {...street} onGo={go} onTab={openTab} onLanguage={() => sheet.open("language")} />
      )}
      {screen === "words" && <Notebook {...words} {...playback} onTab={openTab} onGo={go} />}
      {screen === "talk" && (
        <Conversation
          talk={ride.talk}
          portrait={<Character who="manju" {...ride.talk} />}
          beside={ride.fare !== null && <FareTag fare={ride.fare} isAgreed={ride.isAgreed} />}
          {...around}
        />
      )}
      {screen === "coffee" && <Conversation talk={coffee.talk} portrait={<Character who="seller" {...coffee.talk} />} {...around} />}
      {screen === "way" && <Conversation talk={way.talk} portrait={<Character who="manju" {...way.talk} />} {...around} />}
      {screen === "house" && <Conversation talk={house.talk} portrait={<Character who="lakshmi" {...house.talk} />} {...around} />}
      {screen === "ending" && (
        <Ending {...ending} playback={playback} onStreet={onStreet} onReview={() => sheet.open("review")} />
      )}
      <MenuSheet sheet={sheet} settings={settings} playback={playback} onAgain={ending.again} />
    </main>
    </ScriptContext>
    </LanguageContext>
  );
}
