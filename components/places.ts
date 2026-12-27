import type { TextId } from "../lib/explain.ts";
import type { Spot } from "../lib/neighbourhoods.ts";
import type { IconName } from "./Icon.tsx";

/** How each place on the street is named and drawn, wherever it comes up. The new ones borrow pictures until they have their own. */
export const PLACES: Record<Spot, { go: TextId; goal: TextId; name: TextId; use: TextId; done: TextId; icon: IconName; picture: string }> = {
  auto: { go: "get-an-auto", goal: "goal-auto", name: "auto-ride", use: "try-with-manju", done: "you-saved", icon: "auto", picture: "/art/learning/auto.webp" },
  coffee: { go: "order-coffee", goal: "goal-coffee", name: "coffee-stall", use: "try-at-stall", done: "stall-done", icon: "cup", picture: "/art/learning/coffee.webp" },
  way: { go: "guide-home", goal: "goal-way", name: "way-home", use: "try-on-the-way", done: "way-done", icon: "pin", picture: "/art/learning/auto.webp" },
  house: { go: "house-help", goal: "goal-house", name: "at-home", use: "try-at-home", done: "house-done", icon: "home", picture: "/art/learning/house.webp" },
  fruit: { go: "buy-fruit", goal: "goal-fruit", name: "fruit-stall", use: "try-at-fruit", done: "fruit-done", icon: "fruit", picture: "/art/learning/pack.webp" },
  shop: { go: "buy-groceries", goal: "goal-shop", name: "grocery-shop", use: "try-at-shop", done: "shop-done", icon: "bag", picture: "/art/learning/pack.webp" },
  bus: { go: "take-bus", goal: "goal-bus", name: "the-bus", use: "try-on-bus", done: "bus-done", icon: "bus", picture: "/art/learning/pack.webp" },
  errand: { go: "errand", goal: "goal-errand", name: "errand", use: "errand", done: "errand-done", icon: "rupee", picture: "/art/learning/pack.webp" },
};
