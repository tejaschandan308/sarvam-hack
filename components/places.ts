import type { TextId } from "../lib/explain.ts";
import type { Scene } from "../lib/scene.ts";
import type { IconName } from "./Icon.tsx";

/** How each place on the street is named and drawn, wherever it comes up. */
export const PLACES: Record<Scene, { go: TextId; goal: TextId; name: TextId; use: TextId; done: TextId; icon: IconName; picture: string }> = {
  auto: { go: "get-an-auto", goal: "goal-auto", name: "auto-ride", use: "try-with-manju", done: "you-saved", icon: "auto", picture: "/art/learning/auto.webp" },
  coffee: { go: "order-coffee", goal: "goal-coffee", name: "coffee-stall", use: "try-at-stall", done: "stall-done", icon: "cup", picture: "/art/learning/coffee.webp" },
  way: { go: "guide-home", goal: "goal-way", name: "way-home", use: "try-on-the-way", done: "way-done", icon: "pin", picture: "/art/learning/auto.webp" },
  house: { go: "house-help", goal: "goal-house", name: "at-home", use: "try-at-home", done: "house-done", icon: "home", picture: "/art/learning/house.webp" },
};
