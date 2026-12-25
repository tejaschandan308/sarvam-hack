export type Tab = "explore" | "words";

const TABS: [Tab, string, string][] = [
  ["explore", "Explore", "auto"],
  ["words", "My Kannada", "journal"],
];

/** Only on the street and in the notebook. A conversation has the screen to itself. */
export function Tabs({ on, onOpen }: { on: Tab; onOpen: (tab: Tab) => void }) {
  return (
    <nav className="tabs">
      {TABS.map(([tab, label, picture]) => (
        <button key={tab} onClick={() => onOpen(tab)} aria-current={tab === on ? "page" : undefined}>
          <span><img src={`/art/learning/${picture}.webp`} alt="" /></span>
          {label}
        </button>
      ))}
    </nav>
  );
}
