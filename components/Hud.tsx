"use client";

import type { ReactNode } from "react";
import { useCountTo } from "../lib/useCountTo.ts";

export function Hud({ money, children }: { money: number; children: ReactNode }) {
  const shown = useCountTo(money);
  return (
    <header className="hud">
      {children}
      <p className="clay pill money" aria-label={`You have ₹${money}`}>
        <i className="coin" aria-hidden="true" /> ₹{shown}
      </p>
    </header>
  );
}

/** The one obvious thing to do next. */
export function BigButton({ eyebrow, title, onClick }: { eyebrow: string; title: string; onClick: () => void }) {
  return (
    <button className="clay big-button" onClick={onClick}>
      <span>
        <small>{eyebrow}</small>
        {title}
      </span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M12.5 6.5 18 12l-5.5 5.5" /></svg>
    </button>
  );
}
