"use client";

import type { Language } from "../lib/explain.ts";
import type { Spot } from "../lib/neighbourhoods.ts";
import { Action } from "./Action.tsx";
import { PLACES } from "./places.ts";
import { Sheet } from "./Sheet.tsx";
import { useExplain, useText } from "./useExplain.ts";

const unlock = {
  en: "Finish Level 1 at every stop in Koramangala to unlock Jayanagar.",
  hi: "जयनगर खोलने के लिए कोरमंगला की हर जगह पर लेवल 1 पूरा कीजिए।",
  ta: "ஜெயநகரைத் திறக்க கோரமங்களாவில் எல்லா இடங்களிலும் நிலை 1ஐ முடிக்கவும்.",
  te: "జయనగర్ తెరవాలంటే కోరమంగళలో ప్రతి చోటా స్థాయి 1 పూర్తి చేయండి.",
  ml: "ജയനഗർ തുറക്കാൻ കോറമംഗലയിലെ എല്ലാ ഇടങ്ങളിലും ലെവൽ 1 പൂർത്തിയാക്കൂ.",
} satisfies Record<Language, string>;

export function UnlockProgress({ done, total }: { done: number; total: number }) {
  const explain = useExplain();
  return (
    <>
      <span className="stop-count">
        <svg viewBox="0 0 44 44" aria-hidden="true">
          <circle cx="22" cy="22" r="19" />
          <circle cx="22" cy="22" r="19" pathLength="100" strokeDasharray={`${100 * done / total} 100`} />
        </svg>
        {done}/{total}
      </span>
      <span>{explain(unlock)}</span>
    </>
  );
}

/** The same sheet as a lesson, with one route back to the next playable stop. */
export function StreetPreview({ scene, next, done, total, onNext, onClose }: {
  scene: Spot;
  next: Spot;
  done: number;
  total: number;
  onNext: () => void;
  onClose: () => void;
}) {
  const t = useText();
  return (
    <Sheet title={t(PLACES[scene].go)} isOpen onClose={onClose}>
      <div className="lesson">
        <p>{t(PLACES[scene].goal)}</p>
        <div className="unlock-rule"><UnlockProgress done={done} total={total} /></div>
        <Action icon={PLACES[next].icon} onClick={onNext}>{t("next")} · {t(PLACES[next].go)}</Action>
      </div>
    </Sheet>
  );
}
