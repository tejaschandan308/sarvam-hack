"use client";

import { useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { TextId } from "../lib/explain.ts";
import type { App } from "../lib/useApp.ts";
import type { Playback } from "../lib/talk.ts";
import { quoting } from "../lib/words.ts";
import { Action } from "./Action.tsx";
import { Tray } from "./Character.tsx";
import { Icon } from "./Icon.tsx";
import { Play } from "./Play.tsx";
import { Sentence } from "./Sentence.tsx";
import { Biscuit, DrivingAuto, World } from "./World.tsx";
import { PLACES } from "./places.ts";
import { ScriptContext, useExplain, useText } from "./useExplain.ts";

type Props = App["ending"] & {
  playback: Playback;
  onStreet: () => void;
  onReview: () => void;
};

/** More than this is a list to read. */
const MOST_NAMED = 2;

/** What you did, one thing to take with you, and where to go next. After a ride, you see the auto off first. */
export function Ending(props: Props) {
  const { ride } = props;
  const [skip, setSkip] = useState(false);
  const [arrived, setArrived] = useState(ride === null);
  const t = useText();
  if (ride && ride.fare === null) return <DroveOff {...props} />;
  if (arrived) return <Celebration {...props} />;
  return (
    <>
      <World><DrivingAuto name="ride" leaves={false} skip={skip} onArrive={() => setArrived(true)} /></World>
      <i className="rain" aria-hidden="true" />
      <header className="hud middle"><p className="deal" role="status"><Icon name="check" /> {t("deal-at", { fare: `₹${ride!.fare}` })}</p></header>
      <button className="skip" onClick={() => setSkip(true)}>{t("skip")}</button>
    </>
  );
}

function Celebration({ spot, ride, money, bought, level, opened, next, again, ...rest }: Props) {
  const t = useText();
  const earned = level?.isNew || spot === "errand";
  const milestone = earned || !!opened;
  const continuing = level && level.left.length > 0 && next.spot === spot && next.level === level.number;
  const title = bought ? t(`got-${bought.item}${bought.count > 1 ? "s" : ""}` as TextId, { count: `${bought.count}`, fare: `₹${bought.fare}` }) : !ride ? t(PLACES[spot].done, { fare: `₹${money ?? 0}` }) : ride.saved > 0 ? t("you-saved", { fare: `₹${ride.saved}` }) : t("you-paid", { fare: `₹${ride.fare}` });
  return (
    <>
      <div className={`party ${spot}`} data-opened={opened ?? undefined} data-milestone={milestone || undefined} aria-hidden="true">
        <i className="rays" />
        {milestone && Array.from({ length: 12 }, (_, i) => <i key={i} className="petal" />)}
        <div className="prize">
          <img src={PLACES[spot].picture} width={512} height={512} alt="" />
          {bought && <Tray item={bought.item} count={bought.count} />}
        </div>
        <img className="joy" src="/art/learning/joy.webp" width={512} height={512} alt="" />
      </div>
      <After
        title={title}
        award={earned && (
          <span className="award">
            <i><Icon name="check" /></i>
            <span>
              {t(PLACES[spot].name)}
              {level && <span aria-hidden="true"> · {t("level", { n: level.number })}</span>}
              {level && (level.number < 3 || opened) && <span className="sr-only"> <LevelNote {...level} /></span>}
            </span>
          </span>
        )}
        note={opened ? <span className="unlocked"><Icon name="sun" /> {t("now-open", { place: t(opened) })}</span>
          : level && (level.left.length > 0 || (level.isNew && level.number === 3)) ? <LevelNote {...level} />
          : ride && ride.saved > 0 ? <><s>₹{ride.fare! + ride.saved}</s> <b>₹{ride.fare}</b></> : null}
        action={
          <Action icon={PLACES[next.spot].icon} onClick={next.go}>
            <span className="next-stop">
              <small>{t(continuing ? "try-again" : "next")}{next.level && ` · ${t("level", { n: next.level })}`}</small>
              {t(PLACES[next.spot].go)}
            </span>
            <Icon name="arrow" />
          </Action>
        }
        {...rest}
      />
    </>
  );
}

/** What it did for the level: done, or which lines are still to say. */
function LevelNote({ number, left }: NonNullable<Props["level"]>) {
  const t = useText();
  const explain = useExplain();
  if (left.length === 0) return number === 3 ? t("last-level-done", { n: number }) : t("level-done", { n: number, next: number + 1 });
  if (left.length > MOST_NAMED) return t("many-left", { n: number, count: left.length });
  const line = left.map((meaning) => `“${explain(meaning)}”`).join(", ");
  return t(left.length === 1 ? "line-left" : "lines-left", { n: number, line });
}

/** He leaves without you. It says why, and you can go straight back. */
function DroveOff({ ride, again, spot, money, bought, level, opened, next, ...rest }: Props) {
  const t = useText();
  const isBluff = ride!.exit === "bluff";
  return (
    <>
      <World><Biscuit /><DrivingAuto name="depart" leaves skip={false} onArrive={() => {}} /></World>
      <i className="rain" aria-hidden="true" />
      <After
        title={t(isBluff ? "bluff" : "out-of-replies")}
        note={t(isBluff ? "bluff-why" : "out-of-replies-why")}
        action={<Action icon="again" onClick={again}>{t("try-again")}</Action>}
        {...rest}
      />
    </>
  );
}

function After({ title, award, note, action, takeaway, playback, onStreet, onReview }: {
  title: string;
  award?: ReactNode;
  note: ReactNode;
  action: ReactNode;
} & Pick<Props, "takeaway" | "playback" | "onStreet" | "onReview">) {
  const t = useText();
  const explain = useExplain();
  const script = useContext(ScriptContext);
  const heading = useRef<HTMLHeadingElement>(null);
  const awardId = useId();
  const noteId = useId();
  // The conversation is gone, so a screen reader carries on from here.
  useEffect(() => heading.current!.focus({ preventScroll: true }), []);
  return (
    <>
      <header className="hud end">
        {award && <div id={awardId}>{award}</div>}
        <button className="round" onClick={onReview} aria-label={t("review")}><Icon name="chat" /></button>
      </header>
      <section className="after">
        <h2 ref={heading} tabIndex={-1} aria-describedby={[award && awardId, note && noteId].filter(Boolean).join(" ") || undefined}>{title}</h2>
        {note && <p className="note" id={noteId}>{note}</p>}
        {takeaway && (
          <div className="takeaway">
            <p className="kicker"><Icon name="book" /> {t("take-with-you")}</p>
            <div className="mine">
              <Sentence line={{ ...takeaway.line, meaning: {} }} play={playback.play} />
              <Play line={takeaway.line} voice="tutor" {...playback} />
            </div>
            <p>{quoting(explain(takeaway.note), script)}</p>
          </div>
        )}
        {action}
        <button className="link" onClick={onStreet}><Icon name="map" />{t("back-to-street")}</button>
      </section>
    </>
  );
}
