import type { ReactNode, Ref } from "react";
import { Icon } from "./Play.tsx";

export const ARROW = "M5 12h14M13 6l6 6-6 6";

/** The one main thing to do on a screen. */
export function Action({ children, icon, tone = "go", ref, ...button }: {
  children: ReactNode;
  icon?: string;
  /** go: carry on. done: back to where you were. stop: finish recording. quiet: something is playing. */
  tone?: "go" | "done" | "stop" | "quiet";
  onClick: () => void;
  disabled?: boolean;
  ref?: Ref<HTMLButtonElement>;
}) {
  return (
    <button className={`action ${tone}`} ref={ref} {...button}>
      {icon && <Icon path={icon} />}
      {children}
    </button>
  );
}
