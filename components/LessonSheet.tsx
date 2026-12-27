"use client";

import type { Level, Place } from "../lib/journey.ts";
import type { Spot } from "../lib/neighbourhoods.ts";
import type { Scene } from "../lib/scene.ts";
import { Action } from "./Action.tsx";
import { Icon } from "./Icon.tsx";
import { Sheet } from "./Sheet.tsx";
import { PLACES } from "./places.ts";
import { useText } from "./useExplain.ts";

const NAMES = { 1: "level-1", 2: "level-2", 3: "level-3" } as const;

/** What you're about to do, and its three levels: the ones behind you, the one you're at, and what's still locked. An errand has none. */
export function LessonSheet({ scene, places, onStart, onClose }: {
  /** Null while it's closed. */
  scene: Spot | null;
  places: Record<Scene, Place>;
  onStart: (spot: Spot, level?: Level) => void;
  onClose: () => void;
}) {
  const t = useText();
  const place = scene && scene !== "errand" ? places[scene] : null;
  return (
    <Sheet title={scene ? t(PLACES[scene].go) : ""} isOpen={scene !== null} onClose={onClose}>
      {scene === "errand" && (
        <div className="lesson">
          <p>{t(PLACES.errand.goal)}</p>
          <Action icon="arrow" onClick={() => onStart("errand")}>{t("start-errand")}</Action>
        </div>
      )}
      {scene && place && (
        <div className="lesson">
          <p>{t(PLACES[scene].goal)}</p>
          <ol className="levels">
            {place.levels.map(({ number, state }) => (
              <li key={number}>
                <button className={state} onClick={() => onStart(scene, number)} disabled={state === "locked"}>
                  <i aria-hidden="true">{state === "now" ? number : <Icon name={state === "done" ? "check" : "lock"} />}</i>
                  <span>
                    <small>{t(state === "now" ? "start-level" : "level", { n: number })}</small>
                    {t(NAMES[number])}
                  </span>
                  {state === "now" && <Icon name="arrow" />}
                  {state === "done" && <em>{t("play-again")}</em>}
                  {state === "locked" && <span className="sr-only">{t("locked")}</span>}
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </Sheet>
  );
}
