"use client";

import { useState, type ReactNode } from "react";
import type { Outcome } from "../lib/ride.ts";
import { Action, ARROW } from "./Action.tsx";
import { CHECK, Icon } from "./Play.tsx";
import { Biscuit, DrivingAuto, World } from "./World.tsx";
import { useText } from "./useExplain.ts";

/** What this street scene is about, and the one thing to do next. */
function Card({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="clay card">
      <h2>{title}</h2>
      {note && <p>{note}</p>}
      {children}
    </section>
  );
}

/** You drive off together, or he leaves without you. */
export function Ending({ fare, saved, exit, onAgain, onCoffee, onReview, onWords }: Outcome & {
  onAgain: () => void;
  onCoffee: () => void;
  onReview: () => void;
  onWords: () => void;
}) {
  const t = useText();
  const [skip, setSkip] = useState(false);
  const [arrived, setArrived] = useState(false);

  return (
    <>
      <World>
        {fare === null && <Biscuit />}
        <DrivingAuto
          name={fare === null ? "depart" : "ride"}
          leaves={fare === null}
          skip={skip}
          onArrive={() => setArrived(true)}
        />
      </World>
      <header className="hud middle">
        <p className="clay pill" role="status">
          {fare === null ? t("drove-off") : <><Icon path={CHECK} /> {t("deal-at", { fare: `₹${fare}` })}</>}
        </p>
      </header>

      {fare === null ? (
        <Card
          title={t(exit === "bluff" ? "bluff" : "out-of-replies")}
          note={t(exit === "bluff" ? "bluff-why" : "out-of-replies-why")}
        >
          <Action icon={ARROW} onClick={onAgain}>{t("try-again")}</Action>
          <Links onWords={onWords} onReview={onReview} />
        </Card>
      ) : arrived ? (
        <Card
          title={saved > 0 ? t("you-saved", { fare: `₹${saved}` }) : t("you-paid", { fare: `₹${fare}` })}
          note={saved > 0 ? undefined : t("next-time")}
        >
          <Action icon={ARROW} onClick={onCoffee}>{t("get-a-coffee")}</Action>
          <Links onWords={onWords} onReview={onReview} />
        </Card>
      ) : (
        <button className="clay pill skip" onClick={() => setSkip(true)}>{t("skip")}</button>
      )}
    </>
  );
}

/** After a conversation: the words they met, and how each reply went. */
export function Links({ onWords, onReview }: { onWords: () => void; onReview: () => void }) {
  const t = useText();
  return (
    <p className="links">
      <button className="link" onClick={onWords}>{t("my-words")}</button>
      <button className="link" onClick={onReview}>{t("review")}</button>
    </p>
  );
}
