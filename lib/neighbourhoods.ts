// Which places are in which part of the city, and when each part opens. Nothing here touches the browser.

import type { Scene } from "./scene.ts";

/** In the order to do them, both the neighbourhoods and the places in each. */
export const NEIGHBOURHOODS = [
  { id: "koramangala", scenes: ["auto", "coffee", "way", "house"] },
  { id: "jayanagar", scenes: ["fruit", "shop", "bus"] },
] as const satisfies readonly { id: string; scenes: readonly Scene[] }[];
export type NeighbourhoodId = (typeof NEIGHBOURHOODS)[number]["id"];

/** Everywhere you can go: every place, and the errand that takes you to several of them. */
export type Spot = Scene | "errand";

export const hoodOf = (spot: Spot): NeighbourhoodId =>
  NEIGHBOURHOODS.find(({ scenes }) => (scenes as readonly Spot[]).includes(spot))?.id ?? "jayanagar";

/** steps is how many levels are behind them in each place. The next one opens once every place in this one has been introduced. */
export const openHoods = (steps: (scene: Scene) => number): NeighbourhoodId[] =>
  NEIGHBOURHOODS.filter((_, i) => NEIGHBOURHOODS.slice(0, i).every(({ scenes }) => scenes.every((scene) => steps(scene) >= 1))).map(({ id }) => id);
