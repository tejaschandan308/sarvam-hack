"use client";

import { useState } from "react";
import type { Help } from "./help.ts";

/** Starts a round with as much help as its level gives, and adds a step whenever they ask or it didn't work. */
export function useHelp(round: string, start: Help) {
  const [given, setGiven] = useState({ round, steps: 0 });
  const steps = given.round === round ? given.steps : 0;
  return {
    help: Math.min(start + steps, 2) as Help,
    more: () => setGiven({ round, steps: steps + 1 }),
    reset: () => setGiven({ round, steps: 0 }),
  };
}
