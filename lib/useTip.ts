"use client";

import { useState } from "react";
import { read, write } from "./store.ts";

const TAPPED = "swalpa:tapped:v1";

/** Whether to say that words can be tapped. Never again once they've tapped one. */
export function useTip() {
  const [isNeeded, setIsNeeded] = useState(false);
  return {
    isNeeded,
    /** When a conversation starts. It stays until then, so nothing moves under their finger. */
    check: () => setIsNeeded(read(TAPPED) === null),
    tapped: () => write(TAPPED, "yes"),
  };
}
