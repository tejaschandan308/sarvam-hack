import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon.tsx";

/** The one main thing to do on a screen. */
export function Action({ children, icon, tone = "go", ...button }: {
  children: ReactNode;
  icon?: IconName;
  /** go: carry on. soft: there's something else to do first, but you can. stop: finish recording. quiet: something is playing. off: not yet. */
  tone?: "go" | "soft" | "stop" | "quiet" | "off";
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
