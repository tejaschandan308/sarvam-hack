// Caps what players can spend on the Sarvam account in a day. Server only.

import { getCache, ipAddress, waitUntil } from "@vercel/functions";

/** Per day. A game takes about 8 turns, and 400 letters of voice. Together these come to about ₹150 for everyone. */
export const LIMITS = {
  turns: { visitor: 200, everyone: 600 },
  letters: { visitor: 15_000, everyone: 45_000 },
} as const;

const KEEP_SECONDS = 2 * 24 * 60 * 60;

// The shared cache can lag or drop a count, so each server also remembers its own.
const counted = new Map<string, number>();
let countedDay = "";

/** Counts this use, or returns false if it would go over today's limit. The day starts at midnight in India. */
export async function spend(request: Request, kind: keyof typeof LIMITS, amount = 1): Promise<boolean> {
  const day = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const prefix = `limit:${process.env.VERCEL_ENV ?? "local"}:${day}:${kind}`;
  const totals = [
    { key: `${prefix}:everyone`, limit: LIMITS[kind].everyone },
    { key: `${prefix}:${visitor(request)}`, limit: LIMITS[kind].visitor },
  ];
  const shared = await Promise.all(totals.map(({ key }) => read(key)));

  // Nothing below waits, so two replies at once can't both take the last turn.
  if (day !== countedDay) {
    counted.clear();
    countedDay = day;
  }
  const next = totals.map(({ key }, i) => Math.max(counted.get(key) ?? 0, shared[i]) + amount);
  if (next.some((count, i) => count > totals[i].limit)) return false;
  totals.forEach(({ key }, i) => counted.set(key, next[i]));
  console.log(`Used ${next[0]} of ${totals[0].limit} ${kind} today`);
  waitUntil(Promise.all(totals.map(({ key }, i) => write(key, next[i]))));
  return true;
}

function visitor(request: Request): string {
  const ip = ipAddress(request) ?? "unknown";
  // One home gets a whole block of IPv6 addresses, so count the block.
  return ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip;
}

async function read(key: string): Promise<number> {
  try {
    const count = await getCache().get(key);
    return typeof count === "number" ? count : 0;
  } catch (error) {
    console.error("Reading a limit failed", error);
    return 0;
  }
}

async function write(key: string, count: number): Promise<void> {
  try {
    // Named, because Vercel would otherwise show the key, which has their IP address in it.
    await getCache().set(key, count, { ttl: KEEP_SECONDS, name: "daily limit" });
  } catch (error) {
    console.error("Saving a limit failed", error);
  }
}
