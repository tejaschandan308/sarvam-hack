"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./Icon.tsx";
import { useText } from "./useExplain.ts";

/** Comes up from the bottom, over whatever you were doing. */
export function Sheet({ title, isOpen, onBack, onClose, children }: {
  title: string;
  isOpen: boolean;
  /** Set when this opened from the menu. */
  onBack?: (() => void) | null;
  /** However it was closed. Phones can do it with a swipe. */
  onClose: () => void;
  children: ReactNode;
}) {
  const t = useText();
  const sheet = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (isOpen && !sheet.current!.open) sheet.current!.showModal();
    if (!isOpen) sheet.current!.close();
  }, [isOpen]);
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
          {onBack && <button className="round" onClick={onBack} aria-label={t("back-to-menu")}><Icon name="back" /></button>}
          <h2>{title}</h2>
          <button className="round" onClick={() => sheet.current?.close()} aria-label={t("close")}><Icon name="close" /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
