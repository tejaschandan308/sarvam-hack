/** How far along something is, one piece for each step. The current one can be partly done. */
export function Steps({ label, done, total, part = 0 }: { label: string; done: number; total: number; part?: number }) {
  return (
    <div className="steps" role="progressbar" aria-label={label} aria-valuenow={done} aria-valuemax={total}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < done ? "done" : i === done ? "now" : undefined}>
          {i === done && part > 0 && <b style={{ width: `${part * 100}%` }} />}
        </i>
      ))}
    </div>
  );
}
