"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import layout from "../docs/clay/layout.json";
import { prefersStill } from "../lib/prefersStill.ts";

type Spot = { x: number; y: number; width?: number };
type Shadow = { x: number; y: number; width: number };

const { stage, drive, publicRoot } = layout;

/** Each picture's real size, and where it touches the ground, as a share of the picture. */
const SPRITES = {
  meet: {
    size: [721, 649],
    shadows: [{ x: 41, y: 86, width: 74 }, { x: 63, y: 92, width: 20 }, { x: 87, y: 98, width: 24 }],
  },
  ride: { size: [445, 564], shadows: [{ x: 42, y: 98, width: 92 }] },
  depart: { size: [539, 783], shadows: [{ x: 50, y: 98, width: 104 }] },
  waiting: { size: [455, 761], shadows: [{ x: 19, y: 98, width: 44 }, { x: 68, y: 98, width: 66 }] },
} satisfies Record<string, { size: [number, number]; shadows: Shadow[] }>;

export const art = (name: string) => `${publicRoot}${name}.webp`;

/** Feet stand on the spot. Everything is a share of the street, so it all scales together. */
export const at = ({ x, y, width }: Spot): CSSProperties => ({
  left: `${(x / stage.width) * 100}%`,
  top: `${(y / stage.height) * 100}%`,
  ...(width && { width: `${(width / stage.width) * 100}%` }),
});

export function World({ close = false, children }: { close?: boolean; children?: ReactNode }) {
  return (
    <div className="backdrop">
      <div className={close ? "world close" : "world"}>
        <img src={art("street")} alt="" fetchPriority="high" />
        {children}
      </div>
    </div>
  );
}

function Picture({ name }: { name: keyof typeof SPRITES }) {
  const { size, shadows } = SPRITES[name];
  return (
    <>
      {shadows.map(({ x, y, width }) => (
        <i key={x} className="shadow" style={{ left: `${x}%`, top: `${y}%`, width: `${width}%` }} />
      ))}
      <img src={art(name)} width={size[0]} height={size[1]} alt="" />
    </>
  );
}

export function Sprite({ name, spot }: { name: keyof typeof SPRITES; spot: Spot }) {
  return <div className="sprite" style={at(spot)}><Picture name={name} /></div>;
}

/** An auto driving up the road. Set skip to jump to the end. */
export function DrivingAuto({ name, leaves, skip, onArrive }: {
  name: "ride" | "depart";
  /** Fades out on the last bend instead of stopping. */
  leaves: boolean;
  skip: boolean;
  onArrive: () => void;
}) {
  const auto = useRef<HTMLDivElement>(null);
  const animation = useRef<Animation | null>(null);
  const arrived = useRef(onArrive);
  arrived.current = onArrive;
  const [start] = drive.keys;

  useEffect(() => {
    const [width, height] = SPRITES[name].size;
    const tall = (start.width * height) / width;
    const drove = auto.current!.animate(
      drive.keys.map((key, i) => ({
        offset: key.at,
        opacity: leaves && i === drive.keys.length - 1 ? 0 : 1,
        transform:
          `translate(${-50 + ((key.x - start.x) / start.width) * 100}%, ${-100 + ((key.y - start.y) / tall) * 100}%) ` +
          `scale(${key.width / start.width})`,
      })),
      { duration: drive.durationMs, fill: "both" },
    );
    animation.current = drove;
    drove.onfinish = () => arrived.current();
    if (prefersStill()) drove.finish();
    return () => drove.cancel();
  }, [name, leaves, start]);

  useEffect(() => {
    if (skip) animation.current?.finish();
  }, [skip]);

  return <div className="sprite" ref={auto} style={at(start)}><Picture name={name} /></div>;
}
