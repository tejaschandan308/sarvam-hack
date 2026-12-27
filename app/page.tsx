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
import type { Stage } from "../lib/talk.ts";
import { useApp } from "../lib/useApp.ts";

/** Where the conversation is, for styles, motion and sound. What each one means is in docs/connect.md. */
const stageData = ({ scene, round, phase, reply, deal, money }: Stage) => ({
  "data-scene": scene,
  "data-round": round,
  "data-phase": phase,
  "data-reply": reply ?? undefined,
  "data-twist": deal.twist ?? undefined,
  "data-item": deal.item ?? undefined,
  "data-quantity": deal.quantity ?? undefined,
  "data-asked": deal.asked ?? undefined,
  "data-price": deal.price ?? undefined,
  "data-paid": deal.paid ?? undefined,
  "data-money": money ?? undefined,
});

/** Which screen to draw. What happens on them is in lib/useApp.ts. */
export default function Page() {
  const app = useApp();
  const { screen, settings, playback, street, talk, tag, ending, words, sheet, go, openTab } = app;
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
    <main className={`stage ${screen}`} {...(screen === "talk" ? stageData(talk.stage) : {})}>
      <h1 className="sr-only">{explain(text("app"), language)}</h1>
      {(screen === "home" || screen === "pushing-in") && (
        <Explore {...street} onGo={go} onTab={openTab} onLanguage={() => sheet.open("language")} />
      )}
      {screen === "words" && <Notebook {...words} {...playback} onTab={openTab} onGo={go} />}
      {screen === "talk" && (
        <Conversation
          talk={talk}
          portrait={<Character {...talk} />}
          beside={tag && <FareTag {...tag} />}
          {...around}
        />
      )}
      {screen === "ending" && (
        <Ending {...ending} playback={playback} onStreet={onStreet} onReview={() => sheet.open("review")} />
      )}
      <MenuSheet sheet={sheet} settings={settings} playback={playback} onAgain={ending.again} />
    </main>
    </ScriptContext>
    </LanguageContext>
  );
}
