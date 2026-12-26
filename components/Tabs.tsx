import type { TextId } from "../lib/explain.ts";
import { Icon } from "./Play.tsx";
import { useText } from "./useExplain.ts";

export type Tab = "explore" | "words";

const TABS: [Tab, TextId, picture: string, icon: string][] = [
  ["explore", "explore", "auto", "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0zM15 10a3 3 0 1 1-6 0a3 3 0 1 1 6 0z"],
  ["words", "my-kannada", "journal", "M12 6Q8 3 2 5v15q6-2 10 1q4-3 10-1V5q-6-2-10 1v15"],
];

/** Only on the street, where they float over the picture, and in the notebook. A conversation has the screen to itself. */
export function Tabs({ on, onOpen }: { on: Tab; onOpen: (tab: Tab) => void }) {
  const t = useText();
  return (
    <nav className={on === "explore" ? "tabs floating" : "tabs"}>
      {TABS.map(([tab, label, picture, icon]) => (
        <button key={tab} onClick={() => onOpen(tab)} aria-current={tab === on ? "page" : undefined}>
          {on === "explore" ? <Icon path={icon} /> : <span><img src={`/art/learning/${picture}.webp`} alt="" /></span>}
          {t(label)}
        </button>
      ))}
    </nav>
  );
}
