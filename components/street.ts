import type { Journey } from "../lib/journey.ts";
import { hoodOf, NEIGHBOURHOODS, type NeighbourhoodId, type Spot } from "../lib/neighbourhoods.ts";

/** Scrolling follows the whole street. Only the journey can open a lesson. */
export function streetView({ hoods, places, isErrandOpen }: Pick<Journey, "hoods" | "places" | "isErrandOpen">) {
  const [first] = NEIGHBOURHOODS;
  return {
    total: first.scenes.length,
    done: first.scenes.filter(scene => places[scene].levels[0].state === "done").length,
    canPlay: (spot: Spot) => hoods.includes(hoodOf(spot)) && (spot !== "errand" || isErrandOpen),
  };
}

export const hoodIndex = (id: NeighbourhoodId) => NEIGHBOURHOODS.findIndex(hood => hood.id === id);

export function hoodAt(scrollTop: number, height: number): NeighbourhoodId {
  // Safari may report positions beyond either end during a pull.
  const index = height > 0 ? Math.round(scrollTop / height) : 0;
  return NEIGHBOURHOODS[Math.max(0, Math.min(index, NEIGHBOURHOODS.length - 1))].id;
}
