"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import type { Pulse } from "../app/replyCue.ts";
import type { TurnMotion } from "../app/useTurnMotion.ts";
import { prefersStill } from "../lib/prefersStill.ts";
import { WHO } from "../lib/results.ts";
import type { Talk } from "../lib/talk.ts";
import { Action } from "./Action.tsx";
import { Bubble } from "./Bubble.tsx";
import { Character } from "./Character.tsx";
import { Feedback } from "./Feedback.tsx";
import { Icon } from "./Icon.tsx";
import { Purchase } from "./Purchase.tsx";
import { Reply } from "./Reply.tsx";
import { Steps } from "./Steps.tsx";
import { useExplain, useText } from "./useExplain.ts";

/** They fill the screen. What they said floats over them, and your turn to answer is right under it. */
export function Conversation({ talk, pulse, motion, beside, showMeanings, onBack, onMenu, onOver }: {
  talk: Talk;
  pulse: Pulse | null;
  motion: TurnMotion;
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
  const { outgoing, isPayment, responseMs, errors } = motion;
  const panel = useRef<HTMLElement>(null);

  // Ease in the next task after the reaction. The mic and buttons remain
  // live, and another turn or a mic press cancels the old animation.
  const turn = talk.stage.turn;
  useLayoutEffect(() => {
    if (!turn || !panel.current || prefersStill()) return;
    const entries = Array.from(panel.current.querySelectorAll<HTMLElement>(".aim, .mine, .cards, .slots, .words-hint"));
    const motions = entries.map(node => node.animate?.(
      [{ opacity: 0.56, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }],
      { duration: 210, delay: responseMs / 2, easing: "ease-out", fill: "backwards" },
    ));
    const cancel = () => motions.forEach(motion => motion?.cancel());
    const el = panel.current;
    el.addEventListener("pointerdown", cancel, { once: true });
    return () => {
      el.removeEventListener("pointerdown", cancel);
      cancel();
    };
  }, [turn, responseMs]);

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
  const showReceipt = isPayment && !result?.pattern && !cardMiss && talk.stage.phase === "accepted";
  return (
    <>
      <div className="portrait" aria-hidden="true" data-handoff={outgoing ? "leaving" : undefined}>
        {outgoing && (
          <Character key={outgoing.scene} {...talk} stage={outgoing} scene={outgoing.scene}
            isTalking={false} pulse={pulse} responseMs={responseMs * 0.55} />
        )}
        <Character key={talk.scene} {...talk} pulse={isPayment && pulse?.cue !== "retry" ? null : pulse} responseMs={responseMs} />
      </div>
      <header className="hud">
        <button className="round" onClick={onBack} aria-label={t("leave", { place: t(place) })}><Icon name="close" /></button>
        <Steps label={t("rounds-done")} done={done} total={total} />
        {/* While you record or wait, the menu would only get in the way. */}
        <button className="round" onClick={onMenu} disabled={mic.state !== "idle"} aria-label={t("menu")}><Icon name="dots" /></button>
      </header>
      <div className="air">
        <Purchase stage={outgoing ?? talk.stage} leaving={!!outgoing} />
        {beside}
      </div>
      {/* Always here, so a screen reader reads out each result. */}
      <div className="how-slot" data-payment={showReceipt || undefined} role="status" aria-atomic="true">
        {result && !cardMiss && <Feedback result={result} play={talk.play} pulse={pulse} />}
        {mic.notice && <div className="how unheard"><Icon name="again" /><p>{explain(mic.notice)}</p></div>}
      </div>
      <Bubble key={round.line.kannada} talk={talk} line={round.line} />
      {(!round.isLast || talk.isStuck) && (
        <section className="panel" ref={panel}>
          {pulse && <i key={pulse.id} aria-hidden="true" className={`answer-flash ${pulse.cue}`} />}
          {round.isLast ? <Action icon="arrow" onClick={onOver}>{t("continue")}</Action> : <Reply errors={errors} talk={talk} showMeanings={showMeanings} />}
        </section>
      )}
    </>
  );
}
