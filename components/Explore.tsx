"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { prefersStill } from "../lib/prefersStill.ts";
import type { Scene } from "../lib/scene.ts";
import type { Lesson, Tab } from "../lib/useApp.ts";
import { Icon } from "./Icon.tsx";
import { LessonSheet } from "./LessonSheet.tsx";
import { Tabs } from "./Tabs.tsx";
import { PLACES } from "./places.ts";
import { useText } from "./useExplain.ts";

/** Where things are on the street, in shares of the picture. The markers' heights are in globals.css. */
const STOPS = {
  auto: { biscuit: [41, 74.2], door: [23, 73] },
  coffee: { biscuit: [47.5, 58.5], door: [68, 52] },
} as const;

/** Biscuit's trail, between the auto and the coffee stall. */
const TRAIL = [[50.6, 68.6], [53.4, 66.4], [54.6, 63.8], [53.6, 61.2], [51, 58.9], [48.6, 56.6]];
const WALK_MS = 1600;

const spot = ([x, y]: readonly number[]) => ({ left: `${x}%`, top: `${y}%` });

/** Where Biscuit was waiting the last time you saw the street, so you can watch him walk on from there. */
let wasAt: Scene | null = null;

/** The street is the way through the app. The gold marker is what to do next, and you can always go to either. */
export function Explore({ toward, next, isAllDone, lessons, onGo, onTab, language, onLanguage }: {
  /** The door you're walking up to. */
  toward: Scene;
  next: Scene;
  /** They've said every line from memory. */
  isAllDone: boolean;
  lessons: Record<Scene, Lesson>;
  onGo: (scene: Scene, justRead?: string[]) => void;
  onTab: (tab: Tab) => void;
  /** The name of the one they read. */
  language: string;
  onLanguage: () => void;
}) {
  const t = useText();
  const [open, setOpen] = useState<Scene | null>(null);
  const biscuit = useRef<HTMLImageElement>(null);
  const [x, y] = STOPS[toward].door;

  useEffect(() => {
    const from = wasAt;
    wasAt = next;
    if (!from || from === next || prefersStill()) return;
    const steps = from === "auto" ? TRAIL : TRAIL.toReversed();
    const way = [STOPS[from].biscuit, ...steps, STOPS[next].biscuit];
    biscuit.current!.animate(way.map(spot), { duration: WALK_MS, easing: "ease-in-out" });
  }, []);

  function start(scene: Scene, justRead?: string[]) {
    wasAt = next;
    setOpen(null);
    onGo(scene, justRead);
  }

  /** Halfway through the ride, it says so. */
  const labelOf = (scene: Scene) => {
    const { number, count, isDone } = lessons[scene].place;
    return t(scene === "auto" && !isDone && (number > 1 || count > 0) ? "resume-ride" : PLACES[scene].go);
  };

  return (
    <>
      <div className="backdrop">
        <div className="district" style={{ "--x": `${x}%`, "--y": `${y}%` } as CSSProperties}>
          <img src="/art/explore/street.webp" width={887} height={1774} alt="" fetchPriority="high" />
          <Paws trail={TRAIL} />
          <img
            className="biscuit"
            ref={biscuit}
            src={`/art/learning/${isAllDone ? "joy" : "recall"}.webp`}
            alt=""
            style={spot(STOPS[next].biscuit)}
          />
          {(["auto", "coffee"] as const).map((scene) => (
            <button key={scene} className={`marker ${scene} ${scene === next ? "next" : ""}`} onClick={() => setOpen(scene)} aria-haspopup="dialog">
              <i><Icon name={PLACES[scene].icon} /></i>
              {labelOf(scene)}
              {scene === next && <span className="sr-only">{t("next")}</span>}
            </button>
          ))}
        </div>
      </div>
      <i className="rain" aria-hidden="true" />
      <header className="topbar">
        <div>
          <p className="kicker"><Icon name="pin" /> {t("bengaluru")}</p>
          <h2>{t("koramangala")}</h2>
        </div>
        <button className="language" onClick={onLanguage} aria-label={t("change-language", { language })}>
          <Icon name="globe" /> {language}
        </button>
      </header>
      <Tabs on="explore" onOpen={onTab} />
      <LessonSheet lesson={open && lessons[open]} onStart={start} onClose={() => setOpen(null)} />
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
