import type { TextId } from "../lib/explain.ts";
import { useText } from "./useExplain.ts";

export type Tab = "explore" | "words";

const TABS: [Tab, TextId, string][] = [
  ["explore", "explore", "auto"],
  ["words", "my-kannada", "journal"],
];

/** Only on the street and in the notebook. A conversation has the screen to itself. */
export function Tabs({ on, onOpen }: { on: Tab; onOpen: (tab: Tab) => void }) {
  const t = useText();
  return (
    <nav className="tabs">
      {TABS.map(([tab, label, picture]) => (
        <button key={tab} onClick={() => onOpen(tab)} aria-current={tab === on ? "page" : undefined}>
          <span><img src={`/art/learning/${picture}.webp`} alt="" /></span>
          {t(label)}
        </button>
      ))}
    </nav>
  );
}
