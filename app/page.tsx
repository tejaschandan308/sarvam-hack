"use client";

import { useEffect } from "react";
import { Action, ARROW } from "../components/Action.tsx";
import { Character, picturesOf } from "../components/Character.tsx";
import { Conversation } from "../components/Conversation.tsx";
import { Ending } from "../components/Ending.tsx";
import { Explore } from "../components/Explore.tsx";
import { FareTag } from "../components/FareTag.tsx";
import { MenuSheet } from "../components/MenuSheet.tsx";
import { Notebook } from "../components/Notebook.tsx";
import { Links, NextPlace, Recap } from "../components/Stage.tsx";
import { art } from "../components/World.tsx";
import { LanguageContext, ScriptContext } from "../components/useExplain.ts";
import { explain, text } from "../lib/explain.ts";
import { markReady } from "../lib/reload.ts";
import { useApp } from "../lib/useApp.ts";

/** Which screen to draw. What happens on them is in lib/useApp.ts. */
export default function Page() {
  const app = useApp();
  const { screen, settings, playback, street, ride, coffee, ending, next, words, sheet, go, openTab } = app;
  const { language, script, showEnglish } = settings;
  const t = (...what: Parameters<typeof text>) => explain(text(...what), language);
  const toStreet = () => openTab("explore");
  const links = { onStreet: toStreet, onWords: () => openTab("words"), onReview: () => sheet.open("review") };
  const again = () => go("auto");

  useEffect(markReady, []);
  useEffect(() => {
    // Have the pictures ready, so they show the moment you walk up.
    for (const name of [...picturesOf("manju"), ...picturesOf("seller"), "ride", "depart"]) new Image().src = art(name);
  }, []);

  return (
    <LanguageContext value={language}>
    <ScriptContext value={script}>
    <main className={`stage ${screen}`}>
      <h1 className="sr-only">{t("app")}</h1>
      {(screen === "home" || screen === "pushing-in") && (
        <Explore {...street} onGo={go} onTab={openTab} onLanguage={() => sheet.open("language")} />
      )}
      {screen === "words" && <Notebook {...words} {...playback} onTab={openTab} onGo={go} />}
      {screen === "talk" && (
        <Conversation
          talk={ride.talk}
          portrait={
            <>
              <Character who="manju" {...ride.talk} />
              {ride.fare !== null && <FareTag fare={ride.fare} isAgreed={ride.isAgreed} />}
            </>
          }
          showEnglish={showEnglish}
          onBack={toStreet}
          onMenu={() => sheet.open("menu")}
        >
          <Action icon={ARROW} onClick={ride.leave}>{t("continue")}</Action>
        </Conversation>
      )}
      {screen === "ending" && (
        <Ending {...ending} next={<NextPlace {...next} />} onAgain={again} {...links} />
      )}
      {screen === "coffee" && (
        <Conversation
          talk={coffee.talk}
          portrait={<Character who="seller" {...coffee.talk} />}
          showEnglish={showEnglish}
          onBack={toStreet}
          onMenu={() => sheet.open("menu")}
        >
          <p className="says">{t("stall-done")}</p>
          <Recap {...coffee.recap} />
          <NextPlace {...next} />
          <Links {...links} />
        </Conversation>
      )}
      <MenuSheet sheet={sheet} settings={settings} playback={playback} onAgain={again} />
    </main>
    </ScriptContext>
    </LanguageContext>
  );
}
