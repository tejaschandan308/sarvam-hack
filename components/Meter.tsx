// The auto's fare meter, drawn as seven-segment digits. It doubles as the score.

const SEGMENTS: Record<string, string> = {
  "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc",
  "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg", "-": "g",
};
const SHAPES: Record<string, string> = {
  a: "M3 1h12l-2.5 3h-7z",
  b: "M16 2v12l-3-2V5z",
  c: "M16 16v12l-3-3v-7z",
  d: "M3 29h12l-2.5-3h-7z",
  e: "M2 16v12l3-3v-7z",
  f: "M2 2v12l3-2V5z",
  g: "M4 15l2-1.7h6l2 1.7-2 1.7H6z",
};

export function Meter({ fare }: { fare: number | null }) {
  const digits = fare === null ? "---" : String(fare);
  return (
    <div className="meter" role="img" aria-label={fare === null ? "No fare yet" : `Fare: ${fare} rupees`}>
      <span className="meter-label">FARE ₹</span>
      <span className="meter-digits" key={digits}>
        {[...digits].map((digit, i) => (
          <svg key={i} viewBox="0 0 18 30" aria-hidden="true">
            {Object.entries(SHAPES).map(([name, d]) => (
              <path key={name} d={d} className={SEGMENTS[digit].includes(name) ? "on" : "off"} />
            ))}
          </svg>
        ))}
      </span>
    </div>
  );
}
