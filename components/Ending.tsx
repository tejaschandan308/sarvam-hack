"use client";

import { useState, type ReactNode } from "react";
import type { Recap as Said } from "../lib/journey.ts";
import type { Outcome } from "../lib/ride.ts";
import { Action, ARROW } from "./Action.tsx";
import { CHECK, Icon } from "./Play.tsx";
import { Links, Recap } from "./Stage.tsx";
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

/** You drive off together, or he leaves without you. Then what you did, what you said, and what's next. */
export function Ending({ fare, saved, exit, recap, next, onAgain, ...links }: Outcome & {
  recap: Said;
  /** The way on to the next place. */
  next: ReactNode;
  onAgain: () => void;
} & Parameters<typeof Links>[0]) {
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
          <Recap {...recap} />
          <Action icon={ARROW} onClick={onAgain}>{t("try-again")}</Action>
          <Links {...links} />
        </Card>
      ) : arrived ? (
        <Card title={saved > 0 ? t("you-saved", { fare: `₹${saved}` }) : t("you-paid", { fare: `₹${fare}` })}>
          <Recap {...recap} />
          {next}
          <Links {...links} />
        </Card>
      ) : (
        <button className="clay pill skip" onClick={() => setSkip(true)}>{t("skip")}</button>
      )}
    </>
  );
}
