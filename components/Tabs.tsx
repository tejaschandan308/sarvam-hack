import type { TextId } from "../lib/explain.ts";
import type { Tab } from "../lib/useApp.ts";
import { Icon } from "./Play.tsx";
import { useText } from "./useExplain.ts";

const TABS: [Tab, TextId, icon: string][] = [
  ["explore", "explore", "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0zM15 10a3 3 0 1 1-6 0a3 3 0 1 1 6 0z"],
  ["words", "my-kannada", "M12 6Q8 3 2 5v15q6-2 10 1q4-3 10-1V5q-6-2-10 1v15"],
];

/** Floats over the street and My Kannada. A conversation has the screen to itself. */
export function Tabs({ on, onOpen }: { on: Tab; onOpen: (tab: Tab) => void }) {
  const t = useText();
  return (
    <nav className="tabs">
      {TABS.map(([tab, label, icon]) => (
        <button key={tab} onClick={() => onOpen(tab)} aria-current={tab === on ? "page" : undefined}>
          <Icon path={icon} />
          {t(label)}
        </button>
      ))}
    </nav>
  );
}
