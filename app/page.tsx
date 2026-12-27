"use client";

import { useEffect, useState } from "react";
import { REACT_MS } from "../lib/reactions.ts";
import { Character, picturesAt } from "../components/Character.tsx";
import { Conversation } from "../components/Conversation.tsx";
import { Ending } from "../components/Ending.tsx";
import { Explore } from "../components/Explore.tsx";
import { FareTag } from "../components/FareTag.tsx";
import { MenuSheet } from "../components/MenuSheet.tsx";
import { Notebook } from "../components/Notebook.tsx";
import { PLACES } from "../components/places.ts";
import { art } from "../components/World.tsx";
import { LanguageContext, ScriptContext } from "../components/useExplain.ts";
import { explain, text } from "../lib/explain.ts";
import { NEIGHBOURHOODS } from "../lib/neighbourhoods.ts";
import { markReady } from "../lib/reload.ts";
import type { Stage } from "../lib/talk.ts";
import { useApp } from "../lib/useApp.ts";
import { useReplyEffects } from "./useReplyEffects.ts";

/** Where the conversation is, for styles, motion and sound. What each one means is in docs/connect.md. */
const stageData = ({ session, turn, scene, round, phase, reply, input, isHelped, deal, money }: Stage) => ({
  "data-session": session,
  "data-turn": turn,
  "data-scene": scene,
  "data-round": round,
  "data-phase": phase,
  "data-reply": reply ?? undefined,
  "data-input": input ?? undefined,
  "data-helped": isHelped,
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
  const effects = useReplyEffects(screen === "talk" ? talk : null, sheet.view !== null);
  const onStreet = () => openTab("explore");
  const [returning, setReturning] = useState(false);
  useEffect(() => {
    if (screen !== "home") setReturning(false);
  }, [screen]);
  const around = { showMeanings: settings.showMeanings, onBack: onStreet, onMenu: () => sheet.open("menu"), onOver: app.finish };

  useEffect(markReady, []);
  useEffect(() => {
    // Have the pictures ready, so they show the moment you need them.
    const learning = ["joy", "pack"].map((name) => `/art/learning/${name}.webp`);
    for (const src of [...["ride", "depart"].map(art), ...learning]) new Image().src = src;
  }, []);
  useEffect(() => {
    if (screen === "talk") new Image().src = PLACES[ending.spot].picture;
  }, [screen, ending.spot]);
  useEffect(() => {
    for (const { id, scenes } of NEIGHBOURHOODS) if (street.hoods.includes(id)) for (const name of scenes.flatMap(picturesAt)) new Image().src = art(name);
  }, [street.hoods.length]);

  return (
    <LanguageContext value={language}>
    <ScriptContext value={script}>
    <main onClickCapture={effects.onClickCapture} className={`stage ${screen}`} {...(screen === "talk" ? stageData(talk.stage) : {})}>
      <h1 className="sr-only">{explain(text("app"), language)}</h1>
      {(screen === "home" || screen === "pushing-in") && (
        <Explore {...street} returning={returning} onGo={go} onTab={openTab} onLanguage={() => sheet.open("language")} />
      )}
      {screen === "words" && <Notebook {...words} {...playback} onTab={openTab} onGo={go} />}
      {screen === "talk" && (
        <Conversation
          talk={talk}
          pulse={effects.pulse}
          portrait={<Character key={talk.scene} {...talk} pulse={effects.pulse} responseMs={REACT_MS} />}
          beside={tag && <FareTag {...tag} />}
          {...around}
        />
      )}
      {screen === "ending" && (
        <Ending {...ending} playback={playback} onStreet={() => { setReturning(true); onStreet(); }} onReview={() => sheet.open("review")} />
      )}
      <MenuSheet effects={effects.setting} sheet={sheet} settings={settings} playback={playback} onAgain={ending.again} />
    </main>
    </ScriptContext>
    </LanguageContext>
  );
}
