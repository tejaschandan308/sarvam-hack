// What's being bought in a conversation, and for how much. Every conversation has one, so whatever draws it can follow
// along: what they picked, how many, what he asked for, what it costs now and what they paid. Nothing here touches the browser.

/** Saved nowhere, but the art is named after them, so ask before renaming one. */
export const ITEMS = ["apple", "orange", "milk", "curd", "rice", "ticket"] as const;
export type Item = (typeof ITEMS)[number];
export type Fruit = Extract<Item, "apple" | "orange">;

/** The one thing that's different this time. Each belongs to one place, and changes one round there. */
export const TWISTS = {
  way: ["right", "ahead"],
  fruit: ["few", "stock", "price"],
  shop: ["stock", "bag", "cash"],
  bus: ["two", "change"],
} as const;
export type Twist = (typeof TWISTS)[keyof typeof TWISTS][number];
const ALL_TWISTS: readonly string[] = Object.values(TWISTS).flat();

export type Deal = {
  /** Null the first time, and where nothing changes. */
  twist: Twist | null;
  /** What they asked for last. */
  item: Item | null;
  /** Pieces of fruit, packets, tickets, or kilos of rice. */
  quantity: number | null;
  /** In rupees: what he first asked for, what it costs now, and what they gave him. */
  asked: number | null;
  price: number | null;
  paid: number | null;
  /** The most they can spend here. Null when nobody is counting. */
  budget: number | null;
};

export const NO_DEAL: Deal = { twist: null, item: null, quantity: null, asked: null, price: null, paid: null, budget: null };

export const FRUITS: readonly Fruit[] = ["apple", "orange"];
/** How many of them he sells you at once. This is what fits in the tray. */
export const MOST_FRUIT = 3;

/** Rupees for one, before anyone bargains. */
const A_FRUIT: Record<Fruit, number> = { apple: 30, orange: 20 };
/** On a day when fruit costs more. */
const DEARER = 10;
/** What he comes down by when you ask. */
export const LESS = 10;

export const priceOf = (fruit: Fruit, count: number, twist: Twist | null = null): number =>
  (A_FRUIT[fruit] + (twist === "price" ? DEARER : 0)) * count;

export const A_TICKET = 20;
/** Milk or curd by the packet, a kilo of rice, and a bag. */
export const GROCERIES = { packet: 30, rice: 60, bag: 10 } as const;

/** What the errand starts with. It covers the dearest way through, even for someone who never bargains. The tests check that. */
export const ERRAND_MONEY = 200;

/** From a request, so nothing in it can be trusted. */
export function parseDeal(value: unknown): Deal | null {
  if (value === null || value === undefined) return NO_DEAL;
  if (typeof value !== "string" || value.length > 300) return null;
  try {
    const { twist, item, quantity, asked, price, paid, budget } = JSON.parse(value);
    const isRupees = (each: unknown) => each === null || (Number.isInteger(each) && (each as number) >= 0 && (each as number) <= 250 && (each as number) % 10 === 0);
    const isValid =
      (twist === null || ALL_TWISTS.includes(twist)) &&
      (item === null || ITEMS.includes(item)) &&
      (quantity === null || [1, 2, MOST_FRUIT].includes(quantity)) &&
      [asked, price, paid, budget].every(isRupees);
    return isValid ? { twist, item, quantity, asked, price, paid, budget } : null;
  } catch {
    return null;
  }
}
