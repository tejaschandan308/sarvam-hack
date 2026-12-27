import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon.tsx";

/** The one main thing to do on a screen. */
export function Action({ children, icon, tone = "go", ...button }: {
  children: ReactNode;
  icon?: IconName;
  /** go: carry on. stop: finish recording. quiet: something is playing. */
  tone?: "go" | "stop" | "quiet";
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button className={`action ${tone}`} {...button}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}
