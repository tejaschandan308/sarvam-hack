import type { SceneAction } from "../app/turnMotion.ts";

/** The hand, cup and stall are two plates under the existing animated face.
 * The spoon plate remains underneath as a fallback on a slow connection. */
export function CoffeeService({ action }: { action: SceneAction }) {
  return (
    <>
      <div className="service" />
      {action === "served" && <div className="sugar-pinch"><i /><i /><i /></div>}
    </>
  );
}

export function LakshmiResponse({ action }: { action: SceneAction }) {
  if (action === "clean") return <div className="broom-glint"><i /><i /></div>;
  if (action === "time") return (
    <div className="wall-clock">
      <i className="hour" /><i className="minute" />
    </div>
  );
  if (action === "thanks") return (
    <svg className="thanks" viewBox="0 0 48 44">
      <path fill="#b9382c" d="M24 43C17 39 1 27 1 15 1 1 16-2 24 8 32-2 47 1 47 15 47 27 31 39 24 43Z" />
      <path fill="#f86d50" d="M24 38C15 32 3 23 3 14 3 2 16-1 24 10 32-1 45 2 45 14 45 23 33 32 24 38Z" />
      <path d="M9 14Q10 8 15 9" fill="none" stroke="#ffc9a3" strokeLinecap="round" strokeWidth="4" />
    </svg>
  );
  return null;
}

/** Direction is confirmed only once the learner has given it. */
export function Roadside({ action }: { action: SceneAction }) {
  return (
    <div className="roadside" data-drive={action}>
      <div className="street-pan" />
      {(action === "left" || action === "right") && (
        <div className="bend">
          <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M29 32V21Q29 14 22 14H8m7-7-7 7 7 7" />
          </svg>
        </div>
      )}
    </div>
  );
}
