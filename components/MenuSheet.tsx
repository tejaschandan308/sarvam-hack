"use client";

import type { TextId } from "../lib/explain.ts";
import { LOCAL_FARE } from "../lib/scene.ts";
import type { App, View } from "../lib/useApp.ts";
import { Choices, Languages, Menu, Original } from "./Menu.tsx";
import { PhraseList } from "./PhraseList.tsx";
import { Chat, Review } from "./Review.tsx";
import { Sheet } from "./Sheet.tsx";
import { useText } from "./useExplain.ts";

const TITLES: Record<View, TextId> = {
  menu: "menu",
  original: "original",
  phrases: "phrases",
  chat: "conversation",
  help: "help",
  language: "language",
  choices: "say-something-else",
  review: "review",
};

/** Everything that's kept off the main screen until you ask for it. */
export function MenuSheet({ sheet, settings, playback, onAgain }: Pick<App, "sheet" | "settings" | "playback"> & { onAgain: () => void }) {
  const { view, original } = sheet;
  const { showEnglish } = settings;
  const t = useText();
  return (
    <Sheet title={t(TITLES[view ?? "menu"])} isOpen={view !== null} onBack={sheet.back} onClose={sheet.close}>
      {view === "menu" && <Menu views={sheet.views.map((each) => [each, t(TITLES[each])])} onOpen={sheet.open} />}
      {view === "language" && (
        <Languages onPick={sheet.pickLanguage} onPickScript={settings.pickScript} showEnglish={showEnglish} onToggleEnglish={settings.toggleEnglish} />
      )}
      {view === "original" && (
        <>
          <Original title={t("speaker-said", { speaker: t(original.speaker) })} line={original.line} voice={original.voice} {...playback} />
          {original.yours && <Original title={t("you-could-say")} line={original.yours} voice="tutor" {...playback} />}
        </>
      )}
      {view === "phrases" && <PhraseList phrases={sheet.phrases} showEnglish={showEnglish} {...playback} />}
      {view === "chat" && <Chat messages={sheet.messages} showEnglish={showEnglish} {...playback} />}
      {view === "help" && <HowTo {...sheet.help} />}
      {view === "choices" && <Choices choices={sheet.choices} onChoose={sheet.choose} />}
      {view === "review" && <Review {...sheet.review} showEnglish={showEnglish} onAgain={onAgain} {...playback} />}
    </Sheet>
  );
}

function HowTo({ scene, replies, repliesLeft, isLineHidden }: App["sheet"]["help"]) {
  const t = useText();
  return (
    <ul className="help">
      <li>{t("help-words")}</li>
      <li>{isLineHidden ? t("help-hint") : t("help-speak", { hear: t("hear-it"), speak: t("tap-to-speak"), finish: t("tap-to-finish") })}</li>
      {scene === "auto" ? (
        <>
          <li>{t("help-aim", { fare: `₹${LOCAL_FARE}` })}</li>
          <li>{t("help-replies", { total: replies, count: repliesLeft })}</li>
        </>
      ) : (
        <li>{t("help-stall")}</li>
      )}
      <li>{t("help-privacy")}</li>
    </ul>
  );
}
