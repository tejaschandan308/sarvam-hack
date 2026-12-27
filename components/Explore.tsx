"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Level, Place } from "../lib/journey.ts";
import { prefersStill } from "../lib/prefersStill.ts";
import { hoodOf, NEIGHBOURHOODS, type NeighbourhoodId, type Spot } from "../lib/neighbourhoods.ts";
import type { Scene } from "../lib/scene.ts";
import type { Tab } from "../lib/useApp.ts";
import { Icon } from "./Icon.tsx";
import { LessonSheet } from "./LessonSheet.tsx";
import { Tabs } from "./Tabs.tsx";
import { PLACES } from "./places.ts";
import { useText } from "./useExplain.ts";

/**
 * Where things are on the street, in shares of the picture. The markers' heights are in globals.css. Jayanagar has no
 * picture of its own yet, so it's the same street, with other places on it.
 */
const STOPS = {
  auto: { biscuit: [41, 74.2], door: [23, 73] },
  coffee: { biscuit: [47.5, 58.5], door: [68, 52] },
  house: { biscuit: [59, 35.5], door: [88, 31] },
  way: { biscuit: [66, 81.5], door: [70, 78] },
  fruit: { biscuit: [44, 39.5], door: [22, 35] },
  shop: { biscuit: [66, 81.5], door: [70, 78] },
  bus: { biscuit: [58, 24.5], door: [74, 19] },
  errand: { biscuit: [41, 74.2], door: [23, 73] },
} as const;

/** Biscuit's trail, between the auto and the coffee stall. */
const TRAIL = [[50.6, 68.6], [53.4, 66.4], [54.6, 63.8], [53.6, 61.2], [51, 58.9], [48.6, 56.6]];
const WALK_MS = 1600;

const spot = ([x, y]: readonly number[]) => ({ left: `${x}%`, top: `${y}%` });

/** Where Biscuit was waiting the last time you saw the street, so you can watch him walk on from there. */
let wasAt: Spot | null = null;

/** The street is the way through the app. The gold marker is what to do next, and you can always go to any of them. */
export function Explore({ toward, next, isAllDone, places, hoods, isErrandOpen, onGo, onTab, language, onLanguage }: {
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
  // The one with the next thing to do, until they choose. Their progress can arrive after the first look.
  const [picked, setPicked] = useState<NeighbourhoodId | null>(null);
  const hood = picked ?? hoodOf(next);
  const { scenes } = NEIGHBOURHOODS.find(({ id }) => id === hood)!;
  const spots: Spot[] = [...scenes, ...(isErrandOpen && hoodOf("errand") === hood ? ["errand" as const] : [])];
  const biscuit = useRef<HTMLImageElement>(null);
  const [x, y] = STOPS[toward].door;

  useEffect(() => {
    const from = wasAt;
    wasAt = next;
    if (!from || from === next || hoodOf(from) !== hoodOf(next) || prefersStill()) return;
    const steps = from === "auto" && next === "coffee" ? TRAIL : from === "coffee" && next === "auto" ? TRAIL.toReversed() : [];
    const way = [STOPS[from].biscuit, ...steps, STOPS[next].biscuit];
    biscuit.current?.animate(way.map(spot), { duration: WALK_MS, easing: "ease-in-out" });
  }, []);

  function start(spot: Spot, level?: Level) {
    wasAt = next;
    setOpen(null);
    onGo(spot, { level });
  }

  return (
    <>
      <div className="backdrop">
        <div className="district" style={{ "--x": `${x}%`, "--y": `${y}%` } as CSSProperties}>
          <img src="/art/explore/street.webp" width={887} height={1774} alt="" fetchPriority="high" />
          {hood === "koramangala" && <Paws trail={TRAIL} />}
          {hoodOf(next) === hood && (
            <img
              className="biscuit"
              ref={biscuit}
              src={`/art/learning/${isAllDone ? "joy" : "recall"}.webp`}
              alt=""
              style={spot(STOPS[next].biscuit)}
            />
          )}
          {spots.map((scene) => (
            <button key={scene} className={`marker ${scene} ${scene === next ? "next" : ""}`} onClick={() => setOpen(scene)} aria-haspopup="dialog">
              <i><Icon name={PLACES[scene].icon} /></i>
              <span>{t(PLACES[scene].go)} {scene !== "errand" && <small>{t("level", { n: places[scene].number })}</small>}</span>
              {scene === next && <span className="sr-only">{t("next")}</span>}
            </button>
          ))}
        </div>
      </div>
      <i className="rain" aria-hidden="true" />
      <header className="topbar">
        <div>
          <p className="kicker"><Icon name="pin" /> {t("bengaluru")}</p>
          <h2>{t(hood)}</h2>
          {hoods.filter((id) => id !== hood).map((id) => (
            <button key={id} className="other-hood" onClick={() => setPicked(id)}>{t(id)} <Icon name="next" /></button>
          ))}
        </div>
        <button className="language" onClick={onLanguage} aria-label={t("change-language", { language })}>
          <Icon name="globe" /> {language}
        </button>
      </header>
      <Tabs on="explore" onOpen={onTab} />
      <LessonSheet scene={open} places={places} onStart={start} onClose={() => setOpen(null)} />
    </>
  );
}

function Paws({ trail }: { trail: number[][] }) {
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
