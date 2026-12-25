"use client";

import type { ReactNode, RefObject } from "react";
import { Icon } from "./Play.tsx";

export function Sheet({ title, sheet, onBack, onClose, children }: {
  title: string;
  sheet: RefObject<HTMLDialogElement | null>;
  /** Set when this opened from the menu. */
  onBack?: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <dialog
      className="sheet"
      ref={sheet}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
    >
      <div className="sheet-body">
        <div className="sheet-head">
          {onBack && (
            <button className="link" onClick={onBack} aria-label="Back to the menu"><Icon path="M14.5 5.5 8 12l6.5 6.5" /></button>
          )}
          <h2>{title}</h2>
          <button className="link" onClick={() => sheet.current?.close()}>Close</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
