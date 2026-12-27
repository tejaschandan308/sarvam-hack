"use client";

import { useLayoutEffect, useRef, type CSSProperties } from "react";
import type { Pulse } from "../app/replyCue.ts";
import type { Fruit } from "../lib/deal.ts";
import { prefersStill } from "../lib/prefersStill.ts";
import type { Scene } from "../lib/scene.ts";
import type { Talk } from "../lib/talk.ts";
import { art } from "./World.tsx";

const AT = {
  auto: "manju", way: "manju", coffee: "seller", house: "lakshmi",
  fruit: "fruit-seller", shop: "grocer", bus: "conductor",
} as const;

/** Keep the original portraits underneath. The optional expression strip loads only on entering a scene. */
export function picturesAt(scene: Scene): string[] {
  const who = AT[scene];
  if (who === "manju") return [who, "manju-listen", "manju-quote", "manju-laugh"];
  if (who === "seller" || who === "lakshmi") return [who, `${who}-smile`];
  return scene === "fruit" ? [who, "fruit"] : [who];
}

type Props = Pick<Talk, "scene" | "stage" | "isTalking" | "face" | "reaction"> & { pulse: Pulse | null; responseMs: number };

/** The same one-shot signal as the chime. No timeouts, audio or changes to the lesson. */
function useGesture(pulse: Pulse | null, responseMs: number) {
  const head = useRef<HTMLDivElement>(null);
  const expression = useRef<HTMLDivElement>(null);

  const cue = pulse?.cue;
  useLayoutEffect(() => {
    const actor = head.current, poses = expression.current;
    if (!cue || !actor?.animate || !poses?.animate || prefersStill()) return;
    const retry = cue === "retry";
    const finish = cue === "finish";
    const still = { rotate: "0deg", translate: "0 0" };
    const motion = actor.animate(retry ? [
      still, { rotate: "-2.3deg", offset: 0.24 }, { rotate: "1.6deg", offset: 0.62 }, still,
    ] : [
      still,
      { rotate: "-0.7deg", translate: "0 -0.7%", offset: 0.14 },
      { rotate: finish ? "2.3deg" : "1.6deg", translate: finish ? "0 3.2%" : "0 2.3%", offset: 0.4 },
      { rotate: "-0.4deg", translate: "0 -0.35%", offset: 0.76 },
      still,
    ], { duration: responseMs * (finish ? 0.95 : 0.82), easing: "ease-in-out" });
    // The smile crests at the bottom of the nod, then clears before the next voice.
    const smile = retry ? null : poses.animate(
      [{ backgroundPosition: "100% 0%" }, { backgroundPosition: "100% 0%" }],
      { delay: responseMs * 0.09, duration: responseMs * (finish ? 0.68 : cue === "solo" ? 0.55 : 0.43) },
    );
    return () => { motion.cancel(); smile?.cancel(); };
  }, [pulse?.id, cue, responseMs]);

  return { head, expression };
}

export function Character({ scene, stage, isTalking, face, reaction, pulse, responseMs }: Props) {
  const who = AT[scene];
  const { item, quantity } = stage.deal;
  const listening = stage.phase === "listening";
  const retry = stage.phase === "retry" || (stage.input === "cards" && reaction.gesture === "shake");
  const accepted = stage.phase === "accepted" || stage.phase === "complete";
  const beat = pulse?.cue === "retry" ? retry :
    accepted && !retry && pulse?.id === `${stage.session}/${stage.turn}`;
  const { head, expression } = useGesture(beat ? pulse : null, responseMs);
  const speaking = isTalking && !listening && stage.phase !== "checking";
  // Keep Manju's original bargaining expressions. A retry never inherits his previous laugh.
  const bargaining = scene === "auto" && speaking && !retry && stage.phase !== "unheard" && face !== "listen";
  const strip = art(`${who}-poses`);
  const headArt = who === "manju" ? `manju-${bargaining ? face : "listen"}`
    : who === "seller" || who === "lakshmi" ? `${who}-smile` : null;
  return (
    <div className={`character ${who}`}>
      <img src={art(who)} alt="" />
      <div className="head" ref={head}>
        <div className={listening ? "listening" : speaking ? "talking" : undefined}>
          {headArt && <img src={art(headArt)} alt="" />}
          <div
            ref={expression}
            className="expression"
            hidden={bargaining}
            style={{ backgroundImage: `url("${strip}")` }}
          />
        </div>
      </div>
      {scene === "fruit" && (item === "apple" || item === "orange") && quantity && <Tray item={item} count={quantity} />}
    </div>
  );
}

/** What you bought, one piece after another. */
export const Tray = ({ item, count }: { item: Fruit; count: number }) =>
  Array.from({ length: count }, (_, i) => <i key={i} className={`piece ${item}`} style={{ "--i": i, "--off": i - (count - 1) / 2 } as CSSProperties} />);
