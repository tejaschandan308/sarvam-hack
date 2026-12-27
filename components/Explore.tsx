"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties, type UIEvent } from "react";
import type { Level, Place } from "../lib/journey.ts";
import { prefersStill } from "../lib/prefersStill.ts";
import { hoodOf, NEIGHBOURHOODS, type NeighbourhoodId, type Spot } from "../lib/neighbourhoods.ts";
import type { Scene } from "../lib/scene.ts";
import type { Tab } from "../lib/useApp.ts";
import { Icon } from "./Icon.tsx";
import { LessonSheet } from "./LessonSheet.tsx";
import { StreetPreview, UnlockProgress } from "./StreetPreview.tsx";
import { Tabs } from "./Tabs.tsx";
import { PLACES } from "./places.ts";
import { hoodAt, hoodIndex, streetView } from "./street.ts";
import { useText } from "./useExplain.ts";

/**
 * Where things are, in shares of each picture. The markers' heights are in globals.css. The errand has no place of its
 * own, so it's in the open road.
 */
const STOPS = {
  auto: { biscuit: [41, 74.2], door: [23, 73] },
  coffee: { biscuit: [47.5, 58.5], door: [68, 52] },
  house: { biscuit: [59, 35.5], door: [88, 31] },
  way: { biscuit: [66, 81.5], door: [70, 78] },
  fruit: { biscuit: [51, 71], door: [24, 62] },
  shop: { biscuit: [48, 53], door: [72, 47] },
  bus: { biscuit: [55, 33.5], door: [38, 28] },
  errand: { biscuit: [48, 78], door: [50, 78] },
} as const;

/** Each neighbourhood's picture, and Biscuit's trail along its road, from the bottom up. */
const STREETS: Record<NeighbourhoodId, { picture: string; trail: readonly (readonly number[])[] }> = {
  koramangala: { picture: "street", trail: [[50.6, 68.6], [53.4, 66.4], [54.6, 63.8], [53.6, 61.2], [51, 58.9], [48.6, 56.6]] },
  jayanagar: { picture: "jayanagar", trail: [[51, 62], [48, 59.5], [47, 57], [46, 47.5], [44, 44.8], [43, 42], [44, 39], [48, 36.4]] },
};
const spot = ([x, y]: readonly number[]) => ({ left: `${x}%`, top: `${y}%` });

/** Pace the walk by distance on the 1:2 street, even when the paw prints are unevenly spaced. */
function walk(dog: HTMLImageElement, from: Spot, to: Spot) {
  if (hoodOf(from) !== hoodOf(to)) {
    const arrival = dog.animate([
      { opacity: 0, transform: "translateY(20%)" },
      { opacity: 1, transform: "translateY(-6%)", offset: 0.65 },
      { opacity: 1, transform: "none" },
    ], { duration: 420, easing: "ease-out" });
    return () => arrival.cancel();
  }
  const start = STOPS[from].biscuit, end = STOPS[to].biscuit;
  const between = STREETS[hoodOf(to)].trail.filter(([, y]) => y > Math.min(start[1], end[1]) && y < Math.max(start[1], end[1]));
  const way = [start, ...(start[1] > end[1] ? between : between.reverse()), end];
  let length = 0;
  const frames = way.map(([x, y], i) => {
    if (i) length += Math.hypot(x - way[i - 1][0], 2 * (y - way[i - 1][1]));
    return { ...spot([x, y]), offset: length };
  });
  if (!length) return;
  const strides = Math.max(2, Math.min(8, Math.round(length / 7)));
  const path = dog.animate(frames.map(frame => ({ ...frame, offset: frame.offset / length })), {
    duration: strides * 180, easing: "ease-in-out",
  });
  const gait = dog.animate([{ transform: "none" }, { transform: "translateY(-5%)" }, { transform: "none" }],
    { duration: 180, iterations: strides, easing: "ease-in-out" });
  return () => { path.cancel(); gait.cancel(); };
}

/** Where Biscuit was waiting the last time you saw the street, so you can watch him walk on from there. */
let wasAt: Spot | null = null;

/** The street is the way through the app. The gold marker is what to do next, and locked stops open a preview. */
export function Explore({ returning, toward, next, isAllDone, places, hoods, isErrandOpen, onGo, onTab, language, onLanguage }: {
  returning: boolean;
  /** The door you're walking up to. */
  toward: Spot;
  next: Spot;
  /** They've done every level. */
  isAllDone: boolean;
  places: Record<Scene, Place>;
  /** The neighbourhoods that are open. */
  hoods: NeighbourhoodId[];
  isErrandOpen: boolean;
  onGo: (spot: Spot, about: { level?: Level }) => void;
  onTab: (tab: Tab) => void;
  /** The name of the one they read. */
  language: string;
  onLanguage: () => void;
}) {
  const t = useText();
  const [open, setOpen] = useState<Spot | null>(null);
  /** The one on the screen. It starts with the next thing to do, and after that it's wherever they scroll. */
  const [hood, setHood] = useState<NeighbourhoodId>(hoodOf(next));
  const streets = useRef<HTMLDivElement>(null);
  const { canPlay, done, total } = streetView({ hoods, places, isErrandOpen });
  const previewing = !hoods.includes(hood);
  const biscuit = useRef<HTMLImageElement>(null);
  // The learner may have continued through several stops without revisiting the street.
  const [previous] = useState(() => returning ? toward : wasAt);
  const nextStop = useRef<HTMLButtonElement>(null);
  const [x, y] = STOPS[toward].door;

  useLayoutEffect(() => {
    wasAt = next;
    if (!previous || previous === next || prefersStill() || !biscuit.current?.animate) return;
    return walk(biscuit.current, previous, next);
  }, [previous, next]);

  // Progress may arrive after the first render. A swipe alone never changes next.
  useLayoutEffect(() => showHood(hoodOf(next), "instant"), [hoodOf(next)]);
  useLayoutEffect(() => {
    if (returning) nextStop.current?.focus({ preventScroll: true });
  }, [returning]);

  function showHood(id: NeighbourhoodId, behavior: ScrollBehavior) {
    const all = streets.current!;
    all.scrollTo({ top: hoodIndex(id) * all.clientHeight, behavior });
    if (behavior === "instant") setHood(id);
  }

  /** Whichever fills more of the screen. */
  function onScroll({ currentTarget: { scrollTop, clientHeight } }: UIEvent<HTMLDivElement>) {
    setHood(hoodAt(scrollTop, clientHeight));
  }

  function start(spot: Spot, level?: Level) {
    if (!canPlay(spot)) return;
    wasAt = next;
    setOpen(null);
    onGo(spot, { level });
  }

  return (
    <>
      <div className="streets" data-returning={returning || undefined} ref={streets} onScroll={onScroll}>
        {NEIGHBOURHOODS.map(({ id, scenes }) => (
          <section key={id} className={`hood ${id}`} aria-label={t(id)}>
            <div className="district" style={{ "--x": `${x}%`, "--y": `${y}%` } as CSSProperties}>
              <img src={`/art/explore/${STREETS[id].picture}.webp`} width={887} height={1774} alt="" fetchPriority={id === hood ? "high" : "low"} />
              <Paws trail={STREETS[id].trail} />
              {hoodOf(next) === id && (
                <img
                  className="biscuit"
                  ref={biscuit}
                  src={`/art/learning/${isAllDone ? "joy" : "recall"}.webp`}
                  alt=""
                  style={spot(STOPS[next].biscuit)}
                />
              )}
              {[...scenes, ...(isErrandOpen && hoodOf("errand") === id ? ["errand" as const] : [])].map((scene) => {
                const playable = canPlay(scene);
                return (
                  <button
                    key={scene}
                    ref={scene === next ? nextStop : null}
                    className={`marker ${scene} ${scene === next ? "next" : ""}`}
                    data-locked={!playable || undefined}
                    onClick={() => setOpen(scene)}
                    aria-haspopup="dialog"
                  >
                    <i><Icon name={playable ? PLACES[scene].icon : "lock"} /></i>
                    <span>{t(PLACES[scene].go)} {playable && scene !== "errand" && <small>{t("level", { n: places[scene].number })}</small>}</span>
                    {!playable && <span className="sr-only">{t("locked")}</span>}
                    {scene === next && <span className="sr-only">{t("next")}</span>}
                  </button>
                );
              })}
            </div>
            {id === "koramangala" && <i className="rain" aria-hidden="true" />}
          </section>
        ))}
      </div>
      <header className="topbar">
        <div>
          <p className="kicker"><Icon name="pin" /> {t("bengaluru")}</p>
          <h2>{t(hood)}</h2>
        </div>
        <button className="language" onClick={onLanguage} aria-label={t("change-language", { language })}>
          <Icon name="globe" /> {language}
        </button>
      </header>
      {NEIGHBOURHOODS.filter(({ id }) => id !== hood).map(({ id }) => (
        <button key={id} className={`other-hood ${previewing ? "unlock-rule" : ""}`} onClick={() => showHood(id, prefersStill() ? "instant" : "smooth")}>
          {previewing ? <UnlockProgress done={done} total={total} /> : <><Icon name={id === "jayanagar" ? "sun" : "moon"} /> {t(id)}</>}
          <span className={id === "jayanagar" ? "down" : "up"}><Icon name="next" /></span>
        </button>
      ))}
      <Tabs on="explore" onOpen={onTab} />
      {open && !canPlay(open) ? (
        <StreetPreview
          scene={open} next={next} done={done} total={total}
          onClose={() => setOpen(null)}
          onNext={() => {
            showHood(hoodOf(next), "instant");
            setOpen(next);
          }}
        />
      ) : <LessonSheet scene={open} places={places} onStart={start} onClose={() => setOpen(null)} />}
    </>
  );
}

function Paws({ trail }: { trail: readonly (readonly number[])[] }) {
  return (
    <svg className="paws" viewBox="0 0 100 200" aria-hidden="true">
      {trail.map(([x, y], i) => (
        <g key={y} transform={`translate(${x} ${y * 2}) rotate(${i % 2 ? 18 : -12}) scale(0.13)`}>
          <ellipse cy="4" rx="9" ry="7" />
          <circle cx="-10" cy="-3" r="3.5" />
          <circle cx="-4" cy="-10" r="3.5" />
          <circle cx="4" cy="-10" r="3.5" />
          <circle cx="10" cy="-3" r="3.5" />
        </g>
      ))}
    </svg>
  );
}
