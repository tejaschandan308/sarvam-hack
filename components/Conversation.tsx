"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { Pulse } from "../app/replyCue.ts";
import { WHO } from "../lib/results.ts";
import type { Talk } from "../lib/talk.ts";
import { Action } from "./Action.tsx";
import { Bubble } from "./Bubble.tsx";
import { Feedback } from "./Feedback.tsx";
import { Icon } from "./Icon.tsx";
import { Reply } from "./Reply.tsx";
import { Steps } from "./Steps.tsx";
import { PLACES } from "./places.ts";
import { useExplain, useText } from "./useExplain.ts";

/** They fill the screen. What they said floats over them, and your turn to answer is right under it. */
export function Conversation({ talk, pulse, portrait, beside, showMeanings, onBack, onMenu, onOver }: {
  talk: Talk;
  pulse: Pulse | null;
  portrait: ReactNode;
  /** Next to them, clear of their face. */
  beside?: ReactNode;
  showMeanings: boolean;
  onBack: () => void;
  onMenu: () => void;
  /** Once they've said goodbye. It happens by itself, unless something got in the way. */
  onOver: () => void;
}) {
  const { round, result, mic, done, total, task } = talk;
  const { place } = WHO[talk.scene];
  const t = useText();
  const explain = useExplain();
  const panel = useRef<HTMLElement>(null);

  // The button you pressed was swapped for another, so carry on from the next thing to press.
  useEffect(() => {
    if (document.activeElement === document.body) {
      panel.current?.querySelector<HTMLElement>(".cards :enabled, .action")?.focus({ preventScroll: true });
    }
  }, [round, result, task.line, task.cards?.placed.join()]);

  if (!round) return null;
  // A failed card check leaves the preceding voice result in the lesson.
  // Its feedback belongs to the cards alone, including while they reset.
  const cardMiss = talk.stage.input === "cards" && talk.reaction.gesture === "shake";
  return (
    <>
      <div className="portrait" aria-hidden="true">{portrait}</div>
      <header className="hud">
        <button className="round" onClick={onBack} aria-label={t("leave", { place: t(place) })}><Icon name="close" /></button>
        <Steps label={t("rounds-done")} done={done} total={total} />
        {/* While you record or wait, the menu would only get in the way. */}
        <button className="round" onClick={onMenu} disabled={mic.state !== "idle"} aria-label={t("menu")}><Icon name="dots" /></button>
      </header>
      <div className="air">
        <Purchase stage={talk.stage} />
        {beside}
      </div>
      {/* Always here, so a screen reader reads out each result. */}
      <div className="how-slot" role="status" aria-atomic="true">
        {result && !cardMiss && <Feedback result={result} play={talk.play} pulse={pulse} />}
        {mic.notice && <div className="how unheard"><Icon name="again" /><p>{explain(mic.notice)}</p></div>}
      </div>
      <Bubble key={round.line.kannada} talk={talk} line={round.line} />
      {(!round.isLast || talk.isStuck) && (
        <section className="panel" ref={panel}>
          {pulse && <i key={pulse.id} aria-hidden="true" className={`answer-flash ${pulse.cue}`} />}
          {round.isLast ? <Action icon="arrow" onClick={onOver}>{t("continue")}</Action> : <Reply talk={talk} showMeanings={showMeanings} />}
        </section>
      )}
    </>
  );
}

/** Keep the purchase in view across retries. On the errand it leaves with the seller. */
export function Purchase({ stage: { scene, deal, round } }: Pick<Talk, "stage">) {
  if (scene === "bus" && deal.item === "ticket" && deal.quantity) {
    return (
      <div className="tickets" data-paid={deal.paid !== null} aria-hidden="true">
        {Array.from({ length: deal.quantity }, (_, i) => <i key={i}><Icon name="bus" /></i>)}
      </div>
    );
  }
  if (scene === "shop" && round === "total" && deal.item === "rice") {
    return <img className="shopping" src={PLACES.shop.picture} alt="" />;
  }
  return null;
}
