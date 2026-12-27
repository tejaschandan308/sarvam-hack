/** Every icon in the app, drawn on a 24 by 24 grid with the same line. */
const ICONS = {
  again: "M18.5 12a6.5 6.5 0 1 1-2-4.7M18.5 4v4h-4",
  arrow: "M5 12h14M13 6l6 6-6 6",
  auto: "M3 16V9.5L6 5h11a3 3 0 0 1 3 3v8h-2M3 16h2M9 16h5M3 10.5h6.5V5M13.5 5v5.5H20M9.5 10.5V16M9 16.5a2 2 0 1 1-4 0a2 2 0 1 1 4 0zM18 16.5a2 2 0 1 1-4 0a2 2 0 1 1 4 0z",
  back: "M14.5 5.5 8 12l6.5 6.5",
  bag: "M5 8.5h14l1 11.5H4zM8.5 11V7a3.5 3.5 0 0 1 7 0v4",
  book: "M12 6.5Q8.5 4 3 5v13.5q5.5-1 9 1.5q3.5-2.5 9-1.5V5q-5.5-1-9 1.5v13.5",
  bulb: "M9 18h6M10 21h4M8.5 14.5a6 6 0 1 1 7 0q-1 1-1 2h-5q0-1-1-2z",
  bus: "M5 17V6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5V17zM5 11.5h14M8 14.3h.01M16 14.3h.01M7.5 17v2.5M16.5 17v2.5",
  chat: "M4 5.5h16v11H10l-4 3.5v-3.5H4zM8 9.5h8M8 12.7h5",
  check: "M5 12.5l4.5 4.5L19 7.5",
  close: "M6.5 6.5l11 11M17.5 6.5l-11 11",
  cup: "M5 10h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 11h1.5a2.3 2.3 0 0 1 0 4.7H16M8 7q-1-1 0-2t0-2M12.5 7q-1-1 0-2t0-2",
  dots: "M5.5 12h.01M12 12h.01M18.5 12h.01",
  fruit: "M12 8q-2.5-1.8-5-.6C4 9 4 13 5.5 16.3 7 19.6 9.5 20.5 12 19q2.5 1.5 4.5-.5c2-2 3.5-6 2.5-9q-1.8-4-7-1.5zM12 8q0-3 2.5-4.5",
  globe: "M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0zM3 12h18M12 3q4 4 4 9t-4 9q-4-4-4-9t4-9",
  home: "M4 11.5L12 5l8 6.5M6 10v9.5h12V10M10 19.5v-5h4v5",
  lock: "M6.5 11h11v9h-11zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  map: "M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5zM9 4v13.5M15 6.5V20",
  mic: "M12 14.5a3 3 0 0 0 3-3v-5a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3",
  next: "M9.5 5.5 16 12l-6.5 6.5",
  pin: "M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0zM14.5 10a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0z",
  rupee: "M7 4.5h10M7 9h10M7 4.5h3.5a4.5 4.5 0 0 1 0 9H7l7 6.5",
  speaker: "M5 9.5v5h3.5l4.5 4v-13l-4.5 4zM16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11",
  translate: "M3 5.5h10M8 3v2.5M11 5.5q-1.5 6-7.5 8.5M5.5 8.5q1.5 4 6 5.5M12.5 21l4.5-11 4.5 11M14 17.5h6",
  wave: "M4 14c3-6 5-6 8-2s5 4 8-2",
};
export type IconName = keyof typeof ICONS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" data-icon={name} viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}
