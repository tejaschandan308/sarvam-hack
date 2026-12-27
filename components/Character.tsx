"use client";

import { useEffect, useRef } from "react";
import { prefersStill } from "../lib/prefersStill.ts";
import type { Face, Gesture, Reaction } from "../lib/reactions.ts";
import type { Scene } from "../lib/scene.ts";
import { art } from "./World.tsx";

/** Each picture is the scene without the head, and then the head once for every face they have. */
const FACES = { manju: ["listen", "quote", "laugh"], seller: ["smile"], lakshmi: ["smile"] };

/**
 * Who that is, by place. A place in SCENERY has no picture of its person yet, so it shows part of the street instead.
 * Once there is one, add it to FACES and here, and take the place out of SCENERY.
 */
const AT: Record<Exclude<Scene, Scenery>, Who> = { auto: "manju", way: "manju", coffee: "seller", house: "lakshmi", shop: "seller" };
const SCENERY = ["fruit", "bus"] as const;
type Scenery = (typeof SCENERY)[number];
const isScenery = (scene: Scene): scene is Scenery => (SCENERY as readonly Scene[]).includes(scene);
/** Until someone has a picture for a face, they keep their first one. */
const faceOf = (who: Who, face: Face) => (FACES[who].includes(face) ? face : FACES[who][0]);
type Who = keyof typeof FACES;
export const picturesOf = (who: Who) => [who, ...FACES[who].map((face) => `${who}-${face}`)];

const still = { rotate: "0deg", translate: "0 0" };
const GESTURES: Record<Gesture, { keys: Keyframe[]; ms: number }> = {
  nod: { keys: [still, { rotate: "2deg", translate: "0 3%" }, { rotate: "-1deg", translate: "0 -0.5%" }, { rotate: "1.5deg", translate: "0 2.5%" }, still], ms: 900 },
  shake: { keys: [still, { rotate: "-4deg", translate: "-1.5% 0" }, { rotate: "4deg", translate: "1.5% 0" }, { rotate: "-3deg", translate: "-1% 0" }, { rotate: "2deg", translate: "0.5% 0" }, still], ms: 1_000 },
  tilt: { keys: [still, { rotate: "7deg", translate: "1% 1%", offset: 0.2 }, { rotate: "7deg", translate: "1% 1%", offset: 0.75 }, still], ms: 1_800 },
};

/** Who you're talking to. Their head is a layer of its own, so it can move. */
export function Character({ scene, ...rest }: { scene: Scene } & Omit<Parameters<typeof Person>[0], "who">) {
  if (isScenery(scene)) return <div className={`character scenery ${scene}`} />;
  return <Person who={AT[scene]} {...rest} />;
}

function Person({ who, face, reaction, mic, isTalking }: {
  who: Who;
  face: Face;
  /** Each new one is played once. */
  reaction: Reaction;
  mic: { state: string };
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
    <div className={`character ${who}`}>
      <img src={art(who)} alt="" />
      <div className="head" ref={head}>
        <div className={mic.state !== "idle" ? "listening" : isTalking ? "talking" : undefined}>
          {FACES[who].map((name) => (
            <img key={name} src={art(`${who}-${name}`)} alt="" hidden={name !== faceOf(who, face)} />
          ))}
        </div>
      </div>
    </div>
  );
}
