"use client";

import { useEffect, useRef } from "react";
import { prefersStill } from "../lib/prefersStill.ts";
import type { Face, Gesture, Reaction } from "../lib/reactions.ts";
import { art } from "./World.tsx";

const FACES: Face[] = ["listen", "quote", "laugh"];
export const MANJU = ["manju", ...FACES.map((face) => `manju-${face}`)];

const still = { rotate: "0deg", translate: "0 0" };
const GESTURES: Record<Gesture, { keys: Keyframe[]; ms: number }> = {
  nod: { keys: [still, { rotate: "2deg", translate: "0 3%" }, { rotate: "-1deg", translate: "0 -0.5%" }, { rotate: "1.5deg", translate: "0 2.5%" }, still], ms: 900 },
  shake: { keys: [still, { rotate: "-4deg", translate: "-1.5% 0" }, { rotate: "4deg", translate: "1.5% 0" }, { rotate: "-3deg", translate: "-1% 0" }, { rotate: "2deg", translate: "0.5% 0" }, still], ms: 1_000 },
  tilt: { keys: [still, { rotate: "7deg", translate: "1% 1%", offset: 0.2 }, { rotate: "7deg", translate: "1% 1%", offset: 0.75 }, still], ms: 1_800 },
};

/** Manju in his auto. His head is a layer of its own, so it can move. */
export function Manju({ face, reaction, isListening, isTalking }: {
  face: Face;
  /** Each new one is played once. */
  reaction: Reaction;
  isListening: boolean;
  isTalking: boolean;
}) {
  const head = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!reaction.gesture || prefersStill()) return;
    const { keys, ms } = GESTURES[reaction.gesture];
    const gesture = head.current!.animate(keys, { duration: ms, easing: "ease-in-out" });
    return () => gesture.cancel();
  }, [reaction]);

  return (
    <div className="manju">
      <img src={art("manju")} alt="" />
      <div className="head" ref={head}>
        <div className={isListening ? "listening" : isTalking ? "talking" : undefined}>
          {FACES.map((name) => (
            <img key={name} src={art(`manju-${name}`)} alt="" hidden={name !== face} />
          ))}
        </div>
      </div>
    </div>
  );
}
