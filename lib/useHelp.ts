"use client";

import { useState } from "react";
import type { Help } from "./help.ts";

/** Starts a round with as much help as its level gives, and adds a step whenever they ask or it didn't work. */
export function useHelp(round: string, start: Help) {
  const [given, setGiven] = useState({ round, steps: 0 });
  const steps = given.round === round ? given.steps : 0;
  const add = (more: number) => setGiven({ round, steps: steps + more });
  return {
    help: Math.min(start + steps, 2) as Help,
    more: () => add(1),
    /** The whole line. */
    all: () => add(2),
    reset: () => setGiven({ round, steps: 0 }),
  };
}
