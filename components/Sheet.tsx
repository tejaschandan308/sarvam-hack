"use client";

import type { ReactNode, RefObject } from "react";

export function Sheet({ title, sheet, showEnglish, onToggleEnglish, children }: {
  title: string;
  sheet: RefObject<HTMLDialogElement | null>;
  showEnglish: boolean;
  onToggleEnglish: () => void;
  children: ReactNode;
}) {
  return (
    <dialog
      className="sheet"
      ref={sheet}
      aria-label={title}
      onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
    >
      <div className="sheet-body">
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="link" onClick={onToggleEnglish}>{showEnglish ? "Hide English" : "Show English"}</button>
          <button className="link" onClick={() => sheet.current?.close()}>Close</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
