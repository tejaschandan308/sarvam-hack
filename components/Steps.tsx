import type { Pulse } from "../app/replyCue.ts";
import { Icon } from "./Icon.tsx";

/** Keep the actual progress readable while the most recent step lights up. */
export function Steps({ label, done, total, pulse }: { label: string; done: number; total: number; pulse: Pulse | null }) {
  return (
    <div className="steps" role="progressbar" aria-label={label} aria-valuenow={done} aria-valuemax={total}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < done ? "done" : i === done ? "now" : undefined}>
          {pulse && i === Math.max(0, done - 1) && (
            <span key={pulse.id} className={`reply-mark ${pulse.cue}`} aria-hidden="true">
              <Icon name="check" />
            </span>
          )}
        </i>
      ))}
    </div>
  );
}
