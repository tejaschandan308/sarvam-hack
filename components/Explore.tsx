"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { prefersStill } from "../lib/prefersStill.ts";
import type { Journey } from "../lib/journey.ts";
import type { Scene } from "../lib/scene.ts";
import type { Tab } from "../lib/useApp.ts";
import { ARROW } from "./Action.tsx";
import { CHECK, Icon } from "./Play.tsx";
import { PLACE, StageName } from "./Stage.tsx";
import { Tabs } from "./Tabs.tsx";
import { useText } from "./useExplain.ts";

/** Where things are on the street, in shares of the picture. The signs' heights are in globals.css. */
const STOPS = {
  auto: { biscuit: [47, 74.2], door: [23, 73] },
  coffee: { biscuit: [52, 61], door: [68, 52] },
} as const;

/** Drawn on the street, with no conversation yet. */
const SOON = { fruit: "buy-fruit", bus: "catch-a-bus" } as const;

/** Biscuit's trail: from the auto to the coffee stall, and then on to what's coming. */
const TRAIL = [[43.6, 75.6], [50.6, 74], [54, 71.6], [55.7, 68.7], [53.9, 65.4], [50, 63.2]];
const ONWARDS = [
  [42.9, 59.8], [38.5, 57], [37.6, 53.4], [39.4, 49.9], [42.6, 46.1], [47.2, 42.9],
  [52.8, 40.2], [55.7, 37.4], [55.7, 33.8], [56, 30.4], [61.8, 28], [68.4, 26.2],
];
const WALK_MS = 1600;

const spot = ([x, y]: readonly number[]) => ({ left: `${x}%`, top: `${y}%` });

/** Where Biscuit was waiting the last time you saw the street, so you can watch him walk on from there. */
let wasAt: Scene | null = null;

/**
 * The street is the way through the app. Every sign says what you'd do there now, gold is what to do next, and a
 * check is a place where you've said it all from memory. You can always go to either.
 */
export function Explore({ toward, journey, onGo, onTab, language, onLanguage }: {
  /** The door you're walking up to. */
  toward: Scene;
  /** How far they've got with each place, and which one is next. */
  journey: Journey;
  onGo: (scene: Scene) => void;
  onTab: (tab: Tab) => void;
  /** The name of the one they read. */
  language: string;
  onLanguage: () => void;
}) {
  const t = useText();
  const { places, next, done, total } = journey;
  const sign = useRef<HTMLButtonElement>(null);
  const biscuit = useRef<HTMLImageElement>(null);
  const [x, y] = STOPS[toward].door;

  // On a short screen the street scrolls, so start where the next stop can be seen.
  useEffect(() => {
    // Newer browsers return a promise here, which React would take for a clean-up.
    void sign.current!.scrollIntoView({ block: "nearest" });
  }, [next]);

  useEffect(() => {
    const from = wasAt;
    wasAt = next;
    if (!from || from === next || prefersStill()) return;
    const steps = from === "auto" ? TRAIL : TRAIL.toReversed();
    const way = [STOPS[from].biscuit, ...steps, STOPS[next].biscuit];
    biscuit.current!.animate(way.map(spot), { duration: WALK_MS, easing: "ease-in-out" });
  }, []);

  function go(scene: Scene) {
    wasAt = next;
    onGo(scene);
  }

  return (
    <>
      <div className="backdrop">
        <div className="district" style={{ "--x": `${x}%`, "--y": `${y}%` } as CSSProperties}>
          <img src="/art/explore/street.webp" width={887} height={1774} alt="" fetchPriority="high" />
          <Paws trail={TRAIL} isWalked={next === "coffee" || places.auto.number > 1} />
          <Paws trail={ONWARDS} />
          <img
            className="biscuit"
            ref={biscuit}
            src={`/art/learning/${done === total ? "joy" : "recall"}.webp`}
            alt=""
            style={spot(STOPS[next].biscuit)}
          />
          {(["auto", "coffee"] as const).map((scene) => {
            const isNext = scene === next;
            const place = places[scene];
            const { isDone } = place;
            return (
              <button
                key={scene}
                ref={isNext ? sign : undefined}
                className={`sign ${scene} ${isNext ? "next" : isDone ? "done" : ""}`}
                onClick={() => go(scene)}
              >
                {isDone && !isNext && <Icon path={CHECK} />}
                <span>
                  {t(PLACE[scene])} <StageName place={place} />
                  {" "}
                  {(isNext || isDone) && <span className="sr-only">{t(isNext ? "next" : "done")}</span>}
                </span>
                {(isNext || !isDone) && <Icon path={ARROW} />}
              </button>
            );
          })}
          {(["fruit", "bus"] as const).map((stop) => (
            <p key={stop} className={`sign soon ${stop}`}>
              <span>{t(SOON[stop])} <small>{t("coming-soon")}</small></span>
            </p>
          ))}
        </div>
        <header className="chapter">
          <p>{t("street-progress", { count: done, total })}</p>
          <h2>{t("koramangala")}</h2>
        </header>
      </div>
      <i className="dusk" aria-hidden="true" />
      <button className="language" onClick={onLanguage} aria-label={t("change-language", { language })}>
        {language} <Icon path="M7 10l5 5 5-5" />
      </button>
      <Tabs on="explore" onOpen={onTab} />
    </>
  );
}

function Paws({ trail, isWalked = false }: { trail: number[][]; isWalked?: boolean }) {
  return (
    <svg className={isWalked ? "paws walked" : "paws"} viewBox="0 0 100 200" aria-hidden="true">
      {trail.map(([x, y], i) => (
        <g key={y} transform={`translate(${x} ${y * 2}) rotate(${i % 2 ? 18 : -12}) scale(0.112)`}>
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
