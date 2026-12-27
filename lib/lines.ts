// Every line kept in content, whichever conversation it's from. Saved audio is made from the same files.

import bus from "../content/bus.json" with { type: "json" };
import coffee from "../content/coffee.json" with { type: "json" };
import fruit from "../content/fruit.json" with { type: "json" };
import house from "../content/house.json" with { type: "json" };
import shop from "../content/shop.json" with { type: "json" };
import way from "../content/way.json" with { type: "json" };

export const LINES = [...coffee, ...way, ...house, ...fruit, ...shop, ...bus];

/** A line with a price in it is different every time, so it's voiced when it's needed. */
export const hasPrice = (text: string): boolean => text.includes("{fare}");
