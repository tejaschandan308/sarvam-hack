"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import type { Fruit } from "../lib/deal.ts";
import { prefersStill } from "../lib/prefersStill.ts";
import type { Face, Gesture, Reaction } from "../lib/reactions.ts";
import type { Scene } from "../lib/scene.ts";
import type { Stage } from "../lib/talk.ts";
import { art } from "./World.tsx";

/** Each picture is the scene without the head, and then the head once for every face they have. */
const FACES = { manju: ["listen", "quote", "laugh"], seller: ["smile"], lakshmi: ["smile"] };

/** Who that is, by place. */
const AT = { auto: "manju", way: "manju", coffee: "seller", house: "lakshmi" } as const;
/** In Jayanagar each picture is one piece, so their head doesn't move. */
const PORTRAITS = { fruit: "fruit-seller", shop: "grocer", bus: "conductor" } as const;
const hasPortrait = (scene: Scene): scene is keyof typeof PORTRAITS => Object.hasOwn(PORTRAITS, scene);
/** Until someone has a picture for a face, they keep their first one. */
const faceOf = (who: Who, face: Face) => (FACES[who].includes(face) ? face : FACES[who][0]);
type Who = keyof typeof FACES;
const picturesOf = (who: Who) => [who, ...FACES[who].map((face) => `${who}-${face}`)];
/** Everything to load before you walk up to someone. */
export const picturesAt = (scene: Scene): string[] =>
  hasPortrait(scene) ? [PORTRAITS[scene], ...(scene === "fruit" ? ["fruit"] : [])] : picturesOf(AT[scene]);

const still = { rotate: "0deg", translate: "0 0" };
const GESTURES: Record<Gesture, { keys: Keyframe[]; ms: number }> = {
  nod: { keys: [still, { rotate: "2deg", translate: "0 3%" }, { rotate: "-1deg", translate: "0 -0.5%" }, { rotate: "1.5deg", translate: "0 2.5%" }, still], ms: 900 },
  shake: { keys: [still, { rotate: "-4deg", translate: "-1.5% 0" }, { rotate: "4deg", translate: "1.5% 0" }, { rotate: "-3deg", translate: "-1% 0" }, { rotate: "2deg", translate: "0.5% 0" }, still], ms: 1_000 },
  tilt: { keys: [still, { rotate: "7deg", translate: "1% 1%", offset: 0.2 }, { rotate: "7deg", translate: "1% 1%", offset: 0.75 }, still], ms: 1_800 },
};

/** Who you're talking to. Their head is a layer of its own, so it can move. */
export function Character({ scene, stage, ...rest }: { scene: Scene; stage: Stage } & Omit<Parameters<typeof Person>[0], "who">) {
  if (!hasPortrait(scene)) return <Person who={AT[scene]} {...rest} />;
  const { item, quantity } = stage.deal;
  return (
    <div className={`character ${PORTRAITS[scene]}`}>
      <img src={art(PORTRAITS[scene])} alt="" />
      {scene === "fruit" && (item === "apple" || item === "orange") && quantity && <Tray item={item} count={quantity} />}
    </div>
  );
}

/** What you bought, one piece after another. */
export const Tray = ({ item, count }: { item: Fruit; count: number }) =>
  Array.from({ length: count }, (_, i) => <i key={i} className={`piece ${item}`} style={{ "--i": i, "--off": i - (count - 1) / 2 } as CSSProperties} />);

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
