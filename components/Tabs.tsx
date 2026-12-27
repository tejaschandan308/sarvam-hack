import type { TextId } from "../lib/explain.ts";
import type { Tab } from "../lib/useApp.ts";
import { Icon, type IconName } from "./Icon.tsx";
import { useText } from "./useExplain.ts";

const TABS: [Tab, TextId, IconName][] = [["explore", "explore", "map"], ["words", "my-kannada", "book"]];

/** Floats over the street and My Kannada. A conversation has the screen to itself. */
export function Tabs({ on, onOpen }: { on: Tab; onOpen: (tab: Tab) => void }) {
  const t = useText();
  return (
    <nav className="tabs">
      {TABS.map(([tab, label, icon]) => (
        <button key={tab} onClick={() => onOpen(tab)} aria-current={tab === on ? "page" : undefined}>
          <Icon name={icon} />
          {t(label)}
        </button>
      ))}
    </nav>
  );
}
