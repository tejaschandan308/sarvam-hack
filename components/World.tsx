"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { prefersStill } from "../lib/prefersStill.ts";

type Spot = { x: number; y: number; width: number };
type Shadow = { x: number; y: number; width: number };

/** The same evening street as Explore, seen from closer up. Every place on it is in the picture's own pixels. */
const STREET = { width: 887, height: 1774 };

const DRIVE_MS = 2200;
/** Up the road from the auto stand, which is just out of view, to the coffee stall. */
const TO_THE_STALL = [
  { at: 0, x: 290, y: 1425, width: 196 },
  { at: 0.38, x: 412, y: 1290, width: 184 },
  { at: 0.68, x: 456, y: 1185, width: 172 },
  { at: 1, x: 426, y: 1108, width: 160 },
];
/** Past the stall without stopping, and gone under the trees. */
const AWAY = [
  { at: 0, x: 456, y: 1185, width: 172 },
  { at: 0.4, x: 408, y: 1062, width: 152 },
  { at: 0.75, x: 384, y: 930, width: 128 },
  { at: 1, x: 398, y: 800, width: 104 },
];

/** Each picture's real size, and where it touches the ground, as a share of the picture. */
const SPRITES = {
  ride: { size: [445, 564], shadows: [{ x: 42, y: 98, width: 92 }] },
  depart: { size: [539, 783], shadows: [{ x: 50, y: 98, width: 104 }] },
} satisfies Record<string, { size: [number, number]; shadows: Shadow[] }>;

export const art = (name: string) => `/art/clay/${name}.webp`;

/** Wheels stand on the spot. Everything is a share of the street, so it all scales together. */
const at = ({ x, y, width }: Spot): CSSProperties => ({
  left: `${(x / STREET.width) * 100}%`,
  top: `${(y / STREET.height) * 100}%`,
  width: `${(width / STREET.width) * 100}%`,
});

export function World({ children }: { children: ReactNode }) {
  return (
    <div className="backdrop">
      <div className="world">
        <img className="street" src="/art/explore/street.webp" alt="" />
        {children}
      </div>
    </div>
  );
}

/** He stays with you when the auto leaves. */
export const Biscuit = () => (
  <img className="biscuit" src="/art/learning/recall.webp" alt="" style={at({ x: 574, y: 1084, width: 92 })} />
);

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

/** An auto driving up the road. Set skip to jump to the end. */
export function DrivingAuto({ name, leaves, skip, onArrive }: {
  name: "ride" | "depart";
  /** Drives past and fades out under the trees instead of stopping. */
  leaves: boolean;
  skip: boolean;
  onArrive: () => void;
}) {
  const auto = useRef<HTMLDivElement>(null);
  const animation = useRef<Animation | null>(null);
  const arrived = useRef(onArrive);
  arrived.current = onArrive;
  const keys = leaves ? AWAY : TO_THE_STALL;
  const [start] = keys;

  useEffect(() => {
    const [width, height] = SPRITES[name].size;
    const tall = (start.width * height) / width;
    const drove = auto.current!.animate(
      keys.map((key, i) => ({
        offset: key.at,
        opacity: leaves && i === keys.length - 1 ? 0 : 1,
        transform:
          `translate(${-50 + ((key.x - start.x) / start.width) * 100}%, ${-100 + ((key.y - start.y) / tall) * 100}%) ` +
          `scale(${key.width / start.width})`,
      })),
      { duration: DRIVE_MS, fill: "both" },
    );
    animation.current = drove;
    drove.onfinish = () => arrived.current();
    if (prefersStill()) drove.finish();
    return () => drove.cancel();
  }, [name, keys, leaves, start]);

  useEffect(() => {
    if (skip) animation.current?.finish();
  }, [skip]);

  return <div className="sprite" ref={auto} style={at(start)}><Picture name={name} /></div>;
}
