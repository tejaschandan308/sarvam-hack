/** How far along something is, one piece for each step. */
export function Steps({ label, done, total }: { label: string; done: number; total: number }) {
  return (
    <div className="steps" role="progressbar" aria-label={label} aria-valuenow={done} aria-valuemax={total}>
      {Array.from({ length: total }, (_, i) => <i key={i} className={i < done ? "done" : i === done ? "now" : undefined} />)}
    </div>
  );
}
